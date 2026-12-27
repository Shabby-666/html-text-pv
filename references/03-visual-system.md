# 03 · 视觉系统与动效参数

## 一、画布与图层

- 舞台固定 **1600 × 900**（16:9）。外层 `#frame` 按视口等比缩放，`#film` 用 `transform: scale(w/1600)`。
- 五层，从后到前：
  1. `#art`：SVG 场景（under / main / sparkles / floating / front 五个深度面）
  2. `#lettering`：文字块（`.block`）
  3. `#irisCut`：转场斜切幕
  4. `.paper`：纸纹叠层，`mix-blend-mode: multiply; opacity: .23`，z-index 4
  5. `#open`：封面播放按钮，z-index 5
- 控件 `#controls` 独立于舞台，不参与导出/截图；播放时自动隐藏。

```html
<div id="film" lang="ja">
  <div class="layer" id="art"></div>
  <div class="layer" id="lettering"></div>
  <div id="irisCut"></div>
  <div class="layer paper"></div>
  <button id="open">...</button>
</div>
```

---

## 二、色板（10 套，实际用 8 套）

每套 4 色：`[bg, fc, ac, mute]`。`bg` 背景，`fc` 主字/亮部，`ac` 强调色，`mute` 暗部/辅助。

| 名称 | bg | fc | ac | mute | 气质 |
|---|---|---|---|---|---|
| `vanilla` | `#fff6e3` | `#191b37` | `#ed214e` | `#ff9a99` | 奶油纸、复古海报（主色） |
| `soda` | `#a9e2ec` | `#191b37` | `#db194b` | `#fff6e3` | 汽水蓝、清透 |
| `milk` | `#ffdee0` | `#191b37` | `#cb1044` | `#fff6e3` | 奶粉、柔软 |
| `ruby` | `#ed214e` | `#fff6e3` | `#ffdf88` | `#ff7594` | 树莓红、副歌爆发 |
| `navy` | `#191b37` | `#fff6e3` | `#ff738e` | `#454e85` | 深夜蓝、星空 |
| `midnight` | `#202555` | `#fff6e3` | `#ffdf88` | `#4758a1` | 午夜蓝、月光 |
| `rain` | `#202d50` | `#fff8eb` | `#98dbed` | `#5e86a2` | 雨夜、冷蓝 |
| `frost` | `#c3d2ed` | `#191b37` | `#b8154a` | `#f8f5ef` | 霜蓝、房间/时钟 |
| `plum` | `#481e42` | `#ffecd1` | `#ff8aab` | `#88507b` | 梅紫（备用） |

### 用色规则

- **一套色板就是一个镜头**；相邻 cue 换色板时，背景直接切，不渐变。
- 全局主色只有三个：树莓红 `#ed214e`、墨蓝 `#191b37`、奶油白 `#fff6e3`；其他色板是它们的变奏。
- 红色只给「强调字、莓果、副歌背景」；不要整片都红。
- 深色板（navy/midnight/rain）自动加 185 颗星点；浅色板加 19 颗闪粒；封面 10 颗固定位置。

```js
const palette = {
  vanilla:[cream, ink, red, '#ff9a99'],
  ruby:[red, cream, gold, '#ff7594'],
  // ...
};
```

---

## 三、字体系统（3 款开源日文字体 + 系统中文）

| 代号 | 字体 | 用途 | 字重/特征 |
|---|---|---|---|
| `Drop` | **Dela Gothic One** | 封面巨字、`bounce / spark / cut / loop` | 极粗、块面感、标题字 |
| `Min` | **Shippori Mincho B1 ExtraBold** | 默认主字、`brush / ink / sway / float / vertical / credits` | 明朝体、文学感、细粗对比 |
| `Klee` | **Klee One SemiBold** | `pen / whisper` | 手写感、独白、耳语 |
| 中文 | 系统 `Microsoft YaHei / PingFang SC / Noto Sans CJK SC` | 中文字幕 | 600 字重、28px、字距 .13em |

### 字号公式（`typeset`）

```js
const punch = ['bounce','cut','loop','spark'].includes(mode);
const family = punch ? 'Drop' : (mode==='pen'||mode==='whisper' ? 'Klee' : 'Min');
const longest = Math.max(...lines.map(l => l.replace(/\*/g,'').length));
const height = vertical ? Math.min(583, kind==='clock'?500:565)
                        : (kind==='clock'?388:493);
let size = vertical
  ? Math.min(115, height/(longest*1.12 + .4))
  : Math.min(
      punch ? 174 : mode==='pen' ? 111 : mode==='whisper' ? 112 : 139,
      width / (longest * (mode==='whisper' ? 1.16 : 1.035)),
      height / (lines.length * 1.35)
    );
```

