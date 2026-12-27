# Starter · HTML 文字 PV 工程

这是从《覆盆子》成片引擎参数化出来的最小工程。它保留：

- 1600×900 舞台、五层合成、纸纹叠层
- 10 套 4 色色板、20 种构图、14 种字效
- 原创 SVG 人物零件库（`paint.svg`）
- 音频驱动 `render(t)`、逐字排版、封面、控件、快捷键、片尾重播
- 单文件打包（音频 + 字体子集 + OFL + SVG + 脚本）

## 文件

| 文件 | 作用 |
|---|---|
| `config.json` | 曲名/歌手/BPM/时长/音频/输出名 |
| `film.html` | 页面骨架 + CSS + 占位符 |
| `paint.svg` | 人物与道具 `<defs>` |
| `director.js` | 色板、cuts、`makeScene()`、`moveArt()` |
| `player.js` | `typeset()`、`animateWords()`、`render()`、控件 |
| `cues.sample.js` | 22 条示例 cue（复制为 `cues.js` 后修改） |

## 快速开始

在 Skill 根目录执行：

```bash
python scripts/init_pv_project.py ./my-pv --audio /path/song.mp3 \
  --title-ja "ほしのうた" --title-zh "星之歌" --title-en "Hoshi no Uta" \
  --music "Demo Music" --vocal "Demo Vocal" --bpm 108
```

然后编辑 `./my-pv/cues.js`，再构建：

```bash
python scripts/build_pv.py ./my-pv
```

构建依赖：`pip install fonttools brotli pillow numpy`。首次构建会从 Google Fonts 镜像下载三款开源字体到 `fonts/`，之后可离线复用。

## 改成你自己的歌

1. `config.json`：改 `titleJa/titleZh/titleEn/music/vocal/bpm/duration/audio/output`。
2. `cues.js`：按 `references/02-cue-sheet-and-rhythm.md` 重写；不要照搬示例秒数。
3. `player.js` 的 `pickups`：只有第二行明显晚进时才加 `{ cue入点: 第二行起唱秒 }`。
4. `film.html` 的 `.kana:nth-child(...)`：封面字标默认按 **5 个假名**排版；标题不是 5 字时，调 `#logo` 的 `font-size` 与各 `.kana` 的 `top/left/rotate`。
5. `director.js` 的 `cuts`：按新歌的构图需要改 `色板/构图/字心x/字心y/排字宽`；场景 id 可增删。

## 注意

- 示例歌词与 `Demo Music / Demo Vocal` 都是占位内容，不涉及任何真实歌曲。
- 中文意译使用系统字体（微软雅黑/苹方/Noto Sans CJK），不嵌入字体；日文主字使用三款嵌入字体。
- 字体子集只覆盖 `config` 与 `cues.js` 中实际出现的日文字符；改词后重新运行 `build_pv.py` 会自动重做子集。
- 本 starter 的 `paint.svg` 是《覆盆子》成片的原创矢量零件，可用于新歌；如换人物设定，替换 `body/head/mane` 等组即可。
