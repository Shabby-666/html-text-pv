#!/usr/bin/env python3
"""Build a single-file offline HTML text PV from a project directory.

Expected project files:
  config.json  film.html  paint.svg  director.js  player.js  cues.js  <audio>

Usage:
  python scripts/build_pv.py ./my-pv [--audio path] [--out path] [--no-download]

Dependencies: fonttools, brotli, pillow, numpy  (pip install fonttools brotli pillow numpy)
"""
from __future__ import annotations

import argparse
import base64
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

FONTS = [
    # css family, local ttf, google dir, remote file, license prefix
    ("Min", "ShipporiMinchoB1-ExtraBold.ttf", "shipporiminchob1", "ShipporiMinchoB1-ExtraBold.ttf"),
    ("Drop", "DelaGothicOne-Regular.ttf", "delagothicone", "DelaGothicOne-Regular.ttf"),
    ("Klee", "KleeOne-SemiBold.ttf", "kleeone", "KleeOne-SemiBold.ttf"),
]
MIRRORS = [
    "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/{d}/{f}",
    "https://fastly.jsdelivr.net/gh/google/fonts@main/ofl/{d}/{f}",
    "https://raw.githubusercontent.com/google/fonts/main/ofl/{d}/{f}",
]
BASE_CHARS = (
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
    "&.,:;!?-—–()[]「」『』“”‘’、。，！？…～〜・ 　"
    "覆盆子ラズベリー重音テトカササギ"
)


def fetch(url: str, timeout: int = 25) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (html-text-pv)"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def ensure_font(fonts_dir: Path, ttf_name: str, gdir: str, remote: str, allow_download: bool) -> tuple[Path, Path]:
    ttf = fonts_dir / ttf_name
    ofl = fonts_dir / f"{gdir}_OFL.txt"
    if not ttf.exists():
        if not allow_download:
            raise FileNotFoundError(f"missing font: {ttf}")
        errors = []
        for tmpl in MIRRORS:
            try:
                print(f"  downloading {remote} from {tmpl.split('/')[2]} ...", flush=True)
                blob = fetch(tmpl.format(d=gdir, f=remote), timeout=30)
                if len(blob) < 10000:
                    raise ValueError(f"too small ({len(blob)} bytes)")
                ttf.write_bytes(blob)
                break
            except Exception as exc:  # try next mirror
                errors.append(f"{tmpl.split('/')[2]}: {exc}")
        if not ttf.exists():
            raise RuntimeError(f"cannot download {remote}: " + " | ".join(errors))
    if not ofl.exists() and allow_download:
        for tmpl in MIRRORS:
            try:
                blob = fetch(tmpl.format(d=gdir, f="OFL.txt"), timeout=20)
                if len(blob) > 200:
                    ofl.write_bytes(blob)
                    break
            except Exception:
                pass
    if not ofl.exists():
        raise FileNotFoundError(f"missing OFL license: {ofl}")
    return ttf, ofl


def cue_texts(cues_src: str) -> list[str]:
    """Return Japanese lyric strings (4th field) plus quoted non-Chinese config tokens."""
    out = []
    for line in cues_src.splitlines():
        m = re.match(r"\s*\[\s*[\d.]+\s*,\s*'[^']*'\s*,\s*'[^']*'\s*(?:,\s*'([^']*)')?", line)
        if m and m.group(1):
            out.append(m.group(1))
    return out


def duration_label(seconds: float) -> str:
    seconds = max(0, int(round(seconds)))
    return f"{seconds // 60:02d}:{seconds % 60:02d}"


