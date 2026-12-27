# html-text-pv

[![License: CC BY-SA 4.0](https://img.shields.io/badge/License-CC%20BY--SA%204.0-lightgrey.svg)](LICENSE)
[![Agent Skills](https://img.shields.io/badge/Format-Agent%20Skills-blue.svg)](SKILL.md)

把一首歌制作成**可离线播放的单文件 HTML 文字 PV**（二次元 ACG / 动态歌词 / kinetic typography）的 Agent Skill。适用于 WorkBuddy 及遵循 Agent Skills 规范的 AI 助手。

## 加载后首动作

Skill 加载后会**立即**向用户弹出一次模型能力选择题，再严格按所选分支执行：

1. **很擅长（如 GPT 6.3 Astra 等高档模型）** → 直接手绘分层 SVG 人物与场景。
2. **不擅长（如 DeepSeek V4.1 Flash 等中档与低档模型）** → 先检测/安装 Agnes 生图能力，成功后用外部图片生成服务产出素材并内嵌进单文件 HTML，随后制作 PV。

## 安装

将本仓库复制为技能目录即可（目录名须与 `SKILL.md` 的 `name` 一致）：

```bash
git clone https://github.com/Shabby-666/html-text-pv.git
# 复制 html-text-pv/ 到 WorkBuddy 用户技能目录 ~/.workbuddy-ai/skills/ 或项目 .workbuddy/skills/
```

构建与验收依赖（按需安装）：

```bash
pip install fonttools brotli pillow numpy        # scripts/build_pv.py
pip install numpy scipy soundfile                # scripts/analyze_audio.py
pip install PySide6 pillow                       # scripts/verify_pv.py（离屏 Chromium 验收）
```

## 快速开始

```bash
python scripts/init_pv_project.py ./my-pv --audio /path/song.mp3 \
  --title-ja "ほしのうた" --title-zh "星之歌" --title-en "Hoshi no Uta" \
  --music "Demo Music" --vocal "Demo Vocal" --bpm 108
# 编辑 ./my-pv/cues.js
python scripts/build_pv.py ./my-pv
python scripts/verify_pv.py "./my-pv/星之歌 · 文字PV.html" --cues 22
```

## 目录结构（标准 Agent Skills 布局）

```text
.
├── SKILL.md                 # 必需：YAML frontmatter + 指令正文
├── LICENSE                  # CC BY-SA 4.0 完整法律文本
├── NOTICE                   # 归属与第三方说明
├── CITATION.cff             # 引用元数据
├── references/              # 按需加载的规范与参考文档
│   ├── 01-research-and-audio.md
│   ├── 02-cue-sheet-and-rhythm.md
│   ├── 03-visual-system.md
│   ├── 04-prompt-templates.md
│   ├── 05-raspberry-case-study.md
│   └── 06-verification-and-delivery.md
├── assets/
│   ├── starter/             # 参数化 starter（film.html / paint.svg / director.js / player.js / cues.sample.js / config.json）
│   └── case-raspberry/      # 《覆盆子》80 条 cue 的公开结构骨架（无歌词）
└── scripts/
    ├── init_pv_project.py   # 脚手架
    ├── analyze_audio.py     # 时长 / BPM / 起音 / 能量分段
    ├── build_pv.py          # 字体子集化 + 音频/许可/SVG 内嵌，输出单文件 HTML
    └── verify_pv.py         # 离屏 Chromium 播放与全量 cue 边界验收
```

`SKILL.md` frontmatter 包含：`name`、`description`、`license`、`compatibility`、`metadata`、`agent_created`，符合 Agent Skills 规范与 WorkBuddy Skill 格式要求。

## 许可与归属

- 本 Skill 的文档、脚本与 starter 资产采用 **[Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](LICENSE)**。
- 基于用户与 **GPT-6.3-Astra** 制作《覆盆子》（ラズベリー / カササギ feat. 重音テト）文字 PV 的完整会话复盘整理；署名与第三方声明见 `NOTICE`。
- **第三方歌词不在本许可范围内**：`assets/case-raspberry/cues.js` 与 `references/02` 的公开版仅保留时间、场景、字效、分行与强调位置骨架，原文歌词以占位符替代。使用时请填入已获授权的歌词。
- 示例工程依赖的三款日文字体（Dela Gothic One、Shippori Mincho B1、Klee One）由构建脚本在运行时下载，各自遵循 SIL Open Font License 1.1，许可文本随成品 HTML 内嵌。
