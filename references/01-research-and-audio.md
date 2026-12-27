# 01 · 歌曲考据与音频时间轴

## 目标

在写任何画面或代码之前，先得到两份可验证的输入：

1. **歌曲事实表**：曲名、P主、演唱、发行信息、可靠歌词、主题母题。
2. **音频时间轴**：总时长、BPM、拍网格、段落边界、人声起落区间、换气/重音位置。

> 铁律：**歌词文本以官方/可靠来源为准，时间以用户提供的音频为准。** 二者不能互相替代。

---

## 一、歌曲考据（先搜再做）

### 1. 检索顺序

1. 用「曲名 + 歌手 + 日文原名 + 时长」检索，先确认是哪一首歌，避免同名曲。
2. 优先查术力口百科（如 Vocawiki）、初音ミク Wiki、官方投稿说明、音乐平台条目。
3. 打开一个可读的歌词页，保存**日文原词**；中文翻译只作意译参考，不直接照搬。
4. 记录来源 URL 与抓取日期，写入事实表。

### 2. 本次会话实际用过的检索

- `覆盆子 重音テト ラズベリー 重音Teto 日文 2:41 歌曲`
- `"ラズベリー" "カササギ" 重音テト BPM 柿崎 公式 サイト 歌詞 ピアプロ`
- 读取 `https://voca.wiki/覆盆子`
- 尝试读取 `https://w.atwiki.jp/hmiku/pages/81727.html`（当时网络失败，未作为依据）

### 3. 事实表模板

```yaml
title_ja: ラズベリー
title_zh: 覆盆子
title_romaji: Raspberry
music_lyrics: カササギ
vocal: 重音テト
release: 2026-11-04
source: https://voca.wiki/覆盆子
audio_duration: 161.667
audio_format: 44.1kHz stereo MP3
themes: [树莓/覆盆子, 星空, 花瓣, 未说出口的暗恋, 信纸/独白, 时钟, 雨]
tone: 酸甜、克制、逞强、反复祈祷又反复落空
```

### 4. 从歌曲提炼视觉母题

不要从「二次元」三个字直接堆樱花、和服、赛博霓虹。先问：

- 歌名里有没有一个**可画成符号**的物？→ 覆盆子 → 圆形莓果 + 叶冠 + 耳坠 + 封面字标。
- 歌词反复出现哪些场景？→ 星空、花瓣、信纸、房间、时钟、雨。
- 情绪曲线是什么？→ 轻唱 → 主歌压抑 → 副歌爆发 → 桥段独白 → 二次副歌 → 尾声收束。
- 哪个颜色能代表「酸甜」？→ 树莓红 `#ed214e`，不是粉红。

把母题写成一句话，例如：

> 用树莓红、奶油纸白、深夜蓝三色，把「藏在星空里的暗恋」做成一场日系海报式文字影像；人物是原创侧脸少女，莓果耳坠是她的记号。

---

## 二、音频时间轴

### 1. 先读元数据

```bash
ffprobe -v error -show_entries format:stream=codec_name,codec_type,sample_rate,channels,duration -of json song.mp3
```

本次结果：`161.6667 s`、`44100 Hz`、双声道、MP3。后续所有 cue 都以 **161.667 s** 为总长基准。

### 2. 人声/鼓点分离（推荐）

本次使用 `demucs` 的 `htdemucs`，CPU 即可：

```python
import soundfile as sf, torch, numpy as np
from demucs.pretrained import get_model
from demucs.apply import apply_model
from scipy.signal import resample_poly

m = get_model('htdemucs'); m.eval()
x, s = sf.read('song.mp3', dtype='float32')
a = torch.from_numpy(x.T.copy()); ref = a.mean(0)
with torch.no_grad():
    y = apply_model(m, ((a-ref.mean())/ref.std())[None], device='cpu', shifts=0, overlap=0.18)[0] * ref.std()
v = resample_poly(y[m.sources.index('vocals')].numpy().mean(0), 160, 441)
d = resample_poly(y[m.sources.index('drums')].numpy().mean(0), 160, 441)
np.save('v.npy', v); np.save('d.npy', d)   # 16 kHz
```

没有 demucs 时，可退化为：取中置声道 `(L+R)/2`、用能量包络找静音/起音。精度会下降，但足以做粗切分。

### 3. BPM 与拍网格

本次对整曲做频谱通量（spectral flux）自相关，峰值在 `216.0 /min`，即：

