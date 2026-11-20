import React from 'react';
import { useSceneOutputDuration, useSceneOutputFrame } from './frame';
import type { SceneMotionPhaseSpec, SceneMotionSpec } from './explainer-document/schema';

function clamp(value: number): number { return Math.max(0, Math.min(1, value)); }

function ease(value: number, kind: SceneMotionPhaseSpec['easing']): number {
  const t = clamp(value);
  if (kind === 'ease-in') return t * t;
  if (kind === 'ease-out') return t * (2 - t);
  if (kind === 'ease-in-out') return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
  return t;
}

/** A pure frame-to-style function, safe for direct seek and chapter rendering. */
export function sceneMotionStyle(frame: number, durationFrames: number, motion: SceneMotionSpec): React.CSSProperties {
  const enter = motion.enter;
  const exit = motion.exit;
  const entering = enter && frame < enter.durationFrames
    ? ease(frame / enter.durationFrames, enter.easing) : 1;
  const exiting = exit && frame >= durationFrames - exit.durationFrames
    ? 1 - ease((frame - (durationFrames - exit.durationFrames)) / exit.durationFrames, exit.easing) : 1;
  const opacity = clamp(entering * exiting);
  const translateY = (enter?.preset === 'rise' ? (1 - entering) * 24 : 0)
    + (exit?.preset === 'rise' ? (1 - exiting) * 24 : 0);
  const scale = (enter?.preset === 'scale' ? 0.92 + entering * 0.08 : 1)
    * (exit?.preset === 'scale' ? 0.92 + exiting * 0.08 : 1);
  const transforms = [translateY ? `translateY(${translateY}px)` : '', scale !== 1 ? `scale(${scale})` : ''].filter(Boolean);
  return { opacity, transform: transforms.join(' ') || 'none' };
}

export const SceneMotionStage: React.FC<{
  motion: SceneMotionSpec;
  durationFrames: number;
  children: React.ReactNode;
}> = ({ motion, durationFrames, children }) => {
  const frame = useSceneOutputFrame();
  const outputDuration = useSceneOutputDuration() ?? durationFrames;
  return <div data-seqvio-scene-motion style={{ width: '100%', height: '100%', ...sceneMotionStyle(frame, outputDuration, motion) }}>{children}</div>;
};