- 居中块：`left:x; top:y; transform: translate(-50%,-50%)`。
- 行容器 `.ln` 为 flex 基线对齐，`min-height:1.21em`；每个字符是独立 `<span>`，才能逐字动画。
- 中文 `.zh`：`28px/1.5`，上下 40px 边距，两侧 31px 短横线；超宽时按 `28*width/offsetWidth` 缩小。
- `loop` 模式额外生成上下两层 `.ghost` 描边残影（`top: ±113%`），并把中文下移 `size*1.58`。

### 倾斜角

```js
angle = { whisper:0, cut:-3, bounce:-6, spark:-4, sway:-3.3, brush:-3.5,
          pen:-3, loop:-4, ink:0, float:0, vertical:0, credits:-5 }[mode] || 0;
```

镜面构图（`kind==='mirror'`）且非竖排时，角度乘 `-0.75`，让字向人物方向倾斜。

---

## 四、逐字动效公式

所有时间都来自 `d = t - cue.start`，`len = 下一条 cue 入点 - 当前入点`。

```js
const clamp = x => Math.min(1, Math.max(0, x));
const out   = x => 1 - (1 - clamp(x))**3;                 // 三次缓出
const pop   = x => { x = clamp(x) - 1; return 1 + 2.2*x**3 + 1.2*x**2; }; // 回弹
```

- 入场：`enter = out(d / .31)`
- 退场：`tail = clamp((len - d) / .087)`（最后 87ms 快速淡出，避免硬切）
- 逐字跨度：`span = min(len*.32, pen ? .61 : whisper ? .54 : .33)`
- 单字进度：`progress = clamp((d - delay) / min(.21, len*.21))`
- 整块过冲：`overshoot = (bounce ? .035 : cut ? .021 : 0) * pulse`

| 模式 | 单字变换（`r = 1 - out(progress)`） |
|---|---|
| `bounce / spark` | `z=.62+.38*pop(p)`，`y=61*r - 6*sin(t*5.5+j)`，`rot=(j%2?12:-12)*r + 2*sin(t*3+j)`；spark 再加 `sin(t*5+j)*4` |
| `vertical` | `y=-27*r`，`x=8*r`，`rot=-8*r` |
| `cut` | 第 0 行 `x=-65*r`，其余 `x=65*r`，`z=1+.24*r` |
| `pen` | `clip-path: inset(0 (1-out(p))*100% 0 0)`，`y=6*r` |
| `loop` | `y=26*r + 7*cos(t*5.65+j*.88)`，`z=.86+.14*pop(p)` |
| `float / sway` | `y=40*r + 7*sin(t*3.7+j*.9)`，`x=-16*r`，`rot=9*r + 2*sin(t*2.4+j*.8)` |
| `whisper` | `y=(j%2?12:-12)*r`，`x=(j-(m-1)*.5)*12*r` |
| 其他（brush/ink/credits） | `y=30*r`；ink `x=0`；brush `x=-29*r, rot=-14*r`；credits `z=.8+.2*pop(p)` |

- 强调字（`.ac`）在非 `pen` 模式下额外 `z *= 1 + .018*pulse`，随拍呼吸。
- `whisper` 整块 `scale = .965 + .035*clamp(d/len)`，字距 `.08em`，字间 `gap:.07em`。
- `sway` 整块 `rotate(angle + sin(d*3.9)*1.4deg)`。
- `loop` 残影：`translateX((i?1:-1)*(34 + 28*sin(t*3) + 50*(1-enter)))`，透明度 `.22*enter*tail`。

### 拍脉冲

```js
const beat  = 60 / bpm;
const pulse = idle ? 0 : Math.pow(1 - fract(t / beat + .003), 4);
```

只用于：强调字呼吸、bounce/cut 过冲、莓果/花/星点缩放。**不要用它驱动 cue 切换**。

---

## 五、场景与人物

### 人物分层（`paint.svg` + `girl()`）

`<defs>` 里预置可复用的 SVG 零件：

- `berry`：13 颗果粒的覆盆子 + 叶冠 + 高光
- `flower`：五瓣花 + 花蕊
- `shine` / `star` / `pet`：四角星、五角星、花瓣
- `body`：侧脸少女的身体、水手领、领结、发丝底层
- `head`：脸、鼻、唇、腮红、下颌
- `eyeArt`：眼白、虹膜渐变、瞳孔、高光
- `shut`：闭眼眼睑
- `mane`：后发/飘发
- `ribbon`：红色长缎带
- `jewel`：莓果耳坠

