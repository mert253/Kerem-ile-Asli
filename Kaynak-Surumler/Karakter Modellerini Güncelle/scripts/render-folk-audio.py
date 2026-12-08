"""Render the CC0 Genç Osman MIDI as an instrumental, without extra packages."""
from array import array
from pathlib import Path
import math
import struct
import sys
import wave

SOURCE = Path("public/audio/genc-osman.mid")
DESTINATION = Path("public/audio/genc-osman.wav")
SAMPLE_RATE = 22050


def variable(data, offset):
    value = 0
    for _ in range(4):
        byte = data[offset]
        offset += 1
        value = (value << 7) | (byte & 127)
        if byte < 128:
            return value, offset
    raise ValueError("Invalid MIDI variable-length number")


def notes_from_midi(data):
    assert data[:4] == b"MThd"
    header_length = struct.unpack_from(">I", data, 4)[0]
    file_format, track_count, division = struct.unpack_from(">HHH", data, 8)
    assert file_format in (0, 1) and division > 0 and not division & 0x8000
    offset = 8 + header_length
    events = []
    for _ in range(track_count):
        assert data[offset:offset + 4] == b"MTrk"
        length = struct.unpack_from(">I", data, offset + 4)[0]
        track = data[offset + 8:offset + 8 + length]
        offset += 8 + length
        cursor, tick, running = 0, 0, None
        while cursor < len(track):
            delta, cursor = variable(track, cursor)
            tick += delta
            status = track[cursor]
            if status & 128:
                cursor += 1
                if status < 0xF0:
                    running = status
            else:
                assert running is not None
                status = running
            if status == 0xFF:
                kind = track[cursor]
                cursor += 1
                size, cursor = variable(track, cursor)
                payload = track[cursor:cursor + size]
                cursor += size
                if kind == 0x51:
                    events.append((tick, "tempo", int.from_bytes(payload, "big"), 0, 0))
            elif status in (0xF0, 0xF7):
                size, cursor = variable(track, cursor)
                cursor += size
                running = None
            else:
                kind, channel = status >> 4, status & 15
                count = 1 if kind in (0xC, 0xD) else 2
                payload = track[cursor:cursor + count]
                cursor += count
                if kind in (0x8, 0x9):
                    on = kind == 0x9 and payload[1] > 0
                    events.append((tick, "on" if on else "off", payload[0], payload[1], channel))
    active, notes = {}, []
    time, last_tick, tempo = 0.0, 0, 500000
    for tick, kind, pitch, velocity, channel in sorted(events, key=lambda item: item[0]):
        time += (tick - last_tick) * tempo / 1000000 / division
        last_tick = tick
        key = (channel, pitch)
        if kind == "tempo":
            tempo = pitch
        elif kind == "on":
            active[key] = (time, velocity)
        elif key in active:
            start, strength = active.pop(key)
            notes.append((start, time - start, pitch, strength))
    assert notes and not active
    return notes


def render():
    notes = notes_from_midi(SOURCE.read_bytes())
    duration = max(start + length for start, length, _, _ in notes) + 2.5
    samples = array("f", [0]) * math.ceil(duration * SAMPLE_RATE)
    for start, length, pitch, velocity in notes:
        frequency = 440 * 2 ** ((pitch - 69) / 12)
        first = round(start * SAMPLE_RATE)
        tail = min(length + 0.45, 2.6)
        for index in range(min(round(tail * SAMPLE_RATE), len(samples) - first)):
            time = index / SAMPLE_RATE
            attack = min(1, time / 0.005)
            release = math.exp(-max(0, time - length) * 15)
            tone = sum(
                weight * math.sin(2 * math.pi * frequency * harmonic * time)
                * math.exp(-time * decay)
                for harmonic, weight, decay in [(1, 1, 2.3), (2, 0.42, 3.5), (3, 0.2, 5.5), (4, 0.08, 8)]
            )
            samples[first + index] += tone * attack * release * velocity / 127
    peak = max(abs(sample) for sample in samples) or 1
    pcm = array("h", (round(sample / peak * 25000) for sample in samples))
    if sys.byteorder != "little":
        pcm.byteswap()
    with wave.open(str(DESTINATION), "wb") as output:
        output.setnchannels(1)
        output.setsampwidth(2)
        output.setframerate(SAMPLE_RATE)
        output.writeframes(pcm.tobytes())
    print(f"Rendered {len(notes)} notes; {duration:.2f}s; peak-normalized instrumental")


if __name__ == "__main__":
    render()
