# 04 · 提示词模板与关键指令

> 这些模板是「给执行 AI 的工作指令」，不是给用户的文案。可按曲目替换 `{}` 内容；方括号内是必须保留的硬约束。

---

## 一、总任务模板（可直接粘贴给 AI）

```text
用 HTML 为《{曲名}》（{演唱}）制作一支可离线播放的单文件文字 PV。

【输入】
- 音频：{绝对路径}
- 参考歌词/翻译：{可选；没有就联网核对官方歌词}
- 画幅：16:9；风格：{二次元 ACG / 日系海报 / 有限色 / 其他}
- 输出：{输出目录}/{曲名} · 文字PV.html + 四格分镜预览

【硬约束】
1. 先核对歌曲资料与官方日文歌词，再动工；不要把 ASR 结果当歌词。
2. 所有 cue 以音频实际人声为准；用 audio.currentTime 驱动逐帧渲染，禁止用 setTimeout/setInterval 累计时间。
3. 成品必须是单个 HTML：音频、字体子集及 OFL 许可、SVG 画稿、脚本全部内嵌；断网可打开。
4. 视觉从歌曲母题出发：先定 1 个主色 + 3 个辅色、3 款字体角色、3–5 个反复出现的符号。
5. 日文为主字，中文为可开关的意译；字块不得越界，所有 cue 都要通过边界检测。
6. 用离屏 Chromium 验证：播放推进、暂停、跳转、中文开关、片尾重播、字体加载、音频字节一致、0 条越界。
7. 图片生成不可用就改手绘分层 SVG，不要卡住；不要引入外部 CDN/运行时依赖。
```

---

## 二、歌曲考据提示词

```text
核对这首歌的准确资料，输出一张事实表，每项给出处：
- 日文曲名 / 中文名 / 罗马音
- 作词作曲 / 编曲 / 演唱（是 Synthesizer V、UTAU 还是人声本家）
- 首次投稿日期与平台
- 可靠歌词页（优先术力口百科、官方投稿说明、初音ミク Wiki）
- 主题母题（3–5 个可视觉化的物/场景）
- 情绪曲线（用 5 个以内的阶段词）

要求：同名曲很多，先确认是用户给的那一版（用时长、歌手、封面描述交叉核对）。
不要编造未出现的资料；找不到就写「未核实」。
```

---

## 三、歌词切分与意译提示词

```text
以可靠来源的日文原词为准，做「演唱字幕版」切分与意译，不改写原词：

1. 按换气/乐句切成 1–2 行，每行尽量 ≤ 14 个日文字符；用 / 表示换行。
2. 每句最多 2 处 *…* 强调，标在情绪最重或音乐重拍的字词上，不要整句都强调。
3. 中文意译要短、口语、有情绪，不要逐字硬译；长度不超过日文行宽的 110%。
4. 给每句建议一种字效：whisper / brush / ink / sway / float / vertical / pen / cut / bounce / spark / loop。
   规则：耳语与独白用 whisper/pen/ink；副歌用 bounce/spark/loop/cut；主歌用 brush/sway/float；室内静态句才用 vertical。
5. 输出为 cue 表草稿：时间先留空，场景先按情绪写，不要照搬示例的秒数。
```

---

## 四、美术方向提示词（写给执行 AI 自己）

```text
从歌曲母题出发，先写一段 120 字以内的「美术方向」，必须包含：
- 一句视觉概念（例：把「藏在星空里的暗恋」做成日系海报式文字影像）
- 4 个色值（bg / fc / ac / mute），说明为什么是这 4 个
- 3 款字体的角色分工（标题 / 主字 / 独白）
- 3–5 个反复出现的符号（例：莓果、耳坠、星轨、花瓣、信纸、时钟）
- 人物设定：原创，侧脸/半身/镜像/特写如何轮换；不要通用素材库脸
- 一条「禁止」：不要渐变塑料 3D、不要赛博霓虹、不要每屏都换风格

然后据此写 8–10 套色板、20 种构图、14 种字效，再开始写代码。
```

---

## 五、素材分支提示词模板

本 Skill 在加载后必须先弹出「你用的模型是否擅长SVG绘画？」两选项，随后严格按所选分支执行。

### 分支 A · 选项1「很擅长 SVG 绘画」：手绘 SVG 指令

```text
不走外部生图服务。直接基于 assets/starter/paint.svg 手绘分层 SVG 人物与道具：
- 在 <defs> 中定义 berry / flower / shine / star / pet / body / head / eyeArt / shut / mane / ribbon / jewel 等零件；
- 人物拆成 body / scarf / head / pupil / closed / hairMove / drop / earring 八个可动组；
- 用 director.js 的 makeScene() / moveArt() 驱动眨眼、发丝、缎带、耳坠、泪滴逐帧动作；
- 背景用程序化圆、环、椭圆轨道、花丛、雨线、钟面、信纸，不依赖位图；
- 严格使用同一套 4 色色板与纸纹叠层。
```

### 分支 B · 选项2「不擅长 SVG 绘画」：Agnes 前置检测与安装

```text
1. 先检查当前环境是否有 agnes_generate_image 工具、agnes-ai-generation Skill 或 Agnes 生图插件。
2. 若没有，立即提醒用户并指导安装（搜索并安装 agnes-ai-generation Skill / Agnes 插件，必要时配置授权），停下来等用户确认「已安装」；不得擅自换其他生图工具，也不得静默改走手绘 SVG。
3. 安装成功并再次检测到 Agnes 能力后，才使用下方正面模板生成素材，并把生成图转 base64 data URI 内嵌到离线单文件 HTML。
```

