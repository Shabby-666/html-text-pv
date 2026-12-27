# 06 · 验收、排障与交付

## 一、验收原则

**不要用「代码看起来对」代替「页面真的能播」。** 至少跑一次离屏浏览器集成测试，并把关键结果贴出来。

验收分五层：

1. **静态**：`node --check` 检查 JS 语法；`build_pv.py` 检查占位符全部替换、字体缺字为 0。
2. **资源**：三款字体 `document.fonts` 状态为 `loaded`；`audio.duration` 与源文件一致；内嵌音频字节一致；无外部 URL 请求。
3. **时间**：播放推进、暂停、`seek()` 跳转、片尾重播。
4. **布局**：遍历全部 cue，在每条 cue 的 56%–84% 处检查字符/中文/封面字标是否越界、是否出现 `NaN`。
5. **观感**：抽 18 张关键帧拼 contact sheet，人工看构图、字体、遮挡、重复。

---

## 二、离屏 Chromium 测试（本次实际用法）

环境：`PySide6`（QtWebEngine）+ `Pillow`。无桌面窗口、无扬声器。

```python
import os
os.environ['QT_QPA_PLATFORM'] = 'offscreen'
os.environ['QTWEBENGINE_CHROMIUM_FLAGS'] = (
    '--single-process --disable-gpu --disable-gpu-compositing '
    '--disable-audio-output --mute-audio '
    '--disable-features=AudioServiceOutOfProcess '
    '--autoplay-policy=no-user-gesture-required '
    '--disable-logging --disable-background-networking'
)
```

### 1. 虚拟音频输出端（关键）

无声卡环境直接播放会报 `AUDIO_RENDERER_ERROR`。在 `DocumentCreation` 注入：

```js
const ctx = new AudioContext({ sinkId: { type: 'none' } });
document.addEventListener('readystatechange', () => {
  if (document.readyState === 'interactive') ctx.resume();
});
const audioProp = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
Object.defineProperty(HTMLMediaElement.prototype, 'src', {
  ...audioProp,
  set(v) {
    window.virtualSink = ctx.createMediaElementSource(this);
    virtualSink.connect(ctx.destination);
    audioProp.set.call(this, v);
    ctx.resume();
  }
});
```

这样 `audio.currentTime` 会真实推进，但不出声。

### 2. 必测断言

| 断言 | 期望 |
|---|---|
| `document.readyState` | `complete` |
| `document.fonts` | `Min/Drop/Klee` 均 `loaded` |
| `audio.duration` | 与 `ffprobe` 一致（本次 161.666667） |
| `audio.canPlayType("audio/mpeg")` | `probably` |
| 点击 `#open` 后 0.9 s | `playing=true`，`t>0`，`shot='seed'`，无 NaN |
| `audio.pause(); seek(49.85)` | `shot='nova'`，`audio.paused=true` |
| 按 `C` | `film.classList.contains('nocn')` 切换，`aria-pressed` 同步 |
| `seek(161.43); play()` 后 0.78 s | `idle=true, finished=true, label='重播 PV'` |
| 遍历 `cues` | `warnings=[]`, `checked=80` |
| 内嵌音频 | base64 解码后与源 MP3 `sha256` 一致 |

### 3. 全量布局检测

```js
for (let i = 0; i < cues.length; i++) {
  const t = cues[i][0] + .56 * ((cues[i+1]?.[0] || DURATION) - cues[i][0]);
  render(t);
  const bounds = frame.getBoundingClientRect();
  const els = [...document.querySelectorAll('.block .words>.ln>span,.zh,.kana,.playPill,#byline span')];
  for (const el of els) {
    const b = el.getBoundingClientRect();
    if (!b.width) continue;
    if (b.top < bounds.top + 9 || b.bottom > bounds.bottom - 10 ||
        b.left < bounds.left + 9 || b.right > bounds.right - 10)
      out.push([i, shot, el.innerText, b.x, b.y, b.right, b.bottom]);
  }
  if (art.innerHTML.includes('NaN') || words.innerHTML.includes('NaN')) out.push([i, 'NaN']);
}
```

- 安全边：上下左右各 9–10 px。
- 抽帧时间：`cue[0] + .56*(next - cue[0])`（句中最稳）；复测可用 `.84`。
- 截帧前先 `v.grab()` 预热一次，再等 105–180 ms 抓正式帧，避免 Qt 合成未完成导致旧帧。
- 关键帧建议 18 张：封面 + 每个段落 2–3 张 + 片尾。

