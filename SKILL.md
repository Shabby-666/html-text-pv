---
name: html-text-pv
description: 把一首歌制作成可离线播放的单文件 HTML 文字 PV（二次元 ACG / 动态歌词 / kinetic typography）。当用户提供音频并希望“给这首歌做文字PV”“歌词动画”“HTML 文字 PV”“日系海报式歌词短片”时使用；加载后立即询问模型 SVG 绘画能力并按选项分流（手绘 SVG 或 Agnes 生图），覆盖歌曲考据、音频对齐、cue 总谱、逐字动效、单文件打包与离屏验收。This skill should be used when turning a song into a single-file offline HTML kinetic-typography music video.
license: CC-BY-SA-4.0
compatibility: "WorkBuddy / Agent Skills; Python 3.10+ (build: fonttools, brotli, pillow, numpy; verify: PySide6)"
metadata:
  version: "1.0.0"
  author: "Shabby-666"
  homepage: "https://github.com/Shabby-666/html-text-pv"
  tags: "html, kinetic-typography, anime, music-pv, svg, agnes"
agent_created: true
---

# HTML 文字 PV 制作

## 加载后首动作（自动触发，不可跳过）

本 Skill 一旦加载，执行 AI 必须**在读取任何其他章节、发起任何其他工具调用、或执行任何创作步骤之前**，立即向用户发起一次提问。无需用户说「开始」或额外输入即可弹出。

在 WorkBuddy 中，直接调用 `AskUserQuestion` 工具，参数必须精确如下：

```json
{
  "questions": [
    {
      "question": "你用的模型是否擅长SVG绘画？",
      "header": "SVG能力",
      "options": [
        {
          "label": "很擅长（如GPT 6.3 Astra等高档模型）",
          "description": "直接通过手绘分层SVG制作PV人物角色与场景，不调用外部生图服务"
        },
        {
          "label": "不擅长（如DeepSeek V4.1 Flash等中档与低档模型）",
          "description": "先检测Agnes生图工具/Skill，缺失则指导安装，安装成功后生成素材再制作PV"
        }
      ]
    }
  ]
}
```

- 若当前环境没有 `AskUserQuestion` 或等价结构化提问工具，则在**第一条回复中只输出**问题原文与两个选项，等待用户回复后再继续。
- 禁止：跳过提问、自行假设答案、先做考据/音频分析/建工程再补问、把两个分支混用。
- 收到用户选择后，进入对应分支，并在本次任务中始终只执行该分支；后续「核心流程」第 1–7 步均适用，但素材来源由分支决定。

### 分支 A · 选项1「很擅长（如GPT 6.3 Astra等高档模型）」

1. **直接手绘 SVG 人物角色**：不调用 Agnes 或任何外部生图工具。
2. 从 `assets/starter/paint.svg` 的 `<defs>` 零件库开始（`berry / flower / shine / star / pet / body / head / eyeArt / shut / mane / ribbon / jewel`），按歌曲设定重绘或新增角色与道具。
3. 人物必须拆成 `body / scarf / head / pupil / closed / hairMove / drop / earring` 八个可动组；用 `director.js` 的 `makeScene()` 与 `moveArt()` 驱动眨眼、发丝、缎带、耳坠、泪滴等逐帧动作。
4. 场景与装饰同样由 SVG 生成（色板圆、星轨、花圃、钟面、信纸、雨幕等），确保可嵌入单文件离线 HTML。
5. 随后进入「核心流程」第 1–7 步。

### 分支 B · 选项2「不擅长（如DeepSeek V4.1 Flash等中档与低档模型）」

1. **检测 Agnes 生图能力**：依次确认当前环境是否存在以下任一可用项：
   - 工具：`agnes_generate_image` 或其他 `agnes_*` 图像生成工具；
   - Skill：`agnes-ai-generation`；
   - 已安装的 Agnes 生图插件/连接器（可用 `list_installed_plugins` 或技能列表核对）。
2. **若不存在，立即提醒并指导安装**：
   - 明确告知用户「当前环境未检测到 Agnes 生图工具/Skill，无法执行选项2」。
   - 给出可执行安装路径：在 WorkBuddy 中搜索并安装 `agnes-ai-generation` Skill（或调用 `search_and_install_skills` 搜索 `Agnes` / `agnes-ai-generation`），或安装对应 Agnes 生图插件；若该服务需要 API Key 或授权，引导用户完成配置。
   - 停下等待用户完成安装并确认（例如回复「已安装」）；**不得擅自用其他生图工具替代，也不得静默改用分支 A**。
