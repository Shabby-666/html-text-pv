# 《覆盆子》案例数据（公开版：结构骨架）

- `config.json`：本曲元数据；BPM 108、时长 161.667 s。
- `cues.js`：80 条 cue 的**时间 / 场景 / 字效 / 分行与强调位置骨架**。出于歌词版权合规，公开版不包含原文歌词，文本字段为 `<词>` / `<强调>` / `<中文意译>` 占位符。
- `pickups.js`：第二行晚进表（仅时间戳，无歌词）；替换项目 `player.js` 里的 `const pickups={};` 即可复现原节奏。

用途：对照「节奏如何随段落变化」「副歌五连如何排」「哪些句子用 rest」「第二行 pickups 如何标」。换歌时**不要照搬秒数**，重新考据、重新对齐，并填入你已获授权的官方歌词。

重建本案例（可选）：

1. 复制 `assets/starter/` 里的 `film.html / paint.svg / director.js / player.js` 到临时目录。
2. 用本目录的 `config.json`、`cues.js` 替换，并把占位符替换为已获授权的歌词。
3. 放入 `覆盆子.mp3`，用本目录 `pickups.js` 替换 `player.js` 的 `const pickups={};`。
4. 运行 `python scripts/build_pv.py <临时目录>`。

许可说明：本目录中的文件随仓库以 CC BY-SA 4.0 发布；第三方歌曲歌词不属于本仓库许可范围，故未随公开版分发。
