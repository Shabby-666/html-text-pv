#!/usr/bin/env python3
"""Lightweight audio analysis for an HTML text-PV project.

Usage:
  python scripts/analyze_audio.py song.mp3 --out analysis.json
  python scripts/analyze_audio.py song.mp3 --vocals vocals.wav --out analysis.json

Dependencies: numpy, scipy, soundfile.  It measures; it does not replace listening.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path


def main() -> int:
    ap = argparse.ArgumentParser(description="Measure duration, BPM, onsets and energy segments.")
    ap.add_argument("audio")
    ap.add_argument("--vocals", help="Optional separated vocals file for activity segments")
    ap.add_argument("--out", default="analysis.json")
    ap.add_argument("--bpm-min", type=float, default=60)
    ap.add_argument("--bpm-max", type=float, default=180)
    args = ap.parse_args()

    try:
        import numpy as np
        import soundfile as sf
        from scipy.signal import find_peaks, resample_poly
    except Exception as exc:
        print("ERROR: pip install numpy scipy soundfile  (detail: %s)" % exc)
        return 2

    path = Path(args.audio).expanduser().resolve()
    x, sr = sf.read(str(path), dtype="float32", always_2d=True)
    mono = x.mean(axis=1)
    duration = len(mono) / sr

    target_sr = 22050
    if sr != target_sr:
        g = np.gcd(int(sr), target_sr)
        y = resample_poly(mono, target_sr // g, int(sr) // g).astype("float32")
    else:
        y = mono
    y = y - y.mean()
    peak = float(np.max(np.abs(y))) or 1.0
    y = y / peak

    # --- spectral flux onset envelope ---
    n_fft, hop = 1024, 256
    win = np.hanning(n_fft).astype("float32")
    if len(y) < n_fft:
        y = np.pad(y, (0, n_fft - len(y)))
    frames = np.lib.stride_tricks.sliding_window_view(y, n_fft)[::hop]
    mag = np.abs(np.fft.rfft(frames * win, axis=1)).astype("float32")
    flux = np.maximum(0, np.diff(mag, axis=0)).mean(axis=1)
    if flux.size == 0:
        print("ERROR: audio too short")
        return 2
    flux = (flux - flux.mean()) / (flux.std() + 1e-8)
    frame_dt = hop / target_sr

    # --- BPM via autocorrelation + comb score ---
    n = len(flux)
    ac = np.correlate(flux, flux, mode="full")[n - 1:]
    ac = ac / (ac[0] + 1e-8)
    best = []
    for bpm in np.arange(args.bpm_min, args.bpm_max + 0.01, 0.5):
        lag = 60.0 / bpm / frame_dt
        score = 0.0
        for mult, w in ((1, 1.0), (2, 0.55), (4, 0.3), (0.5, 0.2)):
            l = int(round(lag * mult))
            if 0 < l < len(ac):
                score += w * ac[l]
        best.append((score, float(bpm)))
    best.sort(reverse=True)
    # keep distinct candidates
    cands = []
    for score, bpm_c in best:
        if all(abs(bpm_c - b) > 2 for _, b in cands):
            cands.append((round(float(score), 4), round(float(bpm_c), 1)))
        if len(cands) == 5:
            break
    bpm = cands[0][1]

    # --- onsets ---
    thresh = float(np.percentile(flux, 82))
    peaks, _ = find_peaks(flux, height=thresh, distance=max(1, int(0.08 / frame_dt)))
    onsets = [round(float(p * frame_dt), 3) for p in peaks]

    # --- energy activity (20 ms RMS) ---
    rms_sr = 20000
    if sr != rms_sr:
        g = np.gcd(int(sr), rms_sr)
        v = resample_poly(mono, rms_sr // g, int(sr) // g).astype("float32")
    else:
        v = mono
    step = int(rms_sr * 0.02)
    usable = len(v) // step
    rms = np.sqrt((v[: usable * step].reshape(usable, step) ** 2).mean(axis=1))
    thr = max(float(np.percentile(rms, 45)) * 0.7, float(rms.max()) * 0.06, 1e-5)
    active = rms > thr
    raw, start = [], None
    for i, a in enumerate(active):
        if a and start is None:
            start = i
        elif not a and start is not None:
            if i - start >= 3:
                raw.append([start * 0.02, i * 0.02])
            start = None
    if start is not None and len(active) - start >= 3:
        raw.append([start * 0.02, len(active) * 0.02])
    segs = []
    for a, b in raw:
        if segs and a - segs[-1][1] <= 0.16:
            segs[-1][1] = b
        else:
            segs.append([a, b])
    segs = [[round(a, 2), round(b, 2)] for a, b in segs if b - a >= 0.25]

    vocal_segments = None
    if args.vocals:
        vx, vsr = sf.read(str(Path(args.vocals).expanduser().resolve()), dtype="float32", always_2d=True)
        vm = vx.mean(axis=1)
        if vsr != 16000:
            g = np.gcd(int(vsr), 16000)
            vm = resample_poly(vm, 16000 // g, int(vsr) // g).astype("float32")
        vs = 320  # 20 ms at 16 kHz
        nv = len(vm) // vs
        vr = np.sqrt((vm[: nv * vs].reshape(nv, vs) ** 2).mean(axis=1))
        vthr = max(float(np.percentile(vr, 40)) * 0.55, float(vr.max()) * 0.05, 1e-5)
        va = vr > vthr
        vocal_segments = []
        s0 = None
        for i, a in enumerate(va):
            if a and s0 is None:
                s0 = i
            elif not a and s0 is not None:
                if i - s0 >= 2:
                    vocal_segments.append([round(s0 * 0.02, 2), round(i * 0.02, 2)])
                s0 = None
        if s0 is not None:
            vocal_segments.append([round(s0 * 0.02, 2), round(len(va) * 0.02, 2)])

    out = {
        "file": str(path),
        "duration": round(duration, 3),
        "sample_rate": int(sr),
        "channels": int(x.shape[1]),
        "bpm": bpm,
        "beat_seconds": round(60.0 / bpm, 4),
        "bpm_candidates": [{"bpm": b, "score": s} for s, b in cands],
        "onset_count": len(onsets),
        "onsets": onsets[:200],
        "energy_segments": segs,
        "vocal_segments": vocal_segments,
        "notes": [
            "BPM is an estimate; confirm against the drum pattern before writing cues.",
            "energy_segments/vocal_segments are rough activity ranges, not lyric lines.",
            "Never use ASR output as lyric text; use official lyrics and align by ear/envelope.",
        ],
    }
    Path(args.out).write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: out[k] for k in ("duration", "bpm", "beat_seconds", "onset_count")}, ensure_ascii=False))
    print("energy segments:", len(segs), "| vocal segments:", len(vocal_segments) if vocal_segments else "n/a")
    print("wrote", Path(args.out).resolve())
    return 0


if __name__ == "__main__":
    sys.exit(main())