3. **安装成功后再次检测**，确认 Agnes 工具/Skill 可用，然后调用外部图片生成服务生成素材：
   - 使用 `references/04-prompt-templates.md` 第五节「分支 B · 图片生成提示词模板」：16:9、无字、左侧 48% 留白、右侧原创人物、指定色板与母题细节。
   - 生成 1 张主视觉；需要多镜头时，以它为基础做有限次一致变体，保持人物、色板、线条风格统一。
   - 将生成图保存到项目目录，并作为 **base64 data URI 内嵌**到 `film.html` / `paint.svg` 中，保证最终 HTML 仍为离线单文件。
   - 若生成失败：最多重试 1 次；仍失败则明确告知用户，并询问是否切换到分支 A（手绘 SVG），不得静默降级。
4. **随后进入「核心流程」第 1–7 步**开始制作 PV；素材来源固定为分支 B 生成的图片，验收时须额外确认生成图已内嵌且断网可见。

## 概述

把一首歌做成 **16:9、1600×900、单文件离线、音频驱动**的文字 PV：日文原词为主字，中文意译为可开关字幕；原创分层 SVG 人物与场景；每句歌词有独立的字效与构图；最终交付一个双击即可播放的 HTML。

本 Skill 来自《覆盆子》（ラズベリー / カササギ feat. 重音テト）的实际制作会话，参数、节奏与验收标准均对应那次成片（80 条 cue、3.8 MB、0 条文字越界）。

## 何时使用

- 用户给出歌曲音频（MP3/WAV 等），要求做“文字 PV / 歌词动画 / 动态歌词 / 日系海报文字短片 / kinetic typography”。
- 需要**离线单文件 HTML**、可暂停/拖动/全屏/切换翻译的成片。
- 需要把已有歌曲快速做成 2–4 分钟、几十个镜头、风格统一的二次元文字影像。

不适用：只要静态歌词排版；只要剪映/After Effects 工程；只要 MP4 而不接受 HTML 作为主交付（可做，但见“MP4 说明”）。

## 十条硬约束

1. **先考据，后设计**：核对日文曲名、P主、演唱、官方歌词、主题母题；同名曲用「歌手 + 日文名 + 时长」交叉确认。歌词以可靠来源为准。
2. **音频是唯一时钟**：所有画面由 `render(t)` 从 `audio.currentTime` 计算；禁止用 `setTimeout/setInterval` 累计时间。暂停、拖动、跳转必须立即正确。
3. **ASR 只做参考，不做歌词**：Whisper 等识别结果可能是幻觉；歌词从官方/百科取，入点用人声包络、鼓点与试听校准。
4. **一句一屏，一句一字效**：每条 cue 只放一句（最多两行）；字效按情绪选，不随机。
5. **有限色 + 三字体**：1 套 4 色色板 + 3 款开源字体角色（标题粗字 / 明朝主字 / 手写独白）；中文用系统字体。
6. **字永远可读**：构图先留字位；粒子进字区自动压暗；字号按最长行与实测宽度两次缩放；全量边界检测。
7. **单文件离线**：音频、字体子集及 OFL 许可、SVG、脚本、纸纹全部内嵌；无 CDN、无外部图片、无运行时依赖。
8. **素材分支先行**：加载后必须先按「加载后首动作」弹出 SVG 能力选择题；选项1 直接手绘 SVG，选项2 先检测/安装 Agnes 生图能力并生成素材。不得跳过提问、自行假设或混用分支；生成图也必须内嵌为离线单文件。
9. **必须离屏验收**：至少验证播放推进、暂停、`seek`、中文开关、片尾重播、字体加载、音频字节一致、全部 cue 无越界。
10. **如实交付**：HTML 是已验证交付；MP4 导出是未验证的附加工程，没做完就不要说做完。

## 核心流程

### 第 1 步 · 接需求与建工作区

确认：音频路径、输出目录、曲名/歌手（可先留空待考据）、风格倾向、是否有参考歌词。

```bash
python scripts/init_pv_project.py ./my-pv --audio /path/song.mp3 \
  --title-ja "ラズベリー" --title-zh "覆盆子" --title-en "Raspberry" \
  --music "カササギ" --vocal "重音テト"
```

生成项目目录：`config.json`、`film.html`、`paint.svg`、`director.js`、`player.js`、`cues.js`、`fonts/`。

### 第 2 步 · 歌曲考据

按 `references/01-research-and-audio.md` 产出事实表：

- 日文曲名 / 中文名 / 罗马音；作词作曲；演唱；投稿日期与平台；来源 URL。
- 可靠日文原词；3–5 个可视觉化母题；一句话情绪曲线。
- 用一句话写死美术方向，例如：「树莓红 + 奶油纸白 + 深夜蓝，把藏在星空里的暗恋做成日系海报式文字影像」。

### 第 3 步 · 音频分析与时间轴

```bash
ffprobe -v error -show_entries format:stream=codec_name,codec_type,sample_rate,channels,duration -of json song.mp3
python scripts/analyze_audio.py song.mp3 --out analysis.json
```

