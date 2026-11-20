import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  validateAssetManifest,
  validateAssetPlan,
  type AssetManifest,
  type AssetPlan,
  type AssetIssue,
  type ExplainerDocument,
  assetIdFromUri,
  resolvePacingProfile,
  resolveScenePacing,
} from '@seqvio/core';
import { probeAcceptedAsset } from './asset-media-probe';

export interface CheckedAssetManifest {
  manifest: AssetManifest;
  urls: Map<string, string>;
  hashes: Map<string, string>;
  issues: AssetIssue[];
}

export interface AssetBinding {
  id: string;
  path: string;
  origin: AssetManifest['assets'][number]['origin'];
  source?: string;
}

/** Check that a placed video has enough source frames after semantic Beat retiming. */
export function validateAssetMediaUsage(document: ExplainerDocument, manifest: AssetManifest): AssetIssue[] {
  const issues: AssetIssue[] = [];
  const byId = new Map(manifest.assets.map((asset) => [asset.id, asset]));
  const fps = document.fps ?? 30;
  const policy = resolvePacingProfile(document.pacingProfile).policy;
  const checkKind = (source: string, at: string, allowed: readonly string[]) => {
    const id = assetIdFromUri(source);
    if (!id) return;
    const asset = byId.get(id);
    if (asset && !allowed.includes(asset.kind)) {
      issues.push({ severity: 'error', path: at, code: 'asset_media_kind_mismatch',
        message: `Asset ${id} has kind ${asset.kind}; expected ${allowed.join(' or ')}` });
    }
  };
  document.scenes.forEach((scene, sceneIndex) => {
    const paced = resolveScenePacing(scene, fps, policy);
    if (scene.type === 'whiteboard') scene.elements.forEach((element, index) => {
      if (element.type === 'image') checkKind(element.src, `scenes[${sceneIndex}].elements[${index}].src`, ['image']);
    });
    if (scene.type === 'browser' || scene.type === 'manim') {
      checkKind(scene.sourceVideo, `scenes[${sceneIndex}].sourceVideo`, ['video', 'capture', 'manim']);
    }
    (paced.scene.media ?? []).forEach((item, index) => {
      const at = `scenes[${sceneIndex}].media[${index}]`;
      checkKind(item.src, `${at}.src`, item.kind === 'video' ? ['video', 'capture', 'manim'] : ['image']);
      if (item.kind !== 'video') return;
      const id = assetIdFromUri(item.src);
      if (!id) return;
      const asset = byId.get(id);
      if (!asset) return;
      if (asset.kind !== 'video' && asset.kind !== 'capture' && asset.kind !== 'manim') {
        return;
      }
      if (!asset.durationMs) return;
      const start = item.start ?? 0;
      const duration = item.duration ?? Math.max(1, paced.durationFrames - start);
      const sourceFps = item.sourceFps ?? fps;
      const lastFrameMs = ((item.sourceStartFrame ?? 0) + duration - 1) * 1000 / sourceFps;
      if (lastFrameMs >= asset.durationMs) {
        issues.push({ severity: 'error', path: `${at}.duration`, code: 'asset_source_overrun',
          message: `Video placement requests source frame beyond ${id} (${asset.durationMs} ms)` });
      }
    });
  });
  return issues;
}

export function loadAssetPlan(planPath: string): AssetPlan {
  const value: unknown = JSON.parse(fs.readFileSync(planPath, 'utf8'));
  const issues = validateAssetPlan(value);
  if (issues.length) throw new Error(issues.map((item) => `${item.path}: ${item.message}`).join('\n'));
  return value as AssetPlan;
}

async function hashFile(filePath: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of fs.createReadStream(filePath)) hash.update(chunk);
  return hash.digest('hex');
}

