# 旁白语速调控与意群切片 (Narration Pacing & Chunking)

## 一、 为什么不能全局拉伸音频？

许多创作者尝试用变速算法（如 SoundTouch、WSOLA、ffmpeg `atempo`）来调整语速：
1. **音质劣化**：降速会导致共振峰漂移，产生电音、金属回音或重影；
2. **本质缺陷未解**：全局拉伸只是将连珠炮变成了“缓慢的连珠炮”，**仍然没有为音效留出听觉真空期**，音效依然会被旁白盖住。

---

## 二、 意群切片（Semantic Chunking）工作流

### 1. 诊断与分句
将长段文本按“意群”切开，原则：
* 每个切片为一个完整的独立意思，字数控制在 10 ~ 25 字；
* 英文专有名词（如 *Whoosh*、*Impact*、*ExplanationBeat*）前后保留逗号或顿号，隔离中文与英文字符串；
* 标记出“需要展示音效”的关键短句。

**示例（S04 意群拆分）：**
1. `"比如移动。Whoosh 就是移动的线索。"` $\rightarrow$ [留白 0.6s]
2. `"柔和的 Soft Whoosh，适合把大卡片推入画面中心。"` $\rightarrow$ **[纯音效留白 1.0s]**
3. `"短促的 Fast Whoosh，适合快速切屏和列表刷过。"` $\rightarrow$ **[纯音效留白 1.0s]**
4. `"科技感强的 Digital Sweep，适合展开系统面板和控制台。"` $\rightarrow$ **[纯音效留白 1.0s]**
5. `"记住：提前那十几毫秒，是为了把注意力推向切点。"` $\rightarrow$ [留白 0.6s]
6. `"但千万别逢切必响——每个镜头都响，真正的运动感反而消失了。"` $\rightarrow$ [留白 1.0s]

---

## 三、 Python 原生 PCM 静音注入实现

由于 CosyVoice / 多数 TTS 返回标准 PCM 字节流（以 22050Hz / 16-bit / Mono 为例）：

```python
import io, wave, requests

def synthesize_with_pauses(session, host, segments, ref_audio_bytes, target_wav):
    combined_pcm = bytearray()

    for text, pause_sec in segments:
        # 1. 独立合成短句，发音沉稳，不暴冲
        res = session.post(
            f"{host}/inference_cross_lingual",
            files={"tts_text": (None, text), "prompt_wav": ("p.wav", io.BytesIO(ref_audio_bytes), "audio/wav")},
            timeout=120
        )
        res.raise_for_status()
        combined_pcm.extend(res.content)

        # 2. 精确注入二进制零采样（22050 采样率 * 2 字节/采样 = 44100 字节/秒）
        silence_bytes = b"\x00\x00" * int(22050 * pause_sec)
        combined_pcm.extend(silence_bytes)

    with wave.open(str(target_wav), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(22050)
        out.writeframes(combined_pcm)
```