- 读总时长；估算 BPM 与拍网格（本次 108 BPM，一拍 5/9 s）。
- 有 demucs 就分离人声/鼓点，做 20 ms RMS 包络找起音与换气；没有就用中置声道能量近似。
- 标出：首句、主歌、两次副歌、桥段、尾句、收束点。
- 把结果写入 `analysis.json`，不要只留在脑子里。

### 第 4 步 · 写 cue 总谱

格式：`[入点秒, 场景id, 字效模式, '日文/分行，*强调*', '中文意译']`。

- 先写「时间 + 场景 + 模式」检查节奏，再填歌词与意译。
- 14 种字效：`whisper / brush / ink / sway / float / vertical / pen / cut / bounce / spark / loop / credits / intro / title / end`（后三者是过场/封面/片尾）。
- 时长：主体 1.5–2.6 s；中位约 2.0 s；标题 4–4.5 s；`loop` 短句 1.2–1.35 s；`rest` 1.7–2.4 s。
- 每 2–3 句换构图或色板；副歌用 `bounce → spark → bounce → loop → cut` 五连；独白用 `pen / ink / whisper`。
- 第二行晚进时，在 `player.js` 的 `pickups` 里加 `cue入点: 第二行起唱秒`。
- 细节见 `references/02-cue-sheet-and-rhythm.md`。

### 第 5 步 · 视觉系统与素材

- **按「加载后首动作」所选分支执行**：
  - 分支 A（选项1）：从 `assets/starter/paint.svg` 的 SVG 零件库开始：`berry / flower / shine / star / pet / body / head / eyeArt / shut / mane / ribbon / jewel`；人物拆成 `body / scarf / head / pupil / closed / hairMove / drop / earring` 八组，逐帧只改 `transform/opacity`。
  - 分支 B（选项2）：使用已通过 Agnes 生成的图片素材，转 base64 data URI 内嵌；SVG 仅用于场景装饰与粒子层，不手绘人物。
- 用 `director.js` 的 `palette`（10 套）与 `cuts`（20 种构图）搭场景；`makeScene()` 生成五面 SVG：`under / main / sparkles / floating / front`。
- 详细色板、字号公式、动效公式见 `references/03-visual-system.md`。

### 第 6 步 · 实现与打包

- 引擎结构：`cues.js`（总谱）→ `director.js`（场景与人物）→ `player.js`（排版、逐字动效、音频同步、控件）。
- 关键函数：`render(t)`、`typeset(c)`、`animateWords(t,d,len,pulse)`、`makeScene(id)`、`moveArt(t,d,pulse)`、`fit()`、`loop()`。
- 逐字进度用 `d = t - cue.start`；退场用 `clamp((len-d)/.087)`；拍脉冲 `pow(1-fract(t/beat+.003),4)`。
- 打包：

```bash
python scripts/build_pv.py ./my-pv
```

构建脚本会：下载/缓存三款开源字体 → 按实际字符子集化 → 内嵌音频、字体、OFL、SVG、纸纹 → 输出 `config.output` 指定的单文件 HTML，并打印缺字表。

### 第 7 步 · 验收与交付

```bash
python scripts/verify_pv.py "./my-pv/{output}.html" --cues 80
```

按 `references/06-verification-and-delivery.md` 检查：

- 字体 3 款 `loaded`；`audio.duration` 与源文件一致；内嵌音频字节一致。
- 点击播放后 `audio.currentTime` 真的推进；暂停/跳转/片尾重播正确。
- 遍历全部 cue，安全边 9 px，`warnings=[]`、无 `NaN`。
- 抽 18 张关键帧拼 contact sheet；导出四格预览（封面 / 副歌 / 竖排或独白 / 片尾人物）。
- 交付说明写清：已验证项、未验证项、快捷键、文件大小、时长。

## 最小提示词模板

完整版见 `references/04-prompt-templates.md`。时间紧时直接对执行 AI 说：

```text
加载本 Skill 后先按「加载后首动作」向用户弹出「你用的模型是否擅长SVG绘画？」两选项提问，再严格按所选分支执行（选项1 直接手绘分层 SVG 人物；选项2 先检测/安装 Agnes 生图能力并用外部生图生成人物素材）。随后用 HTML 为《{曲名}》做一支可离线播放的单文件文字 PV：先联网核对官方日文歌词与歌曲资料；所有 cue 以音频人声为准，用 audio.currentTime 驱动，禁止定时器累计。画布 1600×900，二次元 ACG / 日系海报 / 有限色；从歌曲母题定 1 套 4 色色板和 3 款开源日文字体；写 60–90 条 cue，每句一种字效；音频、字体子集及 OFL、SVG 或生成图、脚本全部内嵌。最后用离屏 Chromium 验证播放、暂停、跳转、中文开关、片尾重播、字体加载、音频字节一致、全部 cue 无越界，并交付 HTML + 四格预览。
```

