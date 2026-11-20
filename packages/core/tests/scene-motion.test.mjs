import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sceneMotionStyle, validateExplainerDocument, compileExplainerDocumentToTsx, sceneDurationFrames } from '../dist/index.js';

const document = {
  format: 'seqvio-explainer', schemaVersion: '1.0', id: 'motion-demo', fps: 30,
  scenes: [{
    type: 'whiteboard', id: 'intro',
    motion: { enter: { preset: 'rise', durationFrames: 12, easing: 'ease-out' } },
    elements: [{ id: 'image', type: 'image', src: './picture.svg', position: { x: 100, y: 100 }, duration: 30 }],
    explanation: {
      cues: [{ id: 'voice', text: 'Reveal the picture.' }],
      beats: [{ id: 'reveal', cueId: 'voice', anchor: { text: 'picture' },
        visuals: [{ targetId: 'image', action: 'reveal', motion: { preset: 'fade', durationFrames: 15 } }] }],
    },
  }],
};

describe('scene and target motion', () => {
  it('compiles a scene entrance and an image Beat override', () => {
    assert.deepEqual(validateExplainerDocument(document), []);
    const { code } = compileExplainerDocumentToTsx(document);
    assert.match(code, /<SceneMotionStage motion=/);
    assert.match(code, /motionPreset=\{"fade"\}/);
    assert.match(code, /duration=\{15\}/);
  });

  it('rejects unsupported target-specific motion rather than silently dropping it', () => {
    const invalid = structuredClone(document);
    invalid.scenes[0].elements[0].type = 'text';
    invalid.scenes[0].elements[0].text = 'Picture';
    assert.ok(validateExplainerDocument(invalid).some((item) => item.code === 'unsupported_motion_target'));
  });

  it('derives identical scene style for repeated direct seeks', () => {
    const motion = document.scenes[0].motion;
    assert.deepEqual(sceneMotionStyle(5, 60, motion), sceneMotionStyle(5, 60, motion));
    assert.equal(sceneMotionStyle(12, 60, motion).opacity, 1);
    assert.equal(sceneMotionStyle(0, 60, motion).opacity, 0);
    const overlap = { enter: { preset: 'fade', durationFrames: 20 }, exit: { preset: 'fade', durationFrames: 20 } };
    assert.ok(sceneMotionStyle(15, 30, overlap).opacity < 1);
    assert.ok(sceneMotionStyle(15, 30, overlap).opacity > 0);
  });

  it('places external image or video media at a semantic Beat', () => {
    const withMedia = structuredClone(document);
    withMedia.scenes[0].media = [{
      id: 'broll', kind: 'video', src: 'asset://demo-clip',
      frame: { x: 200, y: 100, width: 480, height: 270 },
      duration: 45, sourceFps: 30,
      enter: { preset: 'fade', durationFrames: 8 },
    }];
    withMedia.scenes[0].explanation.beats[0].visuals.push({ targetId: 'broll', action: 'reveal' });
    assert.deepEqual(validateExplainerDocument(withMedia), []);
    const { code } = compileExplainerDocumentToTsx(withMedia);
    assert.match(code, /<SceneMediaLayer items=/);
    assert.match(code, /<SceneMotionStage[\s\S]*<SceneMediaLayer/);
    assert.match(code, /"id":"broll"/);
    assert.match(code, /"start":0/);
    assert.ok(sceneDurationFrames({ ...document.scenes[0], media: [
      { id: 'late', kind: 'video', src: 'clip.mp4', frame: { x: 0, y: 0, width: 160, height: 90 }, start: 200, duration: 45 },
    ] }, 30) >= 245);
    const invalid = structuredClone(withMedia);
    invalid.scenes[0].media[0].frame.width = -1;
    assert.ok(validateExplainerDocument(invalid).some((item) => item.code === 'invalid_media_size'));
  });
});
