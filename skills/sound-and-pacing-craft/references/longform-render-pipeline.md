# 长视频流式压制与渲染管道 (Long-Form Render Pipeline)

## 一、 为什么长视频渲染容易崩溃？

在基于 Headless Chrome / Puppeteer 的渲染引擎（如 HyperFrames）中：
* 默认模式会将所有帧截图为未压缩 PNG 文件写盘，最后调用 ffmpeg 合成；
* 对于一段 **345 秒（10,364 帧）、1080p** 的视频，未压缩临时帧需要占用 **约 86 GB** 磁盘空间；
* 当系统盘（C 盘或 Temp 目录）剩余空间不足 86 GB 时，渲染器会在执行到 25% 阶段触发磁盘耗尽致命异常退出。

---

## 二、 流式编码直通解决方案 (Streaming Encode)

### 1. 配置环境变量解除时长门禁
默认引擎对流式压制有时长保护（通常 240 秒以内才开启流式）：
```powershell
$env:PRODUCER_STREAMING_ENCODE_MAX_DURATION_SECONDS = "900"
npx hyperframes render . -o renders/final.mp4
```

### 2. 流式渲染的技术原理
* 浏览器捕获单帧后，**不写盘存文件**，而是直接通过标准输入流（stdin pipe）推入 ffmpeg 进程；
* ffmpeg 实时进行 H.264 视频编码；
* 磁盘占用从 86 GB 瞬间骤降至零额外占用，仅占用成片 MP4 的 36 MB 文件空间。

---

## 三、 GSAP 确定性时间轴与 Seeking 安全

为确保渲染器在跳帧和多线程并发截帧时不会出现元素状态漂移：

### 1. 分镜显示窗口硬重置
```javascript
const windows = [
  ["#s01", 0.0, 43.4],
  ["#s02", 43.4, 79.8],
  // ...
];
windows.forEach(([sel, a, b]) => {
  tl.set(sel, { opacity: 1 }, a).set(sel, { opacity: 0 }, b - 0.001);
});
```

### 2. 杜绝 CSS 与 GSAP Transform 覆盖冲突
严禁在 CSS 中写 `transform: translate(-50%, -50%)` 同时在 GSAP 中给 `y` 加动画（会导致 GSAP 覆盖掉 X 轴的位移）。
**必须在 GSAP 内部使用标准百分比参数**：
```javascript
tl.fromTo("#card",
  { scale: 0.9, opacity: 0, xPercent: -50, yPercent: -50 },
  { scale: 1.0, opacity: 1, duration: 0.6, xPercent: -50, yPercent: -50 }
);
```

### 3. 全局时间线注册
必须将 GSAP timeline 挂载至全局注册表，使渲染器能够自省与寻道：
```javascript
window.__timelines = window.__timelines || {};
window.__timelines.main = tl;
```
