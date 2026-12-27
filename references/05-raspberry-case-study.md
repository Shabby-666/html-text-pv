# 05 · 案例复盘：《覆盆子》文字 PV

> 本文只记录**这次会话实际发生并产出成片**的路径。所有数字来自 `session.v4.jsonl` 与最终 `覆盆子 · 文字PV.html`。

---

## 一、起点

用户原始请求只有一句：

```text
@覆盆子.mp3 给这首歌使用HTML语言编写一个文字PV动画，二次元ACG风格，关于这首歌允许先进行搜索
```

没有给歌词、分镜、色板、参考图，也没有要求具体技术栈。最终成片：

- 文件：`覆盆子 · 文字PV.html`，**3,790,909 字节（约 3.8 MB）**
- 时长：**161.667 s**（2:41.67）
- 画布：1600×900，单文件离线
- 内容：80 条 cue、40 个场景、20 种构图、14 种字效、8 套色板、3 款开源日文字体、原创分层 SVG 人物
- 交互：封面「播放 PV」、进度条、中文开关、静音、全屏、键盘快捷键、片尾重播
- 预览：`覆盆子 · 分镜预览.jpg`（四格：封面 / 星空副歌 / 花瓣竖排 / 人物镜头）

---

## 二、实际工作流（按时间）

### 1. 建计划（4 个任务）

`music`（核对歌曲与时间轴）→ `art`（角色、分镜、字效）→ `html`（本地播放与逐段同步）→ `check`（关键画面与播放验收）。

### 2. 检索与考据

- `web_search` 因 API Key 401 失败；改用 `edge_search`（Bing）+ `edge_read`。
- 查得：**《ラズベリー》（覆盆子）**，**カササギ** 作词作曲，**重音テト** 演唱，2026-11-04 投稿，Synthesizer V 原创曲。
- 从 Vocawiki 取得日文原词；注意同名曲/翻调很多，用「歌手 + 日文名 + 时长 2:41」交叉确认。
- 提炼母题：**覆盆子、星空、花瓣、未说出口的暗恋、信纸/独白、时钟、雨**。
- 一句话美术方向：树莓红 + 奶油纸白 + 深夜蓝，日系海报排版，原创侧脸少女 + 莓果耳坠。

### 3. 音频分析

- `ffprobe`：161.6667 s、44.1 kHz、双声道 MP3。
- `demucs htdemucs`（CPU）分离人声/鼓点，保存 16 kHz `v.npy` / `d.npy`。
- 频谱通量自相关：峰值 **216/min → BPM 108**，一拍 `5/9 s`，八分 `0.2778 s`。
- 人声 20 ms RMS 包络（阈值 .028）得到起落区间：首句 **1.90 s**、主歌 **11.66 s**、副歌约 **47.2 / 125 s**、尾句 **159.61 s**。
- Whisper tiny 对分离人声的识别结果**错词严重**，弃用为歌词来源；只把包络/重音当时间依据，歌词以 Vocawiki 为准。

### 4. 美术与素材

- 两次调用图片生成（`agnes-image-2.5-flash`、`agnes-image-2.1-flash`），均返回 `Error: fetch failed`。
- 没有等待或反复重试，改为**手绘分层 SVG**：
  - 侧脸少女：body / head / eyeArt / shut / mane / ribbon / jewel / 泪滴，全部可分组驱动；
  - 覆盆子：13 颗果粒 + 叶冠 + 高光；花、四角星、花瓣；
  - 场景：tick 滴答环、halo 光环、poster 封面、orbit 星轨、garden 花圃、clock 钟面、note 信纸、rainfall 雨幕、seal 印章等。
- 字体从 Google Fonts 镜像下载（部分请求超时，换 `cdn.jsdelivr.net` 成功）：
  - **Dela Gothic One**（Drop，标题/副歌粗字）
  - **Shippori Mincho B1 ExtraBold**（Min，主字/明朝）
  - **Klee One SemiBold**（Klee，手写/耳语）
- 字体用 `fontTools.subset` 只保留本曲用到的字符：Min 73 KB、Drop 35 KB、Klee 71 KB（woff2），并把 OFL 许可一起内嵌。

### 5. 写总谱（cue 表）

80 条 cue，从 `[0,'seed','intro']` 到 `[160.81,'stop','end']`：

- 69 条有词，11 条无词/过场；
- 中位时长 1.995 s；主体 1.5–2.6 s；标题 4.45 s；loop 短句 1.2–1.35 s；
- 场景分布：`vanilla` 22、`milk` 13、`navy` 12、`ruby` 8、`soda` 8、`frost` 8、`rain` 6、`midnight` 3；
- 字效分布：`whisper` 11、`brush` 11、`bounce` 9、`ink` 7、`rest` 6、`pen` 6、`sway` 5、`float` 5、`vertical` 5、`loop` 5、`cut` 3、`spark` 2、`credits` 2，其余 intro/title/end 各 1；
- 40 个场景、20 种构图全部用上。

### 6. 写引擎

- `film.html`：1600×900 舞台、五层、封面、控件、音频占位。
- `director.js`：10 套色板、40 个 cut、`makeScene()` 五面 SVG、`moveArt()`。
- `player.js`：`typeset()` 自动字号/换行/强调/竖排/残影、`animateWords()` 逐字动效、`render(t)`、`fit()`、音频同步、控件。
- 关键点：**`render(t)` 是纯函数式的「给定时间 → 画面」**；`loop()` 只负责把 `audio.currentTime` 喂进去，所以暂停、拖动、跳转都不会漂移。

