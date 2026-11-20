#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const sourcePath = path.join(root, "output", "seqvio-product-hunt-html-anything.manifest.json");
const outputPath = path.join(root, "output", "seqvio-product-hunt-zh.manifest.json");
const startsPath = path.join(root, "output", "seqvio-product-hunt-html-anything.starts.json");
const source = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
const starts = JSON.parse(fs.readFileSync(startsPath, "utf8"));

const translations = {
  hook: "Seqvio，智能体的讲解视频工具",
  task: "我们用一个主题生成完整页面，再检查桌面端、移动端和浏览器交互状态",
  review: "编辑文档和视觉设计让故事与画面方向在执行前就可以审阅",
  "visual-whiteboard": "先用白板讲清用户价值",
  "visual-system": "再呈现真实的渲染、时间和捕获流程",
  "visual-evidence": "最后保留页面和浏览器证据",
  sync: "解释节拍把语音短语绑定到画面动作和证据，语义时间轴让它们保持同步",
  qa: "确定性质量检查会在渲染前发现空白画面、溢出、节奏、短语对齐和证据引用错误",
  applications: "同一套证据工作流，可以用于拉取请求评审、工具对比、教程验证、概念讲解、产品评测和技能评测",
  closing: "Seqvio 让智能体工作变成可验证的讲解",
};

const narration = source.narration.map((cue) => ({
  ...cue,
  text: translations[cue.id] ?? cue.text,
}));
const result = {
  ...source,
  narration,
  duration: Math.max(source.duration, ...Object.values(starts).map((frame) => frame + 1)),
  tracks: [],
  lockToAudio: true,
};
fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`);
console.log(outputPath);
