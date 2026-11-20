import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { acceptAssetBindings, checkAssetManifest, validateAssetMediaUsage } from '../dist/asset-manifest.js';

describe('asset acceptance', () => {
  it('freezes the file digest and detects a later byte change', async () => {
    const root = mkdtempSync(join(tmpdir(), 'seqvio-assets-'));
    try {
      const file = join(root, 'diagram.svg');
      const bindings = join(root, 'bindings.json');
      const manifestPath = join(root, 'assets.json');
      const plan = { format: 'seqvio-asset-plan', version: '1.0', id: 'study',
        requirements: [{ id: 'diagram', sectionId: 'explain', kind: 'image', role: 'explanation', purpose: 'Explain the mechanism' }] };
      writeFileSync(file, '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>');
      writeFileSync(bindings, JSON.stringify([{ id: 'diagram', path: 'diagram.svg', origin: 'supplied' }]));
      const accepted = await acceptAssetBindings(plan, bindings, manifestPath);
      assert.match(accepted.assets[0].sha256, /^[a-f0-9]{64}$/);
      assert.equal(accepted.assets[0].width, 8);
      assert.equal(accepted.assets[0].height, 8);
      assert.deepEqual((await checkAssetManifest(manifestPath, plan)).issues, []);
      assert.equal(JSON.parse(readFileSync(manifestPath, 'utf8')).assets[0].path, 'diagram.svg');
      writeFileSync(file, '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="8"/>');
      assert.ok((await checkAssetManifest(manifestPath, plan)).issues.some((item) => item.code === 'asset_hash_mismatch'));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('rejects a file whose content cannot fulfill the requested media kind', async () => {
    const root = mkdtempSync(join(tmpdir(), 'seqvio-assets-'));
    try {
      writeFileSync(join(root, 'broken.svg'), 'not an SVG');
      writeFileSync(join(root, 'bindings.json'), JSON.stringify([{ id: 'diagram', path: 'broken.svg', origin: 'supplied' }]));
      const plan = { format: 'seqvio-asset-plan', version: '1.0', id: 'study',
        requirements: [{ id: 'diagram', sectionId: 'explain', kind: 'image', role: 'explanation', purpose: 'Show a diagram' }] };
      await assert.rejects(() => acceptAssetBindings(plan, join(root, 'bindings.json'), join(root, 'assets.json')), /Invalid SVG/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('detects when a placed video runs beyond its accepted source duration', () => {
    const document = { format: 'seqvio-explainer', schemaVersion: '1.0', id: 'lesson', fps: 30,
      scenes: [{ type: 'whiteboard', id: 'intro', duration: 100, elements: [],
        media: [{ id: 'clip', kind: 'video', src: 'asset://clip', frame: { x: 0, y: 0, width: 160, height: 90 }, start: 0, duration: 60 }] }] };
    const manifest = { format: 'seqvio-asset-manifest', version: '1.0', planId: 'lesson',
      assets: [{ id: 'clip', kind: 'video', origin: 'supplied', path: 'clip.mp4', sha256: 'a'.repeat(64), durationMs: 1000 }] };
    assert.ok(validateAssetMediaUsage(document, manifest).some((item) => item.code === 'asset_source_overrun'));
    document.scenes[0].media[0].duration = 25;
    assert.deepEqual(validateAssetMediaUsage(document, manifest), []);
    manifest.assets[0].kind = 'image';
    assert.ok(validateAssetMediaUsage(document, manifest).some((item) => item.code === 'asset_media_kind_mismatch'));
  });
});