- **BPM = 108**
- 每拍 `60/108 = 0.5556 s`（代码里写作 `5/9`）
- 八分音符 `0.2778 s`，每小节 4 拍 `2.222 s`

代码里不要累计 `setInterval` 计时；只把 BPM 用作**视觉脉冲**：

```js
const beat = 60 / bpm;
const pulse = Math.pow(1 - fract(t / beat + 0.003), 4); // 每拍一次快速衰减
```

### 4. 人声区间与换气

对分离后的 `v.npy` 做 20 ms RMS 包络，阈值 `0.028`，合并小于 6 帧的间隙，得到人声活动区间。本次关键点：

- 第一句起音：约 `1.90 s`（cue 取 `1.88`，留一帧提前量）
- 主歌进入：约 `11.66 s`（cue 取 `11.58`）
- 第一次副歌：约 `47.2 s`（cue 取 `47.68` 的「ラズベリー」重拍）
- 第二次副歌：约 `125 s`（cue 取 `125.42`）
- 尾句：`159.61 s`，`160.81 s` 收束

把区间打印成「时间-能量条」逐段核对，比只看 ASR 文本可靠。

### 5. 关于 Whisper

本次用 `whisper tiny` 对分离人声做识别，结果**大量错词/幻觉**（把歌词识别成完全不同的句子）。结论：

- **不要把 ASR 文本当歌词。** 歌词只从可靠来源取。
- ASR 只可用于粗略定位「这一句大概在哪」，最终入点仍以人声包络、鼓点/重音和逐句试听为准。
- 没有可靠歌词来源时，宁可向用户索要歌词或授权文本，不要猜。

### 6. 分段

按能量、鼓点密度和歌词重复，把歌切成 7–9 段。本次：

| 段落 | 约略时间 | 内容 |
|---|---|---|
| 前奏/轻唱 | 0–11.6 s | 莓果滴答、耳语标题 |
| 主歌 A | 11.6–29.2 s | 压抑、逞强 |
| 主歌 B | 29.2–45.9 s | 花与镜面自省 |
| 副歌 1 | 47.7–63.8 s | 莓果、星星、花瓣的快速切换 |
| 独白/桥段 | 65.2–89.4 s | 信纸、月亮、房间 |
| 副歌前/副歌 2 | 98.0–141.6 s | 雨、风暴、第二次副歌 |
| 尾声 | 143.0–161.7 s | 道路、双人、收束 |

分段不是为了做字幕，而是为了决定：**哪里换色板、哪里换构图、哪里允许 0.9–1.3 s 的短句、哪里留 rest。**

---

## 三、把时间轴交给 cue 表

每一条 cue 至少包含：

```js
[入点秒, 场景id, 字效模式, '日文/分行，*强调*', '中文意译']
```

入点规则：

1. **首字起音优先**：cue 时间取人声真正开始前 0.02–0.08 s，保证字先到、声后到。
2. **重拍句可略晚**：副歌「ラズベリー」这类重拍词，取鼓点重音而不是换气点。
3. **同场景连续句**：只写新句入点；场景切换才触发 `makeScene`。
4. **过场 rest**：在乐器段/长换气处留一条无歌词 cue，给画面呼吸。
5. **结尾**：最后一条 `stop` 放在尾音收束后，不要等音频自然结束才切。

### 可选：第二行 pickups

如果一句话分两行、第二行在换气后才唱，单靠逐字均速会「提前把第二行打完」。本次在 `player.js` 里加 `pickups` 绝对秒表：

```js
const pickups = {
  11.58: 12.53,   // cue 入点: 第二行实际起唱秒
  13.61: 14.62,
  // ...
};
```

渲染时：第一行按常规逐字，第二行从 `pickup - base - 0.085` 开始重新计时。**只有确实听出第二行晚进时才加，不要全表硬套。**

---

## 四、交付给下一步的产物

- `analysis.json`：时长、BPM、拍长、段落、人声区间、重音点。
- `factsheet.md`：歌曲事实表 + 来源 + 母题一句话。
- `cues.js`：完整 cue 表（见 `02-cue-sheet-and-rhythm.md`）。
- `pickups`（可选）：第二行晚进表。

## 五、可直接运行的脚本

```bash
python scripts/analyze_audio.py song.mp3 --out analysis.json
```

- 依赖：`numpy scipy soundfile`（`demucs` 可选）。
- 输出：`duration`、`bpm`、`beat`、`onsets`、`energy_segments`、`suggested_sections`。
- 它只做「测量」，不替代试听与人工判断。
