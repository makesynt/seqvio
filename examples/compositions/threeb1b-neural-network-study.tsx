import React from 'react';
import { VideoComposition, Scene, Transition } from '@seqvio/core';
import {
  WhiteboardScene,
  DrawText,
  DrawShape,
  excalidrawTheme,
} from '@seqvio/whiteboard';

const W = 1280;
const H = 720;
const FPS = 30;

const input = [
  [0, 0, 1, 1, 0],
  [0, 1, 0, 0, 1],
  [1, 0, 0, 0, 0],
  [1, 0, 0, 0, 0],
  [0, 1, 0, 0, 1],
];

function PixelInput() {
  const cells = input.flatMap((row, y) =>
    row.map((value, x) => (
      <DrawShape
        key={`pixel-${x}-${y}`}
        type="rectangle"
        position={{ x: 185 + x * 42, y: 320 + y * 42 }}
        size={{ width: 32, height: 32 }}
        start={18 + (x + y) * 3}
        duration={24}
        strokeColor={value ? '#e4572e' : '#c8d0d8'}
        strokeWidth={2}
        fillColor={value ? '#f6a57a' : '#f4f6f8'}
        fillDelay={0.15}
      />
    )),
  );
  return <>{cells}</>;
}

function NeuronLayer({
  x,
  count,
  start,
  color,
  prefix,
}: {
  x: number;
  count: number;
  start: number;
  color: string;
  prefix: string;
}) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <DrawShape
          key={`${prefix}-${index}`}
          type="circle"
          position={{ x, y: 210 + index * (280 / Math.max(1, count - 1)) }}
          size={48}
          start={start + index * 4}
          duration={28}
          strokeColor={color}
          strokeWidth={3}
          fillColor="#ffffff"
          fillDelay={0.2}
        />
      ))}
    </>
  );
}

function Connector({
  from,
  to,
  start,
  color = '#8ea0ad',
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  start: number;
  color?: string;
}) {
  return (
    <DrawShape
      type="arrow"
      from={from}
      to={to}
      start={start}
      duration={24}
      strokeColor={color}
      strokeWidth={2}
    />
  );
}

function NeuralNetworkScene() {
  const hiddenYs = [210, 350, 490];
  const outputYs = [240, 360, 480];
  return (
    <WhiteboardScene
      width={W}
      height={H}
      texture="whiteboard"
      background="#ffffff"
      theme={excalidrawTheme}
      singlePen={false}
    >
      <DrawText
        text="How does a neural network see a 3?"
        position={{ x: 640, y: 86 }}
        align="center"
        fontSize={42}
        fontWeight="bold"
        start={0}
        duration={42}
        strokeColor="#24313b"
      />
      <DrawText
        text="It turns pixels into a pattern of evidence."
        position={{ x: 640, y: 136 }}
        align="center"
        fontSize={24}
        start={30}
        duration={36}
        strokeColor="#65737e"
      />

      <PixelInput />
      <DrawText text="pixels" position={{ x: 270, y: 575 }} align="center" fontSize={26} start={55} duration={30} strokeColor="#24313b" />

      <NeuronLayer x={570} count={3} start={80} color="#3f7cac" prefix="hidden" />
      <NeuronLayer x={860} count={3} start={104} color="#5b8c5a" prefix="pattern" />
      <NeuronLayer x={1090} count={3} start={128} color="#d17a22" prefix="output" />

      {hiddenYs.flatMap((y, i) =>
        outputYs.map((outY, j) => (
          <Connector key={`a-${i}-${j}`} from={{ x: 595, y }} to={{ x: 835, y: outY }} start={148 + (i + j) * 3} />
        )),
      )}
      {outputYs.flatMap((y, i) =>
        [240, 360, 480].map((outY, j) => (
          <Connector key={`b-${i}-${j}`} from={{ x: 885, y }} to={{ x: 1065, y: outY }} start={184 + (i + j) * 3} color="#b0a18c" />
        )),
      )}

      <DrawText text="edges" position={{ x: 570, y: 575 }} align="center" fontSize={26} start={180} duration={30} strokeColor="#24313b" />
      <DrawText text="curves" position={{ x: 860, y: 575 }} align="center" fontSize={26} start={204} duration={30} strokeColor="#24313b" />
      <DrawText text="answer" position={{ x: 1090, y: 575 }} align="center" fontSize={26} start={228} duration={30} strokeColor="#24313b" />

      <DrawText text="3" position={{ x: 1090, y: 360 }} align="center" fontSize={62} fontWeight="bold" start={248} duration={40} strokeColor="#d17a22" />
      <DrawShape type="circle" position={{ x: 1090, y: 360 }} size={88} start={242} duration={42} strokeColor="#d17a22" strokeWidth={4} />
      <DrawText
        text="It builds useful patterns, layer by layer."
        position={{ x: 640, y: 655 }}
        align="center"
        fontSize={22}
        start={270}
        duration={48}
        strokeColor="#24313b"
      />
    </WhiteboardScene>
  );
}

export default function ThreeB1BNeuralNetworkStudy() {
  return (
    <VideoComposition id="threeb1b-neural-network-study" width={W} height={H} fps={FPS} backgroundColor="#ffffff">
      <Scene id="neural-network" duration={330}>
        <NeuralNetworkScene />
      </Scene>
      <Transition type="fade" duration={12} />
    </VideoComposition>
  );
}

export const meta = {
  duration: 330,
  fps: FPS,
  width: W,
  height: H,
};