### 分支 B · 图片生成正面模板

```text
Widescreen 16:9 textless Japanese indie anime music video key visual.
Bold Japanese poster layout: the LEFT 48% is completely empty warm ivory paper for later typesetting.
On the RIGHT half only: a spectacular large close-up portrait of one original young adult woman,
{发型：short windblown midnight ink-blue bob, loose strands streaming right},
{发饰：small bright red bow hairclip with crossed pearl hairpins},
{眼睛：big detailed sparkling ruby eyes with tiny four-point white sparkles},
{表情：wistful, looking back at us in three-quarter profile facing LEFT},
{服装：white sailor collar shirt with navy stripes, long vermilion ribbon fluttering},
{耳饰：dangling raspberry earring}.
Face centered at x=74%, y=43%. Behind her only on the right: an oversized cropped
{背景符号：vivid pool-blue sky disk with soft ivory clouds}.
A few floating {母题物：raspberries} and fine four-point stars by the edges.
Hand-inked very sharp fine manga strokes, gorgeous eyes and hair detail,
clean flat cel fills, screen-print dots, tactile retro risograph texture,
a bold limited palette of midnight ink blue, ivory paper, stunning raspberry red and sky blue,
contemporary Japanese pop album illustration, extremely high quality,
no type, no words, no text, no characters, no logos, no border, no watermark.
Do NOT put anything important in the blank left half.
```

### 负面约束（写在 prompt 末尾）

```text
no lettering, no glyphs, no watermark, no logo, no 3D render, no glossy gradients,
no photorealistic skin, no extra fingers, no border, no frame, no busy left half.
```

### 分支 B · 生成图失败时的处理

```text
外部生图最多重试 1 次。仍失败时，明确告知用户失败原因，并询问是否改为选项1（手绘分层 SVG）；得到用户肯定答复后才切换到分支 A。不得静默降级。
```

> 历史说明：本次《覆盆子》会话中两次调用 `agnes_generate_image` 均返回 `fetch failed`，最终成片由手绘 SVG 完成。正因模型能力与生图可用性会显著影响结果，本 Skill 现已改为前置提问 + 明确分流，而不是默认降级。

---

## 六、代码实现指令（给执行 AI 的工程约束）

```text
按以下结构实现，不要发明第二套时间系统：

1. cues.js：const cues = [[t, scene, mode, jp, cn], ...]；一条 cue 管到下一条入点。
2. director.js：
   - palette（10 套 4 色）、cuts（色板/构图/字心x/字心y/排字宽）
   - makeScene(id)：生成五面 SVG（under/main/sparkles/floating/front）
   - moveArt(t, d, pulse)：只改分组 transform/opacity
3. player.js：
   - typeset(c)：按最长行/行数算字号，字符拆 span，生成 .zh 与 loop 残影
   - animateWords(t, d, len, pulse)：逐字入场、尾淡出、拍脉冲
   - render(t)：用 cues.findLastIndex(c => c[0] <= t) 定位；只在换场时 makeScene
   - loop()：requestAnimationFrame + audio.currentTime；封面 25fps，播放 60fps
   - 控件：播放/暂停、进度条、中文开关、静音、全屏、键盘快捷键、片尾重播
4. 单文件打包：音频 base64、字体子集 woff2 base64 + OFL 文本、纸纹 PNG base64、SVG 内联。
5. 可访问性：prefers-reduced-motion 停在稳定帧；aria-label / aria-pressed；#live 当前歌词。
```

---

## 七、自检提示词（交付前必跑）

```text
对成品做一次挑错式验收，逐项输出「通过/不通过 + 证据」：

A. 时间：任取 5 个时间点（含 1 个副歌、1 个 rest、1 个片尾），render(t) 后 shot/mode/文本是否匹配 cue？
B. 播放：点击播放后 audio.currentTime 是否真的推进？暂停后是否停在当前帧？
C. 跳转：seek 到副歌中点，画面是否立即切到对应场景，而不是等音频？
D. 布局：遍历全部 cue，在每条 56%–84% 处检查所有字符、中文、封面字标是否越出安全边 9px？
E. 资源：字体 3 款是否 loaded？音频字节是否与原文件一致？断网打开是否还有外部请求？
F. 异常：film/art/words 的 innerHTML 是否出现 NaN？控制台是否有未捕获错误？
G. 收尾：播到结尾是否出现「重播 PV」？再点是否从头开始？
H. 降级：prefers-reduced-motion 下是否仍能看清主字与画面？
I. 观感：抽 18 张关键帧拼 contact sheet，检查是否有连续两帧构图/字效完全一样、是否有文字被人物挡住。
```

---

## 八、给用户的交付说明模板

```text
完成了。成品是单文件 HTML，双击即可离线播放：
- 文件：{path}
- 预览：{preview.jpg}
- 时长：{mm:ss}；{n} 个时间段；{m} 个场景
- 视觉：{4 个色名} + {3 款字体}；原创 SVG 人物与 {母题} 场景
- 操作：Space 播放/暂停，←/→ 5 秒，F 全屏，C 中文意译，M 静音
- 已验证：播放推进、暂停、跳转、中文开关、片尾重播、字体加载、音频字节一致、全部 cue 无越界
- 未验证/限制：{例如未通过扬声器试听；MP4 导出未完成}
```