`girl()` 按可动部件拆组：

```js
group('girl',
  use('body') + group('scarf', use('ribbon')) + use('head') +
  group('pupil', use('eyeArt')) + group('closed', use('shut')) +
  group('hairMove', use('mane')) + group('drop', 泪滴) +
  group('earring', use('jewel'))
)
```

每帧只改这些组的 `transform` / `opacity`：

- 呼吸：`zoom(397,410, 1 + .015*sin(d*.8) + ...)`
- 发丝：`rotate(278,204, flow*.49)`；缎带：`rotate(239,778, 2.8*sin(2.12t)+2.2*flow)`；耳坠：`rotate(465,466, 6*sin(2.65t)+4*drift)`
- 眨眼：用两个不同周期的 `sin` 相位差取最小值，`blink = clamp((wink-.026)*14)`；闭眼时把 `pupil` 压扁到 `scaleY(.001)`，`closed` 显示
- 泪滴：`drop` 组在特定镜头（rain / detail / blue 末段）按 2.55s 循环下落

### 场景五面

`makeScene(id)` 生成一个 `<svg viewBox="0 0 1600 900">`，内含：

1. `under`：底色块、大圆、环、椭圆轨道、星点、雨线
2. `main`：人物、莓果、花丛、钟面、信纸、光环、双圆
3. `sparkles`：19 / 42 / 185 颗四角闪粒（按色板明暗）
4. `floating`：花瓣 / 光点 / 雨滴，按速度循环下落
5. `front`：压在前景的装饰线、花、星

关键构图代码见 `assets/starter/director.js` 的 `makeScene()`；不要重写成 Canvas，SVG 的 `<use>` + 分组 transform 已经足够快，且能保留矢量清晰度。

### 留白保护

```js
const dim = Math.abs(x - geometry[2]) < geometry[4]*.57 && Math.abs(y - 450) < 302;
```

粒子进入字块区域时透明度压到 `rain ? .28 : .085`；人物位置避开字块中心。这是「文字永远可读」的核心，不是后期加蒙版。

---

## 六、转场

- 场景切换默认**硬切**（背景色直接换），靠构图/色板差异制造节奏。
- 只在选定镜头加斜切幕（`irisCut`）：

```js
const wipe = !idle && !reduced && sd < .225 && [
  'cover','credit','credit2','rush','rush2','final','nova','flowers',
  'letter','clock','road2','rain','vow2','fin'
].includes(shot);
```

- 斜切：`translateX(out(sd/.226)*102%) skewX(-11deg) scaleX(1.12)`，颜色取反色（红底用奶油，其他用红）。
- 不要每个镜头都转场；**副歌入口、信纸出现、雨夜、尾声**各用一次即可。

---

## 七、封面与控件

- 封面 `#poster`：左半 805px 是字标区，右半是人物/圆盘。`#logo` 用 `Drop` 218px，`rotate(-8deg) skewX(-5deg)`，`letter-spacing:-.11em`，每个假名单独定位并带 15px 奶油描边 + 双层墨蓝投影。
- 播放入口：`left:414px; top:757px` 的胶囊按钮，墨蓝底、奶油字、红色硬阴影 `0 6px 0 #ec224c`。
- 控件：`Space/K` 播放暂停，`←/→` ±5s，`F` 全屏，`C` 中文开关，`M` 静音，`Home` 回开头；触屏单击显隐控件，双击全屏。
- 无障碍：`prefers-reduced-motion` 时所有动画停在稳定帧；按钮有 `aria-label` / `aria-pressed`；`#live` 提供当前歌词。

---

## 八、性能与降级

- 文字用 DOM + CSS transform，不用逐字 Canvas；SVG 场景只在换场时重建，逐帧只改 transform/opacity。
- 封面待机用 25fps，播放用 60fps；标签页隐藏时停止 `requestAnimationFrame`。
- 无 GPU/无音频设备的环境下，离屏测试用软件光栅 + 无声输出端（见 `06-verification-and-delivery.md`）。
- 人物素材来源由 `SKILL.md`「加载后首动作」的两选项决定，不可自行切换：
  - **分支 A（选项1，模型擅长 SVG 绘画）**：直接手绘分层 SVG 人物与道具，不调用外部生图服务。本次《覆盆子》最终成片即完全由 SVG 构成。
  - **分支 B（选项2，模型不擅长 SVG 绘画）**：先检测/安装 Agnes 生图能力，再用外部图片生成服务生成人物素材，并以 base64 data URI 内嵌；生成失败最多重试 1 次，仍失败须征询用户是否切到分支 A，不得静默降级。