### 7. 打包与验收

`build.py` 把以下内容塞进一个 HTML：

- 音频 base64（约 3.45 MB）
- 三款字体子集 woff2 base64
- 三份 OFL 许可
- 纸纹 PNG（160×160 随机颗粒，种子 216，multiply 0.23）
- `paint.svg`、`cues.js`、`director.js`、`player.js`

构建结果：`Min 73216 / Drop 35004 / Klee 70996`，缺字 0；SVG 组件 21；Cues 80；输出 3,789,762 → 微调后 3,790,909 字节。

验收（离屏 QtWebEngine/Chromium，1280×720，软件光栅，无声输出）：

- 字体 3 款 `loaded`；`audio.duration = 161.666667`；`canPlayType("audio/mpeg") = probably`；
- 实际播放推进 `t≈0.9 s`；暂停后 `seek(49.85)` → 场景 `nova`、`nocn=true`；
- 片尾 `idle=true, finished=true, label="重播 PV"`；
- **80 条 cue 全部检查，0 条越界，0 个 NaN**；
- 18 张关键帧 + 四格预览；
- 内嵌音频与原 MP3 **逐字节一致**；
- 临时文件清理，最终只留成品、预览、用户原 MP3。

---

## 三、为什么成片「对」

1. **歌与画面同源**：所有符号都从歌词长出来（覆盆子→耳坠/封面/印章；星空→orbit/月亮；花瓣→garden；信→note；房间→clock；雨→rain）。不是贴一个通用二次元模板。
2. **时间真的跟着人声**：cue 入点来自人声包络/重音，不是按 2 秒硬切；第二行用 `pickups` 跟换气。
3. **字效有语法**：主歌手写/摇曳，副歌弹跳/闪烁/循环/切断，独白手写/耳语。每种模式对应一种情绪，不是随机。
4. **有限色 + 三字体**：树莓红/墨蓝/奶油白贯穿，Dela 只给重字，Min 给叙事，Klee 给私语；统一感来自限制，不是堆特效。
5. **字永远可读**：构图先留字位，粒子进字区自动压暗；`typeset` 按最长行和实测宽度两次缩放；最后全量边界检测。
6. **音频驱动一切**：没有定时器累计；跳转/暂停/重播都从 `audio.currentTime` 重算。
7. **单文件离线**：音频、字体、许可、画稿、脚本全内嵌；不依赖 CDN、不依赖图片生成服务。

---

## 四、这次真实遇到的坑

| 坑 | 现象 | 处理 |
|---|---|---|
| 网页搜索 401 | `web_search` 报 API Key 无效 | 改用 Bing `edge_search` + `edge_read` |
| 同名曲干扰 | 搜索出现翻调、人声本家、不同时长 | 用歌手 + 日文名 + 时长 + 投稿日交叉确认 |
| ASR 幻觉 | Whisper tiny 输出完全不对的日文 | 弃用为歌词来源，只保留官方歌词 |
| 图片生成失败 | 两次 `fetch failed` | 当时转手绘分层 SVG；**本 Skill 已改为前置提问分流**（见 `SKILL.md`「加载后首动作」），选项2 需先检测/安装 Agnes，成功后用外部生图，不再默认降级 |
| 字体下载超时 | raw.githubusercontent 超时 | 换 `cdn.jsdelivr.net` 镜像；保留 OFL |
| 无 GPU 崩溃 | QtWebEngine 多进程 GPU 报 `拒绝访问` | `--single-process --disable-gpu --disable-gpu-compositing` |
| 无声卡 | `AUDIO_RENDERER_ERROR` | 注入 `AudioContext({sinkId:{type:'none'}})` 虚拟输出端 |
| 管道吞输出 | 重定向到文件时看不到日志 | 直接输出到终端，不套管道 |
| 字幕越界 | 初始 12 条 warnings | 调整字号公式 + 二次缩放 + 重测至 0 |
| 换行提前 | 第二行比人声早 | 加 `pickups` 绝对秒表 |
| 误生成文件 | `debug.log` 由测试进程写出 | 核实创建时间后仅删除本次生成物 |

---

## 五、未完成的部分（必须如实说明）

会话最后一轮用户要求「渲染并导出为 mp4」。AI 做了：

- 1080p / 30fps 规划，共 4,850 帧；
- 试渲染确认 1920×1080、字体正常、控件隐藏；
- 发现高分辨率网点/纸纹逐帧重绘太慢，改为「分层烘焙 + 合成」；
- 合成了 31 张对照帧（1.03 s，4,430,314 字节，3.4 s 耗时），确认 H.264 编解码可用。

但随后会话达到 **100 次调用上限**，全片编码与 MP4 交付**没有完成**。因此：

- 本 Skill 的已验证交付物是 **HTML**；
- MP4 导出属于可选的后期工程，必须单独留足调用预算，并重新做逐帧/音画同步验收；
- 不要在没有实际产出 MP4 的情况下声称「已导出」。

---

## 六、可直接复用的资产

- `assets/starter/`：从成片引擎参数化出的 starter（1600×900、10 色板、20 构图、14 字效、SVG 人物库）。
- `assets/case-raspberry/cues.js`：本次 80 条 cue 原文，仅作结构/时序参考。
- `assets/case-raspberry/config.json`：本曲元数据与 BPM/时长。
- `scripts/init_pv_project.py`、`scripts/build_pv.py`、`scripts/analyze_audio.py`、`scripts/verify_pv.py`。