/** Resolves local accepted files without making a generation request. */
export async function checkAssetManifest(manifestPath: string, plan?: AssetPlan): Promise<CheckedAssetManifest> {
  const value: unknown = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const issues = validateAssetManifest(value, plan);
  const urls = new Map<string, string>();
  const hashes = new Map<string, string>();
  if (!value || typeof value !== 'object' || !Array.isArray((value as AssetManifest).assets)) {
    return { manifest: value as AssetManifest, urls, hashes, issues };
  }
  const manifest = value as AssetManifest;
  for (const [index, asset] of manifest.assets.entries()) {
    if (!asset || typeof asset.path !== 'string' || !asset.path.trim() || typeof asset.id !== 'string') continue;
    const filePath = path.resolve(path.dirname(manifestPath), asset.path);
    const at = `assets[${index}]`;
    let stat: fs.Stats;
    try {
      stat = fs.statSync(filePath);
    } catch {
      issues.push({ severity: 'error', path: `${at}.path`, code: 'asset_file_missing', message: `File not found: ${filePath}` });
      continue;
    }
    if (!stat.isFile()) {
      issues.push({ severity: 'error', path: `${at}.path`, code: 'asset_not_file', message: `Expected a file: ${filePath}` });
      continue;
    }
    const actualHash = await hashFile(filePath);
    if (actualHash !== asset.sha256?.toLowerCase()) {
      issues.push({ severity: 'error', path: `${at}.sha256`, code: 'asset_hash_mismatch', message: `Accepted file changed: ${asset.id}` });
      continue;
    }
    try {
      const facts = await probeAcceptedAsset(asset.kind, filePath);
      for (const key of ['width', 'height', 'durationMs', 'fps'] as const) {
        if (asset[key] !== undefined && facts[key] !== undefined && asset[key] !== facts[key]) {
          issues.push({ severity: 'error', path: `${at}.${key}`, code: 'asset_media_fact_mismatch', message: `Media metadata changed for ${asset.id}` });
        }
      }
    } catch (error) {
      issues.push({ severity: 'error', path: `${at}.path`, code: 'asset_media_unreadable', message: error instanceof Error ? error.message : String(error) });
      continue;
    }
    urls.set(asset.id, pathToFileURL(filePath).href);
    hashes.set(asset.id, actualHash);
  }
  return { manifest, urls, hashes, issues };
}

/** Accept supplied or externally produced files into a frozen local manifest. */
export async function acceptAssetBindings(plan: AssetPlan, bindingsPath: string, manifestPath: string): Promise<AssetManifest> {
  const value: unknown = JSON.parse(fs.readFileSync(bindingsPath, 'utf8'));
  if (!Array.isArray(value)) throw new Error('Bindings must be an array of { id, path, origin }');
  const bindings = value as AssetBinding[];
  const byId = new Map<string, AssetBinding>();
  for (const binding of bindings) {
    if (!binding || typeof binding.id !== 'string' || typeof binding.path !== 'string' || !binding.path.trim()) {
      throw new Error('Each binding needs id and path');
    }
    if (byId.has(binding.id)) throw new Error(`Duplicate binding ${binding.id}`);
    byId.set(binding.id, binding);
  }
  for (const id of byId.keys()) if (!plan.requirements.some((item) => item.id === id)) throw new Error(`Unplanned binding ${id}`);
  const assets: AssetManifest['assets'] = [];
  for (const requirement of plan.requirements) {
    const binding = byId.get(requirement.id);
    if (!binding) throw new Error(`Missing binding for ${requirement.id}`);
    const filePath = path.resolve(path.dirname(bindingsPath), binding.path);
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) throw new Error(`Asset file missing: ${filePath}`);
    assets.push({
      id: requirement.id,
      kind: requirement.kind,
      origin: binding.origin,
      path: path.relative(path.dirname(manifestPath), filePath),
      sha256: await hashFile(filePath),
      ...await probeAcceptedAsset(requirement.kind, filePath),
      source: binding.source,
    });
  }
  const manifest: AssetManifest = { format: 'seqvio-asset-manifest', version: '1.0', planId: plan.id, assets };
  const issues = validateAssetManifest(manifest, plan);
  if (issues.length) throw new Error(issues.map((item) => `${item.path}: ${item.message}`).join('\n'));
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return manifest;
}
