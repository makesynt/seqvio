# 录屏定格与视觉对比度 (Footage Freeze & Contrast)

## 一、 录屏素材定格重塑 (Freeze-Framing)

### 1. 为什么禁止暴力 Loop？
* 真实录屏（如命令行、PR 审查、配置操作）通常只有 4~7 秒；
* 若在 20~30 秒的分镜中简单设置 `loop="true"`，画面会疯狂抽搐重播 4~6 次，严重破坏成片的专业感与工程真实性。

### 2. ffmpeg `tpad` 定格命令
通过 `stop_mode=clone`，将视频最后一帧克隆延长至足够时长：
```bash
ffmpeg -y -i raw_screen_record.mp4 \
  -vf "tpad=stop_mode=clone:stop_duration=50" \
  -c:v libx264 -pix_fmt yuv420p -an \
  raw_screen_record.pad.mp4
```
* **效果**：操作演示在播放完毕后，**无缝平稳定格在最终完成态**，自然演化为可信的背景衬底。

---

## 二、 现代毛玻璃 Callout 卡片与 WCAG AA 标准

### 1. 背景暗角降噪 (Footage Scrim)
真实录屏背景细节高频密集，必须在视频正上方、卡片正下方垫一层径向渐变蒙版：
```css
.footage-scrim {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 50%, rgba(7, 10, 14, 0.15) 0%, rgba(7, 10, 14, 0.65) 100%);
  pointer-events: none;
}
```

### 2. 深色毛玻璃卡片规范
```css
.callout-card {
  position: absolute;
  background: rgba(10, 16, 24, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 16px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55), 0 0 24px rgba(56, 232, 216, 0.12);
  backdrop-filter: blur(16px);
  padding: 24px 32px;
  z-index: 10;
}
```

### 3. 文字无障碍色彩角色
* **主标题**：`#ffffff`（对比度 $> 12:1$）；
* **正文描述**：`#d1dbe0`（浅灰青，对比度 $> 8:1$）；
* **高亮青色**：`#38e8d8`（对比度 $> 8.5:1$）；
* **高亮琥珀**：`#ffb75c`（对比度 $> 7:1$）；
* **严禁使用**：`#666666` 或 `#718096` 等暗灰字，在深色背景下会导致对比度暴跌至 1.5:1 的合规灾难。
