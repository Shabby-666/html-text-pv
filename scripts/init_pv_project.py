#!/usr/bin/env python3
"""Create a new HTML text-PV project from assets/starter.

Usage:
  python scripts/init_pv_project.py ./my-pv --audio /path/song.mp3 \
      --title-ja "ラズベリー" --title-zh "覆盆子" --title-en "Raspberry" \
      --music "カササギ" --vocal "重音テト"
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STARTER = ROOT / "assets" / "starter"
FILES = ["film.html", "paint.svg", "director.js", "player.js"]


def probe_duration(path: Path) -> float | None:
    try:
        out = subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
            stderr=subprocess.DEVNULL, text=True, timeout=20,
        ).strip()
        return round(float(out), 3)
    except Exception:
        return None


def main() -> int:
    ap = argparse.ArgumentParser(description="Scaffold an HTML text-PV project.")
    ap.add_argument("target", help="New project directory")
    ap.add_argument("--audio", help="Audio file to copy into the project")
    ap.add_argument("--title-ja", default="")
    ap.add_argument("--title-zh", default="")
    ap.add_argument("--title-en", default="")
    ap.add_argument("--music", default="")
    ap.add_argument("--vocal", default="")
    ap.add_argument("--music-roman", default="")
    ap.add_argument("--vocal-roman", default="")
    ap.add_argument("--bpm", type=float, default=0)
    ap.add_argument("--duration", type=float, default=0)
    ap.add_argument("--force", action="store_true", help="Overwrite existing files in target")
    args = ap.parse_args()

    target = Path(args.target).expanduser().resolve()
    if target.exists() and any(target.iterdir()) and not args.force:
        print(f"ERROR: target is not empty: {target} (use --force to overwrite starter files)")
        return 2
    target.mkdir(parents=True, exist_ok=True)
    (target / "fonts").mkdir(exist_ok=True)

    for name in FILES:
        shutil.copy2(STARTER / name, target / name)
    shutil.copy2(STARTER / "cues.sample.js", target / "cues.js")
    cfg = json.loads((STARTER / "config.json").read_text(encoding="utf-8"))

    updates = {
        "titleJa": args.title_ja,
        "titleZh": args.title_zh,
        "titleEn": args.title_en,
        "music": args.music,
        "vocal": args.vocal,
        "musicRoman": args.music_roman,
        "vocalRoman": args.vocal_roman,
    }
    for key, val in updates.items():
        if val:
            cfg[key] = val
    if args.bpm:
        cfg["bpm"] = args.bpm

    if args.audio:
        audio = Path(args.audio).expanduser().resolve()
        if not audio.is_file():
            print(f"ERROR: audio not found: {audio}")
            return 2
        dst = target / audio.name
        if audio != dst:
            shutil.copy2(audio, dst)
        cfg["audio"] = audio.name
        dur = args.duration or probe_duration(audio)
        if dur:
            cfg["duration"] = dur

    if args.duration:
        cfg["duration"] = args.duration

    zh = cfg.get("titleZh") or "文字PV"
    cfg["output"] = f"{zh} · 文字PV.html"
    (target / "config.json").write_text(
        json.dumps(cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Created project: {target}")
    print("  film.html / paint.svg / director.js / player.js / cues.js / config.json / fonts/")
    print("Next:")
    print(f"  1. Edit {target / 'cues.js'}")
    print(f"  2. python {ROOT / 'scripts' / 'build_pv.py'} {target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