def main() -> int:
    ap = argparse.ArgumentParser(description="Build a single-file HTML text PV.")
    ap.add_argument("project", help="Project directory containing config.json")
    ap.add_argument("--audio", help="Override audio path")
    ap.add_argument("--out", help="Override output HTML path")
    ap.add_argument("--no-download", action="store_true", help="Never download fonts; fail if missing")
    args = ap.parse_args()

    try:
        from fontTools import subset
        from fontTools.ttLib import TTFont
        from PIL import Image
        import numpy as np
    except Exception as exc:
        print("ERROR: missing build dependencies. Run: pip install fonttools brotli pillow numpy")
        print("  detail:", exc)
        return 2

    proj = Path(args.project).expanduser().resolve()
    cfg = json.loads((proj / "config.json").read_text(encoding="utf-8"))
    film = (proj / "film.html").read_text(encoding="utf-8")
    cues = (proj / "cues.js").read_text(encoding="utf-8")
    director = (proj / "director.js").read_text(encoding="utf-8")
    player = (proj / "player.js").read_text(encoding="utf-8")
    paint = (proj / "paint.svg").read_text(encoding="utf-8")

    audio_path = Path(args.audio).expanduser().resolve() if args.audio else (proj / cfg.get("audio", "audio.mp3")).resolve()
    if not audio_path.is_file():
        print(f"ERROR: audio not found: {audio_path}")
        return 2

    title_ja = cfg.get("titleJa", "タイトル")
    title_zh = cfg.get("titleZh", "文字PV")
    title_en = cfg.get("titleEn", "Title")
    music = cfg.get("music", "Music")
    vocal = cfg.get("vocal", "Vocal")
    duration = float(cfg.get("duration") or 0)
    if duration <= 0:
        print("ERROR: config.duration is missing or 0")
        return 2

    # Characters that embedded Japanese fonts must cover.
    needed = set(BASE_CHARS + title_ja + music + vocal + cfg.get("musicRoman", "") + cfg.get("vocalRoman", "") + "MusicVocal& Lyrics")
    for s in cue_texts(cues):
        needed.update(s)
    needed.discard("*")
    needed.discard("/")
    chars = "".join(sorted(c for c in needed if c.strip() and c not in "\n\r\t"))

    fonts_dir = proj / "fonts"
    fonts_dir.mkdir(exist_ok=True)
    css, licenses, missing_report = [], [], []
    for family, ttf_name, gdir, remote in FONTS:
        ttf, ofl = ensure_font(fonts_dir, ttf_name, gdir, remote, not args.no_download)
        woff = fonts_dir / f"{family}.woff2"
        f = TTFont(ttf)
        opts = subset.Options()
        opts.hinting = False
        opts.layout_features = ["kern", "liga", "ccmp", "locl"]
        sub = subset.Subsetter(options=opts)
        sub.populate(text=chars)
        sub.subset(f)
        f.flavor = "woff2"
        f.save(woff)
        cmap = set(map(chr, TTFont(woff).getBestCmap().keys()))
        missing = sorted(set(chars) - cmap)
        missing_report.append((family, woff.stat().st_size, "".join(missing)))
        css.append(
            "@font-face{font-family:%s;font-style:normal;font-weight:normal;font-display:block;"
            "src:url(data:font/woff2;base64,%s) format('woff2')}"
            % (family, base64.b64encode(woff.read_bytes()).decode("ascii"))
        )
        licenses.append(ofl.read_text(encoding="utf-8"))

    # Paper grain: deterministic 160x160 noise, multiply overlay.
    raw = io.BytesIO()
    arr = np.random.default_rng(216).integers(187, 256, (160, 160), dtype=np.uint8)
    Image.fromarray(arr).save(raw, format="PNG")
    grain = base64.b64encode(raw.getvalue()).decode("ascii")

    sound = base64.b64encode(audio_path.read_bytes()).decode("ascii")
    cfg_js = "window.PV = " + json.dumps(cfg, ensure_ascii=False) + ";\n"

    replacements = {
        "<!--__PAINT__-->": paint,
        "// __CONFIG__": cfg_js,
        "// __CUES__": cues,
        "// __DIRECTOR__": director + "\n" + player,
        "__GRAIN__": grain,
        "__FONTS__": "\n".join(css),
        "__LICENSES__": "\n".join(licenses).replace("--", "—"),
        "__SOUND__": sound,
        "__PAGE_TITLE__": f"{title_zh} ｜ {title_ja} — {music} feat. {vocal}",
        "__TITLE_ZH__": title_zh,
        "__TITLE_JA__": title_ja,
        "__TITLE_EN__": title_en,
        "__MUSIC__": music,
        "__VOCAL__": vocal,
        "__DURATION_LABEL__": duration_label(duration),
        "__DURATION__": f"{duration:.3f}",
    }
    # Long keys first so __TITLE_ZH__ is not eaten by a shorter prefix (none overlap, kept explicit).
    for key in sorted(replacements, key=len, reverse=True):
        film = film.replace(key, replacements[key])

    leftovers = sorted(set(re.findall(r"__[A-Z][A-Z_]+__", film)))
    if leftovers:
        print("ERROR: unreplaced placeholders:", leftovers)
        return 3

    out = Path(args.out).expanduser().resolve() if args.out else (proj / cfg.get("output", "output.html")).resolve()
    out.write_text(film, encoding="utf-8")

    print(f"Wrote {out} ({out.stat().st_size} bytes)")
    for family, size, missing in missing_report:
        print(f"  font {family}: {size} bytes; missing: {missing[:80] or '(none)'}")
    cue_count = len(re.findall(r"^\s*\[\s*[\d.]+\s*,", cues, re.M))
    print(f"  cues: {cue_count}")
    print(f"  svg defs: {len(re.findall(r'id=\"', paint))}; audio: {audio_path.name} ({audio_path.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
