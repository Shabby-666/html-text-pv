#!/usr/bin/env python3
"""Off-screen QtWebEngine acceptance test for a single-file HTML text PV.

Usage:
  python scripts/verify_pv.py "./my-pv/星之歌 · 文字PV.html" --cues 80 --outdir ./my-pv/verify
  python scripts/verify_pv.py "./覆盆子 · 文字PV.html" --seek-time 49.85 --cues 80

Dependencies: PySide6, Pillow  (pip install PySide6 pillow)
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
os.environ.setdefault(
    "QTWEBENGINE_CHROMIUM_FLAGS",
    "--single-process --disable-gpu --disable-gpu-compositing "
    "--disable-audio-output --mute-audio --disable-features=AudioServiceOutOfProcess "
    "--autoplay-policy=no-user-gesture-required --disable-logging --disable-background-networking",
)

try:
    from PySide6.QtCore import QTimer, QUrl
    from PySide6.QtWebEngineCore import QWebEnginePage, QWebEngineScript, QWebEngineSettings
    from PySide6.QtWebEngineWidgets import QWebEngineView
    from PySide6.QtWidgets import QApplication
except Exception as exc:
    print("ERROR: PySide6 is required for off-screen verification: pip install PySide6 pillow")
    print("detail:", exc)
    sys.exit(2)

MOCK_SINK = r"""
const ctx = new AudioContext({sinkId:{type:'none'}});
document.addEventListener('readystatechange',()=>{if(document.readyState==='interactive')ctx.resume()});
const audioProp=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'src');
Object.defineProperty(HTMLMediaElement.prototype,'src',{...audioProp,set(v){
  window.virtualSink=ctx.createMediaElementSource(this);virtualSink.connect(ctx.destination);
  audioProp.set.call(this,v);ctx.resume();
}});
"""


class Page(QWebEnginePage):
    def javaScriptConsoleMessage(self, level, message, line, src):
        print("JS:", str(message)[:300], flush=True)


def main() -> int:
    ap = argparse.ArgumentParser(description="Run off-screen playback / layout checks.")
    ap.add_argument("html")
    ap.add_argument("--cues", type=int, default=0, help="Expected cue count (0 = don't assert exact count)")
    ap.add_argument("--seek-time", type=float, default=0, help="Seconds to seek for pause/jump check (0 = 31%% of duration)")
    ap.add_argument("--outdir", default="")
    ap.add_argument("--shots", type=int, default=12, help="Number of evenly spaced screenshots (plus cover)")
    ap.add_argument("--timeout", type=int, default=90000)
    args = ap.parse_args()

    html = Path(args.html).expanduser().resolve()
    if not html.is_file():
        print("ERROR: HTML not found:", html)
        return 2
    outdir = Path(args.outdir).expanduser().resolve() if args.outdir else html.parent / "verify"
    outdir.mkdir(parents=True, exist_ok=True)

    app = QApplication(["pv-verify"])
    view = QWebEngineView()
    view.resize(1280, 720)
    page = Page(view)
    view.setPage(page)
    page.setAudioMuted(True)
    page.settings().setAttribute(QWebEngineSettings.WebAttribute.PlaybackRequiresUserGesture, False)
    script = QWebEngineScript()
    script.setInjectionPoint(QWebEngineScript.InjectionPoint.DocumentCreation)
    script.setWorldId(0)
    script.setSourceCode(MOCK_SINK)
    page.scripts().insert(script)

    state = {"duration": 0.0, "seek": args.seek_time, "shots": []}
    report = {"html": str(html), "checks": {}}

    def js(code, cb=lambda _x: None):
        page.runJavaScript(code, 0, cb)

    def later(ms, fn):
        QTimer.singleShot(ms, fn)

    def fail(msg):
        print("FAIL:", msg, flush=True)
        report["error"] = msg
        app.quit()

    def start():
        js(
            "JSON.stringify({state:document.readyState,fonts:[...document.fonts].map(a=>[a.family,a.status]),"
            "audio:audio.duration,mp3:audio.canPlayType('audio/mpeg'),width:film.clientWidth,scene:shot})",
            on_start,
        )

    def on_start(x):
        try:
            d = json.loads(x)
        except Exception:
            return fail("initial state is not JSON: %r" % (x,))
        report["initial"] = d
        state["duration"] = float(d.get("audio") or 0)
        print("initial:", x, flush=True)
        if not state["seek"]:
            state["seek"] = round(state["duration"] * 0.31, 2)
        js("openPV.click();", lambda _: later(950, tick1))

    def tick1():
        js(
            "JSON.stringify({t:audio.currentTime,loaded:audio.readyState,playing:!audio.paused,"
            "scene:shot,anyNaN:film.innerHTML.includes('NaN')})",
            on_tick1,
        )

    def on_tick1(x):
        d = json.loads(x)
        report["checks"]["playback"] = d
        print("playback:", x, flush=True)
        if not d.get("playing") or not (d.get("t", 0) > 0):
            return fail("audio.currentTime did not advance after clicking play")
        js("audio.pause(); seek(%s); subtitles();" % state["seek"], lambda _: later(260, state2))

    def state2():
        js(
            "JSON.stringify([audio.currentTime,index,shot,audio.paused,film.classList.contains('nocn'),"
            "document.getElementById('time').value])",
            on_state2,
        )

    def on_state2(x):
        d = json.loads(x)
        report["checks"]["pause_seek_subtitle"] = d
        print("pause/seek/subtitle:", x, flush=True)
        if not d[3]:
            return fail("audio is not paused after pause()")
        js("subtitles(); seek(max(0,audio.duration-0.25)); play();", lambda _: later(1050, end))

    def end():
        js("JSON.stringify({idle,finished,label:goLabel.innerText,playing:!audio.paused})", on_end)

    def on_end(x):
        d = json.loads(x)
        report["checks"]["end_state"] = d
        print("end state:", x, flush=True)
        js("audio.pause(); showCover(); active=false; cancelAnimationFrame(run);", lambda _: later(240, cue_check))

    def cue_check():
        code = r"""(()=>{
          const D=duration(), out=[];
          for(let i=0;i<cues.length;i++){
            const t=cues[i][0]+.56*((cues[i+1]?.[0]||D)-cues[i][0]);
            render(t);
            const b=frame.getBoundingClientRect();
            const els=[...document.querySelectorAll('.block .words>.ln>span,.zh,.kana,.playPill,#byline span')];
            for(const el of els){
              const r=el.getBoundingClientRect(); if(!r.width) continue;
              if(r.top<b.top+9||r.bottom>b.bottom-10||r.left<b.left+9||r.right>b.right-10)
                out.push([i,shot,el.innerText,r.x,r.y,r.right,r.bottom]);
            }
            if(art.innerHTML.includes('NaN')||words.innerHTML.includes('NaN')) out.push([i,'NaN']);
          }
          return JSON.stringify({checked:cues.length,totalIssues:out.length,warnings:out.slice(0,10)});
        })()"""
        js(code, on_cues)

    def on_cues(x):
        d = json.loads(x)
        report["checks"]["cues"] = d
        print("cues:", x, flush=True)
        if args.cues and d.get("checked") != args.cues:
            report["checks"]["cue_count_expected"] = {"expected": args.cues, "got": d.get("checked")}
        if d.get("totalIssues", 1) != 0:
            print("WARNING: layout issues found; see verify/report.json", flush=True)
        later(80, shots_start)

    def shots_start():
        js("idle=true; openPV.classList.add('on'); controls.hidden=true; render(1.6);", lambda _: later(280, lambda: grab("00-cover")))

    def pre_grab(fn):
        # Qt's off-screen compositor may lag one frame; grab once to warm it, then capture.
        view.grab()
        later(260, fn)

    def grab(name):
        path = outdir / f"{name}.png"
        view.grab().save(str(path))
        state["shots"].append(str(path))
        print("shot:", path.name, flush=True)
        idx = len(state["shots"]) - 1
        if idx >= args.shots:
            return later(100, contact_sheet)
        # next shot: evenly spaced through the song, skipping the very end
        frac = 0.06 + 0.90 * (idx / max(1, args.shots - 1))
        t = round(state["duration"] * frac, 3)
        js(
            "idle=false; openPV.classList.remove('on'); controls.hidden=true; render(%s);" % t,
            lambda _: later(160, lambda: pre_grab(lambda: grab("shot-%02d" % (idx + 1)))),
        )

    def contact_sheet():
        try:
            from PIL import Image
        except Exception:
            return finish()
        imgs = [Image.open(p).convert("RGB") for p in state["shots"] if Path(p).exists()]
        if not imgs:
            return finish()
        cols = 4
        rows = (len(imgs) + cols - 1) // cols
        tw, th = 480, 270
        sheet = Image.new("RGB", (cols * tw, rows * th), "#191b37")
        for i, im in enumerate(imgs):
            sheet.paste(im.resize((tw, th), Image.Resampling.LANCZOS), ((i % cols) * tw, (i // cols) * th))
        sheet.save(outdir / "contact.jpg", quality=92)
        report["contact"] = str(outdir / "contact.jpg")
        print("contact sheet:", outdir / "contact.jpg", flush=True)
        finish()

    def finish():
        report["shots"] = state["shots"]
        (outdir / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("report:", outdir / "report.json", flush=True)
        app.quit()

    def loaded(ok):
        if not ok:
            return fail("page failed to load")
        later(750, start)

    page.loadFinished.connect(loaded)
    view.show()
    page.load(QUrl.fromLocalFile(str(html)))
    later(args.timeout, lambda: fail("timeout"))
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
