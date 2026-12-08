"""Build original instrumental region themes using stdlib + ffmpeg."""
from array import array
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile
import wave

RATE = 22050
THEMES = json.loads(Path("src/data/regionMusic.json").read_text())
ENCORES = json.loads(Path("src/data/regionEncores.json").read_text())
DESTINATION = Path("public/audio/regions")
RHYTHM = [1, 1, 1, 1.5, 0.5, 1, 1, 2]


def drum(samples, start, strength, low):
    first = round(start * RATE)
    for index in range(min(round(0.18 * RATE), len(samples) - first)):
        t = index / RATE
        tone = math.sin(2 * math.pi * (92 if low else 226) * t + 2 * math.sin(43 * t))
        samples[first + index] += tone * strength * min(1, t / 0.004) * math.exp(-t * (29 if low else 51))


def add_note(samples, start, duration, midi, strength, breath=False):
    first = round(start * RATE)
    frequency = 440 * 2 ** ((midi - 69) / 12)
    length = min(round((duration + 0.7) * RATE), len(samples) - first)
    for index in range(length):
        t = index / RATE
        release = math.exp(-max(0, t - duration) * 6)
        if breath:
            envelope = min(1, t / 0.35) * release * math.exp(-t * 0.32)
            phase = 2 * math.pi * frequency * t + 0.009 * math.sin(2 * math.pi * 4.2 * t)
            tone = math.sin(phase) + 0.08 * math.sin(phase * 2)
        else:
            envelope = min(1, t / 0.014) * release
            phase = 2 * math.pi * frequency * t
            tone = (
                math.sin(phase) * math.exp(-t * 1.25)
                + 0.30 * math.sin(phase * 2.001) * math.exp(-t * 2.2)
                + 0.10 * math.sin(phase * 3) * math.exp(-t * 3.2)
            )
        samples[first + index] += tone * envelope * strength


def render(theme):
    beat = 30 / theme["bpm"]
    mountain = theme["id"].startswith("laleli")
    alternate = theme in ENCORES
    rhythm = [2, 1, 1, 1, 1, 1, 1, 1] if alternate else RHYTHM
    pulses = (0, 3, 5, 7) if alternate else (0, 2, 4, 6, 8)
    length = sum(rhythm) * 12 * beat + 0.45
    samples = array("f", [0]) * math.ceil(length * RATE)
    cursor = 0.16
    for phrase in range(12):
        # Aksak grouping: 2 + 2 + 2 + 3 eighth notes.
        for pulse in pulses:
            if not mountain or pulse == 0:
                drum(samples, cursor + pulse * beat, (0.1 if pulse in (0, 6) else 0.057) * (0.45 if mountain else 1), pulse in (0, 6))
        add_note(samples, cursor, 5 * beat, theme["root"] - 12, 0.14)
        add_note(samples, cursor + 6 * beat, 2 * beat, theme["root"] - 5, 0.09)
        notes = theme["notes"][(phrase % 2) * 8:(phrase % 2 + 1) * 8]
        for index, (note, beats) in enumerate(zip(notes, rhythm)):
            pitch = theme["root"] + note
            breath = mountain or (phrase < 4 if alternate else 4 <= phrase < 8)
            duration = beats * beat * 0.8
            if not mountain or index in (0, 2, 4, 7):
                add_note(samples, cursor, duration, pitch, 0.26, breath=breath)
            if mountain or phrase >= 4:
                add_note(samples, cursor + 0.038, duration * 0.76, pitch - 12, 0.11)
            if not mountain and phrase >= 8 and index in (1, 4, 6):
                add_note(samples, cursor + beat * 0.46, beat * 0.25, pitch + 12, 0.075)
            cursor += beats * beat
    peak = max(abs(sample) for sample in samples) or 1
    pcm = array("h")
    for index, sample in enumerate(samples):
        t = index / RATE
        fade = min(1, t / 0.14, max(0, (length - t) / 0.38))
        pcm.append(round(sample / peak * 22000 * fade))
    if sys.byteorder != "little":
        pcm.byteswap()
    with tempfile.TemporaryDirectory(prefix="region-music-") as temporary:
        wav = Path(temporary) / "theme.wav"
        with wave.open(str(wav), "wb") as output:
            output.setnchannels(1)
            output.setsampwidth(2)
            output.setframerate(RATE)
            output.writeframes(pcm.tobytes())
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-i", str(wav),
            "-af", "aecho=0.85:0.74:95|177:0.14|0.07,lowpass=f=5000",
            "-ar", "44100", "-ac", "2", "-codec:a", "libmp3lame", "-b:a", "128k",
            "-metadata", f"title={theme['title']}",
            "-metadata", f"comment=Original synthetic instrumental; {theme['region']}; {theme['bpm']} BPM",
            str(DESTINATION / f"{theme['id']}.mp3"),
        ], check=True)
    print(f"{theme['region']}: {theme['title']} · {theme['bpm']} BPM · {length:.1f}s", flush=True)


if __name__ == "__main__":
    DESTINATION.mkdir(parents=True, exist_ok=True)
    for item in ENCORES if "--encores" in sys.argv else THEMES + ENCORES:
        render(item)
