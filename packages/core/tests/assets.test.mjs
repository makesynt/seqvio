import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateAssetPlan,
  validateAssetManifest,
  collectExplainerAssetIds,
  resolveExplainerAssets,
  buildRenderPlanFromDocument,
  validateExplainerDocument,
} from '../dist/index.js';

const plan = {
  format: 'seqvio-asset-plan', version: '1.0', id: 'lesson-assets',
  requirements: [{ id: 'flow-image', sectionId: 'mechanism', kind: 'image', role: 'explanation', purpose: 'Show the data flow' }],
};
const hash = 'a'.repeat(64);

describe('accepted asset contract', () => {
  it('keeps planning separate from accepted bytes and rejects fabricated evidence', () => {
    assert.deepEqual(validateAssetPlan(plan), []);
    const manifest = { format: 'seqvio-asset-manifest', version: '1.0', planId: plan.id,
      assets: [{ id: 'flow-image', kind: 'image', origin: 'supplied', path: './flow.svg', sha256: hash }] };
    assert.deepEqual(validateAssetManifest(manifest, plan), []);
    const evidencePlan = { ...plan, requirements: [{ ...plan.requirements[0], role: 'evidence' }] };
    const generated = { ...manifest, assets: [{ ...manifest.assets[0], origin: 'generated' }] };
    assert.ok(validateAssetManifest(generated, evidencePlan).some((item) => item.code === 'generated_evidence'));
    assert.ok(validateAssetManifest({ ...manifest, assets: [] }, plan).some((item) => item.code === 'unresolved_asset'));
  });

  it('resolves only referenced scene media and leaves the authoring IR intact', () => {
    const document = { format: 'seqvio-explainer', schemaVersion: '1.0', id: 'lesson',
      scenes: [
        { type: 'whiteboard', id: 'intro', elements: [{ id: 'visual', type: 'image', src: 'asset://flow-image', start: 0, duration: 10 }] },
        { type: 'browser', id: 'demo', sourceVideo: 'recording.mp4' },
      ] };
    assert.deepEqual(collectExplainerAssetIds(document), ['flow-image']);
    const resolved = resolveExplainerAssets(document, new Map([['flow-image', 'file:///flow.svg']]));
    assert.equal(resolved.scenes[0].elements[0].src, 'file:///flow.svg');
    assert.equal(document.scenes[0].elements[0].src, 'asset://flow-image');
    assert.equal(resolved.scenes[1].sourceVideo, 'recording.mp4');
    assert.throws(() => resolveExplainerAssets(document, new Map()), /Unresolved asset:\/\/flow-image/);
  });

  it('invalidates only a chapter that references changed accepted bytes', () => {
    const document = { format: 'seqvio-explainer', schemaVersion: '1.0', id: 'lesson',
      chapters: [{ id: 'opening', sceneIds: ['intro'] }, { id: 'detail', sceneIds: ['demo'] }],
      scenes: [
        { type: 'whiteboard', id: 'intro', elements: [{ id: 'visual', type: 'image', src: 'asset://flow-image', start: 0, duration: 10 }] },
        { type: 'code', id: 'demo', language: 'ts', source: 'ok()', steps: [{ id: 'show', at: 0, action: 'type' }] },
      ] };
    const before = buildRenderPlanFromDocument(document, new Map([['flow-image', 'a'.repeat(64)]]));
    const after = buildRenderPlanFromDocument(document, new Map([['flow-image', 'b'.repeat(64)]]));
    assert.notEqual(before.chapters[0].contentHash, after.chapters[0].contentHash);
    assert.equal(before.chapters[1].contentHash, after.chapters[1].contentHash);
  });

  it('reports malformed asset URIs during structural validation', () => {
    const document = { format: 'seqvio-explainer', schemaVersion: '1.0', id: 'lesson',
      scenes: [{ type: 'whiteboard', id: 'intro', elements: [
        { id: 'visual', type: 'image', src: 'asset://Bad Id', position: { x: 0, y: 0 }, duration: 10 },
      ] }] };
    assert.ok(validateExplainerDocument(document).some((item) => item.code === 'invalid_asset_uri'));
    assert.throws(() => resolveExplainerAssets(document, new Map()), /Invalid asset URI/);
  });
});
