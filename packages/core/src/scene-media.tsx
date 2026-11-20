import React from 'react';
import { useCurrentFrame } from './frame';
import { useComposition } from './composition';
import { sceneMotionStyle } from './scene-motion';
import type { SceneMediaSpec } from './explainer-document/schema';

export const SceneMediaLayer: React.FC<{ items: SceneMediaSpec[]; sceneDuration: number }> = ({ items, sceneDuration }) => {
  const frame = useCurrentFrame();
  const { config } = useComposition();
  return <div data-seqvio-scene-media style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
    {items.map((item) => {
      const start = item.start ?? 0;
      const duration = item.duration ?? Math.max(1, sceneDuration - start);
      const localFrame = frame - start;
      if (localFrame < 0 || localFrame >= duration) return null;
      const motion = item.enter ? sceneMotionStyle(localFrame, duration, { enter: item.enter }) : {};
      const fit = item.fit ?? 'contain';
      return <div key={item.id} data-annotation-target={item.id} data-seqvio-media-item={item.id}
        style={{ position: 'absolute', left: item.frame.x, top: item.frame.y,
          width: item.frame.width, height: item.frame.height, overflow: 'hidden', ...motion }}>
        {item.kind === 'image'
          ? <img src={item.src} alt="" style={{ width: '100%', height: '100%', objectFit: fit }} />
          : <video src={item.src} muted playsInline preload="auto"
              data-seqvio-seekable-media="true"
              data-seqvio-media-frame={Math.max(0, localFrame + (item.sourceStartFrame ?? 0))}
              data-seqvio-media-fps={item.sourceFps ?? config.fps ?? 30}
              style={{ width: '100%', height: '100%', objectFit: fit }} />}
      </div>;
    })}
  </div>;
};
