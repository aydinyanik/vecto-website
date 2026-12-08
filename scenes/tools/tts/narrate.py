"""Generate tutorial narration with Kokoro (local, Apache-2.0 voice model).

The script reads a tutorial's steps file (the same file the page uses for its captions),
speaks "title. text" for each step and writes one MP3 per step next to the site.

Setup (once, from this folder):
    py -3.12 -m venv .venv
    .venv/Scripts/python -m pip install torch --index-url https://download.pytorch.org/whl/cu124
    .venv/Scripts/python -m pip install "kokoro>=0.9.4" soundfile "misaki[en]"

Usage:
    .venv/Scripts/python narrate.py samples              # one clip per candidate voice
    .venv/Scripts/python narrate.py build --voice am_michael
    .venv/Scripts/python narrate.py build --voice am_michael --force

Only steps whose text, voice or speed changed are rendered again (see manifest.json).
Requires Node.js (to read the steps file) and FFmpeg (to encode MP3) on PATH.
"""

import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[2] / "site"
SAMPLE_RATE = 24000

TUTORIALS = {
    "interface": {
        "steps": SITE / "tutorial-interface-steps.js",
        "audio": SITE / "assets" / "audio" / "interface",
    },
    "basics": {
        "steps": SITE / "tutorial-basics-steps.js",
        "audio": SITE / "assets" / "audio" / "basics",
    },
    "fields": {
        "steps": SITE / "tutorial-fields-steps.js",
        "audio": SITE / "assets" / "audio" / "fields",
    },
    "modifiers": {
        "steps": SITE / "tutorial-modifiers-steps.js",
        "audio": SITE / "assets" / "audio" / "modifiers",
    },
    "generators": {
        "steps": SITE / "tutorial-generators-steps.js",
        "audio": SITE / "assets" / "audio" / "generators",
    },
    "drawing": {
        "steps": SITE / "tutorial-drawing-steps.js",
        "audio": SITE / "assets" / "audio" / "drawing",
    },
    "typography": {
        "steps": SITE / "tutorial-typography-steps.js",
        "audio": SITE / "assets" / "audio" / "typography",
    },
    "animation": {
        "steps": SITE / "tutorial-animation-steps.js",
        "audio": SITE / "assets" / "audio" / "animation",
    },
    "constraints": {
        "steps": SITE / "tutorial-constraints-steps.js",
        "audio": SITE / "assets" / "audio" / "constraints",
    },
    "effects": {
        "steps": SITE / "tutorial-effects-steps.js",
        "audio": SITE / "assets" / "audio" / "effects",
    },
}

SAMPLE_VOICES = [
    "af_heart", "af_bella", "af_nicole",
    "am_michael", "am_fenrir", "am_puck",
    "bf_emma", "bm_george", "bm_fable",
]

# Spoken forms for words the model would otherwise misread. Keys are matched as whole words.
# Misaki accepts inline phonemes as [word](/phonemes/).
SPEECH_FIXES = {
    "Vecto": "[Vecto](/vˈɛktO/)",
    "F-curves": "F curves",
    "Xsheet": "X sheet",
    "Control K": "Control K",
}


def load_steps(path):
    script = (
        "global.window = {};"
        f"require({json.dumps(str(path))});"
        "process.stdout.write(JSON.stringify(window.TOUR_STEPS));"
    )
    result = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=True, encoding="utf-8")
    return json.loads(result.stdout)


def spoken(step):
    text = step["title"].rstrip(".") + ". " + step["text"]
    text = text.replace("’", "'")
    for word, replacement in SPEECH_FIXES.items():
        text = re.sub(r"(?<![\w\[])" + re.escape(word) + r"(?![\w\]])", replacement, text)
    return text


def make_pipeline(voice):
    from kokoro import KPipeline

    lang = "b" if voice.startswith("b") else "a"
    return KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M")


def synthesize(pipeline, voice, text, speed):
    chunks = []
    for _, _, audio in pipeline(text, voice=voice, speed=speed, split_pattern=r"\n+"):
        chunks.append(audio.detach().cpu().numpy() if hasattr(audio, "detach") else np.asarray(audio))
    pad = np.zeros(int(SAMPLE_RATE * 0.25), dtype=np.float32)
    return np.concatenate([pad, *chunks, pad])


def encode_mp3(samples, target):
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        wav = Path(folder) / "clip.wav"
        sf.write(wav, samples, SAMPLE_RATE)
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav),
             "-ac", "1", "-codec:a", "libmp3lame", "-b:a", "96k", str(target)],
            check=True,
        )


def cmd_samples(args):
    steps = load_steps(TUTORIALS[args.tutorial]["steps"])
    text = spoken(steps[0])
    out = HERE / "samples"
    pipelines = {}
    for voice in args.voices or SAMPLE_VOICES:
        lang = voice[0]
        if lang not in pipelines:
            pipelines[lang] = make_pipeline(voice)
        audio = synthesize(pipelines[lang], voice, text, args.speed)
        encode_mp3(audio, out / f"{voice}.mp3")
        print("sample", voice)
    print("samples in", out)


def cmd_build(args):
    config = TUTORIALS[args.tutorial]
    steps = load_steps(config["steps"])
    manifest_path = config["audio"] / "manifest.json"
    manifest = {}
    if manifest_path.exists() and not args.force:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

    pipeline = make_pipeline(args.voice)
    entries = {}
    for number, step in enumerate(steps, start=1):
        name = f"{number:02d}.mp3"
        text = spoken(step)
        digest = hashlib.sha256(f"{args.voice}|{args.speed}|{text}".encode()).hexdigest()[:16]
        target = config["audio"] / name
        entries[name] = {"title": step["title"], "voice": args.voice, "speed": args.speed, "hash": digest}
        if manifest.get(name, {}).get("hash") == digest and target.exists():
            print("unchanged", name)
            continue
        encode_mp3(synthesize(pipeline, args.voice, text, args.speed), target)
        print("rendered", name, step["title"])

    # Remove clips for steps that no longer exist.
    for stale in config["audio"].glob("*.mp3"):
        if stale.name not in entries:
            stale.unlink()
            print("removed", stale.name)

    manifest_path.write_text(json.dumps(entries, indent=2) + "\n", encoding="utf-8")

    # The page adds each clip's hash to its URL, so browsers fetch a re-recorded
    # clip instead of replaying a cached copy with the same file name.
    versions = {name: entry["hash"] for name, entry in entries.items()}
    script = (
        "// Generated by scenes/tools/tts/narrate.py. Do not edit.\n"
        "window.TOUR_AUDIO_VERSIONS = " + json.dumps(versions, indent=2) + ";\n"
    )
    (config["audio"] / "versions.js").write_text(script, encoding="utf-8")
    print("done:", len(entries), "clips in", config["audio"])


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)

    samples = sub.add_parser("samples", help="render the first step with several voices")
    samples.add_argument("--tutorial", default="interface", choices=TUTORIALS)
    samples.add_argument("--voices", nargs="*")
    samples.add_argument("--speed", type=float, default=1.0)
    samples.set_defaults(run=cmd_samples)

    build = sub.add_parser("build", help="render every step of a tutorial")
    build.add_argument("--tutorial", default="interface", choices=TUTORIALS)
    build.add_argument("--voice", required=True)
    build.add_argument("--speed", type=float, default=1.0)
    build.add_argument("--force", action="store_true")
    build.set_defaults(run=cmd_build)

    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    sys.exit(main())