### 4. 本次实际验收输出

```text
{"state":"complete","fonts":[["Min","loaded"],["Drop","loaded"],["Klee","loaded"]],
 "audio":161.666667,"mp3":"probably","width":1600,"scene":"cover"}
{"t":0.911383,"loaded":4,"playing":true,"scene":"seed","anyNaN":false}
[49.85,23,"nova",true,true,"00:49 / 02:41"]
{"idle":true,"finished":true,"label":"重播 PV","playing":false}
rendered 18 frames, colors at cover 33401
{"warnings":[],"totalIssues":0,"checked":80}
Audio byte comparison and standalone check OK
```

---

## 三、常见问题与修复

| 症状 | 原因 | 修复 |
|---|---|---|
| 页面停在封面，点播放没反应 | 自动播放策略 / 音频错误 | 点击触发 `audio.play()`；监听 `error` 给出提示；测试用 `PlaybackRequiresUserGesture=False` + 虚拟输出端 |
| 画面不动 | `active=false` 或 `requestAnimationFrame` 停了 | 检查 `startLoop()`；播放/暂停事件里重启循环；`visibilitychange` 时重绘 |
| 跳转后画面慢半拍 | 用定时器/动画累计时间 | 所有视觉只读 `audio.currentTime`；`seeked` 立即 `render()` |
| 字体没生效 | 字体未加载完就 `showCover` / 子集缺字 | `await Promise.allSettled(document.fonts.load(...))`；构建时打印缺字表 |
| 中文溢出 | 中文没有按宽度缩放 | `if (sub.offsetWidth > width) sub.style.fontSize = 28*width/sub.offsetWidth + 'px'` |
| 文字被人物/粒子挡住 | 构图未留字位 | `cuts` 的 `x/width` 先定字位；粒子进入字区压暗；人物 `place` 让开 |
| 第二行提前出现 | 逐字均速，未跟换气 | 加 `pickups` 绝对秒表；只给确实晚进的句子 |
| Qt 测试崩溃 | 多进程 GPU / 沙箱 | `--single-process --disable-gpu --disable-gpu-compositing`；必要时 `danger-full-access` 仅用于测试 |
| 测试进程写出 `debug.log` | Chromium 日志 | 核实是本次创建后再删；不要批量清目录 |
| 构建后仍有 `__XXX__` | 占位符漏替换 | `assert not re.findall(r'__[A-Z]+__', html)` |
| 文件 4 MB 左右 | 音频 3.45 MB + 字体 0.18 MB + 代码/画稿 0.15 MB | 正常；不要为了瘦身把音频外链 |

---

## 四、交付清单

- [ ] 加载后已立即弹出 SVG 能力两选项，且素材来源与所选分支一致（选项1：手绘 SVG；选项2：Agnes 生成图并内嵌）。
- [ ] `{曲名} · 文字PV.html`：双击可播，断网可播。
- [ ] `{曲名} · 分镜预览.jpg`：四格（封面 / 副歌 / 竖排或独白 / 片尾人物）。
- [ ] 交付说明：时长、cue 数、场景数、色板/字体、快捷键、已验证项、未验证项。
- [ ] 清理本次生成的临时文件（只删自己创建的，不要动用户原文件）。
- [ ] 若用户要求 MP4：单独列任务、单独验收，不要复用 HTML 的「已完成」结论。

---

## 五、关于 MP4 导出（可选，本次未完成）

本次尝试过的路线，供后续参考：

1. 离屏 QtWebEngine 逐帧 `grab()` → PyAV 编码 H.264；1080p30 需 4,850 帧。
2. 原生整页渲染太慢（网点/纸纹每帧重绘）；试过 `--lite` 去纸纹、Canvas 路径、静态层缓存。
3. 最终转向**分层烘焙**：
   - `layers.js`：复用页面 SVG 几何与 `render(t)`，导出每帧的文字/构图矩阵/透明图层；
   - `bake.py`：烘焙各 cue 的图层与矩阵；
   - `composite.py`：按位移/缩放/旋转/透明度合成并编码 H.264。
4. 31 张对照帧合成通过（1.03 s，4.43 MB，3.4 s），但全片编码前会话达到 100 次调用上限。

结论：**HTML 是已验证交付；MP4 是未验证的附加工程。** 若要做，先预算调用次数（全片 4,850 帧，建议分段并行 + 断点续跑），并把「样帧通过」与「全片完成」分开汇报。