## 风格与节奏速查

- **色板**：`vanilla` 奶油纸（默认）、`ruby` 树莓红（副歌爆发）、`navy/midnight` 深夜蓝（星空）、`milk` 奶粉（柔软）、`soda` 汽水蓝（清透）、`frost` 霜蓝（房间/时钟）、`rain` 雨夜。
- **字体**：`Drop` = Dela Gothic One（标题/副歌粗字）；`Min` = Shippori Mincho B1 ExtraBold（主字/明朝）；`Klee` = Klee One SemiBold（手写/耳语）。
- **字效情绪**：耳语 `whisper`；叙事 `brush`；陈述 `ink`；摇曳 `sway`；飘落 `float`；室内竖排 `vertical`；写信 `pen`；斩断 `cut`；副歌 `bounce/spark/loop`。
- **副歌五连**：`bounce → spark → bounce → loop → cut`，每句换场景/色板。
- **独白配方**：`rest → pen → ink → whisper → rest`，速度降到 1.7–3.0 s。
- **封面**：左侧 805 px 字标区 + 右侧人物圆盘；`Drop` 218 px，旋转 -8°、斜切 -5°，每个假名独立描边与投影。
- **默认参数**：画布 1600×900；安全边 9 px；主字最大 139 px（punch 174 / pen 111 / whisper 112 / 竖排 115）；中文 28 px；标题 218 px；转场 0.225 s；纸纹 multiply 0.23。

## 常见坑（先看再动手）

- 网页搜索失败 → 换 Bing/Edge 搜索或直接读百科页；不要凭记忆编歌词。
- 未先提问就开工 → 违反「加载后首动作」；必须回到开头立即弹出两选项。
- 分支 B 未检测到 Agnes → 停下指导安装，不擅自换工具或改分支；生图失败最多重试 1 次，仍失败须征询用户是否改走分支 A。
- 字体下载超时 → 换 `cdn.jsdelivr.net` 镜像；OFL 许可必须一起保存。
- 无声卡/无 GPU → 离屏测试用 `--single-process --disable-gpu --disable-gpu-compositing` + `AudioContext({sinkId:{type:'none'}})` 虚拟输出端。
- 文字越界 → 先调 `cuts` 的 `x/width` 与字号公式，再加实测宽度二次缩放；最后全量检测。
- 第二行提前 → 加 `pickups`，只给确实晚进的句子。
- 会话轮次/调用有上限 → 先交付 HTML 并验收；MP4 另开任务、另留预算。

## 资源导航

| 文件 | 用途 |
|---|---|
| `references/01-research-and-audio.md` | 考据方法、事实表、demucs/BPM/人声包络、ASR 陷阱 |
| `references/02-cue-sheet-and-rhythm.md` | cue 格式、14 种字效、20 种构图、时长与段落配方 |
| `references/03-visual-system.md` | 10 套色板、字体与字号公式、逐字动效公式、场景/人物/转场 |
| `references/04-prompt-templates.md` | 总任务、考据、切分意译、美术方向、图片生成、代码、自检模板 |
| `references/05-raspberry-case-study.md` | 《覆盆子》完整复盘：实际路径、数字、坑、未完成的 MP4 |
| `references/06-verification-and-delivery.md` | 离屏验收、断言表、排障、交付清单 |
| `assets/starter/` | 可复用 starter：`config.json / film.html / paint.svg / director.js / player.js / cues.sample.js` |
| `assets/case-raspberry/` | 本次成片的 `config.json` 与 80 条 `cues.js`（仅作结构/时序参考） |
| `scripts/init_pv_project.py` | 复制 starter 到新项目并写入配置/音频 |
| `scripts/analyze_audio.py` | 时长、BPM、起音、能量分段 |
| `scripts/build_pv.py` | 字体下载/子集化、单文件打包、缺字检查 |
| `scripts/verify_pv.py` | 离屏 Chromium 验收与全量 cue 边界检测 |

## 完成标准

- [ ] 加载后第一时间已弹出「你用的模型是否擅长SVG绘画？」两选项，且只执行所选分支。
- [ ] 单文件 HTML 可断网双击播放；音频、字体、许可、SVG 或分支 B 生成图全内嵌。
- [ ] 60–90 条 cue（按歌曲长度调整），覆盖主歌/副歌/桥段/尾声，有过场 `rest`。
- [ ] 至少 20 个场景、8 套色板、12 种以上字效实际使用；无连续两屏构图与字效完全相同。
- [ ] 全部 cue 通过 9 px 安全边检测；无 `NaN`；字体加载正常；音频字节一致。
- [ ] 播放、暂停、跳转、中文开关、静音、全屏、片尾重播均验证。
- [ ] 交付 HTML + 四格预览 + 说明（含未验证项）。
