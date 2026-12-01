"""
Makes the voice clips for one post with Edge TTS: python scripts/voice.py --spec output/post-070.voice.json --out public/audio/post-070
Each line ([{file, text}]) becomes a 48 kHz mono WAV, silence-trimmed and loudness-normalised (-16 LUFS), like the live
narrate.py. Edge drops connections now and then (close code 1006), so each line is retried with backoff.
Exits 1 if any line has no clip: the caller then fails the post instead of rendering a silent video.
"""
import argparse, json, os, shutil, subprocess, sys, tempfile, time

p = argparse.ArgumentParser()
p.add_argument("--spec", required=True)
p.add_argument("--out", required=True)
p.add_argument("--voice", default="hi-IN-SwaraNeural")
p.add_argument("--rate", default="+5%")
p.add_argument("--tries", type=int, default=5)
a = p.parse_args()
ffmpeg = shutil.which("ffmpeg") or sys.exit("ffmpeg not found on PATH")
AF = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11"

os.makedirs(a.out, exist_ok=True)
failed = []
for line in json.load(open(a.spec, encoding="utf-8")):
    dest = os.path.join(a.out, line["file"])
    if os.path.exists(dest) and os.path.getsize(dest) > 1000:
        continue
    for i in range(a.tries):
        with tempfile.TemporaryDirectory() as tmp:
            mp3 = os.path.join(tmp, "v.mp3")
            try:
                subprocess.run([sys.executable, "-m", "edge_tts", "--voice", a.voice, f"--rate={a.rate}", "--text", line["text"], "--write-media", mp3],
                               check=True, capture_output=True, timeout=60)
                subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-i", mp3, "-af", AF, "-ar", "48000", "-ac", "1", dest], check=True, timeout=60)
                print(f"[voice] {line['file']} ok")
                break
            except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as e:
                err = (getattr(e, "stderr", b"") or b"").decode(errors="replace").strip().splitlines()[-1:] or [type(e).__name__]
                print(f"[voice] {line['file']} try {i + 1}/{a.tries} failed: {err[0][:160]}")
                time.sleep(min(30, 2 ** (i + 1)))
    else:
        failed.append(line["file"])
if failed:
    sys.exit(f"[voice] no clip for: {', '.join(failed)}")
