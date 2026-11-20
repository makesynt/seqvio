import { execFile } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { promisify } from 'node:util';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import type { AssetKind, ResolvedAsset } from '@seqvio/core';

const execFileAsync = promisify(execFile);
type MediaFacts = Pick<ResolvedAsset, 'width' | 'height' | 'durationMs' | 'fps'>;

function svgFacts(filePath: string): MediaFacts {
  const source = fs.readFileSync(filePath, 'utf8').slice(0, 65536);
  const tag = /<svg\b[^>]*>/i.exec(source)?.[0];
  if (!tag) throw new Error(`Invalid SVG image: ${filePath}`);
  const number = (name: string) => {
    const raw = new RegExp(`\\b${name}=["']([0-9.]+)(?:px)?["']`, 'i').exec(tag)?.[1];
    return raw ? Number(raw) : undefined;
  };
  const viewBox = /\bviewBox=["']\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)\s*["']/i.exec(tag);
  const width = number('width') ?? (viewBox ? Number(viewBox[1]) : undefined);
  const height = number('height') ?? (viewBox ? Number(viewBox[2]) : undefined);
  if (!width || !height || !Number.isFinite(width) || !Number.isFinite(height)) {
    throw new Error(`SVG needs positive width/height or viewBox: ${filePath}`);
  }
  return { width, height };
}

/** Probe a local accepted file before it becomes a render dependency. */
export async function probeAcceptedAsset(kind: AssetKind, filePath: string): Promise<MediaFacts> {
  if (kind === 'image' && !new Set(['.svg', '.png', '.jpg', '.jpeg', '.webp', '.bmp', '.avif']).has(path.extname(filePath).toLowerCase())) {
    throw new Error(`Image asset needs a supported still-image file: ${filePath}`);
  }
  if (kind === 'image' && path.extname(filePath).toLowerCase() === '.svg') return svgFacts(filePath);
  let output = '';
  try {
    const result = await execFileAsync(ffmpeg.path, ['-hide_banner', '-i', filePath], {
      windowsHide: true, maxBuffer: 2 * 1024 * 1024,
    });
    output = `${result.stdout}\n${result.stderr}`;
  } catch (error) {
    const failed = error as Error & { stderr?: string; stdout?: string };
    output = `${failed.stdout ?? ''}\n${failed.stderr ?? ''}`;
    if (!output.includes('Input #0')) throw new Error(`Cannot read ${kind} asset ${filePath}: ${failed.message}`);
  }
  const video = /Stream #\S+: Video:[^\r\n]*/.exec(output)?.[0];
  const audio = /Stream #\S+: Audio:[^\r\n]*/.exec(output)?.[0];
  if (kind === 'audio' && !audio) throw new Error(`Asset has no audio stream: ${filePath}`);
  if (kind !== 'audio' && !video) throw new Error(`Asset has no video/image stream: ${filePath}`);
  const dimensions = video ? /\b(\d{2,5})x(\d{2,5})\b/.exec(video) : undefined;
  const duration = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(output);
  const durationMs = duration
    ? Math.round((Number(duration[1]) * 3600 + Number(duration[2]) * 60 + Number(duration[3])) * 1000)
    : undefined;
  if (kind !== 'image' && (!durationMs || durationMs <= 0)) throw new Error(`Asset needs a readable duration: ${filePath}`);
  const fps = video ? /\b(\d+(?:\.\d+)?) fps\b/.exec(video) : undefined;
  return {
    ...(dimensions ? { width: Number(dimensions[1]), height: Number(dimensions[2]) } : {}),
    ...(durationMs ? { durationMs } : {}),
    ...(fps ? { fps: Number(fps[1]) } : {}),
  };
}
