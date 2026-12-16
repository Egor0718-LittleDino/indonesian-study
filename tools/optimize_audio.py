#!/usr/bin/env python3
"""Lossless MP3 trailing-silence trimmer & dual-voice semantic folder organizer for Indonesian audio.

How lossless trimming works (0% re-encoding, 100% bit-identical speech waveform):
- Microsoft edge-tts outputs raw MPEG-2 Layer 3, 24 kHz mono, 48 kbps CBR frames
  (exactly 144 bytes = 24 ms per frame, no ID3 tags).
- Truncating dead trailing silence frames after `last_voiced_frame + 5` (120 ms safety
  decay tail) modifies ZERO audio bytes and ZERO headers in the kept speech frames:
  `trimmed == raw[:len(trimmed)]` is guaranteed bit-for-bit identical.
"""
import json
import os
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WEB_DIR = os.path.join(ROOT, "web", "indonesian")
DATA_JOBS = os.path.join(WEB_DIR, "data", "audio_jobs.json")
AUDIO_DIR = os.path.join(WEB_DIR, "audio")

FRAME_SIZE = 144  # MPEG-2 Layer 3, 24kHz mono, 48kbps
MIN_VOICED_GAIN = 142  # ~ -51 dB; safely below even soft final -h/-s/-k/-t consonants
TAIL_SAFETY_FRAMES = 5  # 5 * 24 ms = 120 ms natural decay tail


def trim_mp3_trailing_silence(raw: bytes, min_gain: int = MIN_VOICED_GAIN, tail_frames: int = TAIL_SAFETY_FRAMES) -> bytes:
    """Losslessly truncate dead trailing silence frames from an edge-tts 48kbps 24kHz mono MP3.

    Returns an exact prefix of `raw` (zero re-encoding, zero header mutation).
    """
    n = len(raw)
    if n < FRAME_SIZE * 10 or n % FRAME_SIZE != 0:
        return raw
    nf = n // FRAME_SIZE
    last_voiced = -1
    for i in range(nf):
        off = i * FRAME_SIZE
        if raw[off] != 0xFF or raw[off + 1] != 0xF3 or (raw[off + 2] & 0xFC) != 0x64:
            return raw
        bits = int.from_bytes(raw[off + 4 : off + 13], "big")
        part2_3_len = (bits >> 51) & 0xFFF
        global_gain = (bits >> 34) & 0xFF
        if part2_3_len > 0 and global_gain >= min_gain:
            last_voiced = i
    if last_voiced < 0:
        return raw
    keep_frames = min(nf, last_voiced + 1 + tail_frames)
    keep_frames = max(keep_frames, min(nf, 18))
    return raw[: keep_frames * FRAME_SIZE]


def migrate_single_to_dual_layout():
    """Move existing single-voice categorized clips audio/<cat>/ -> audio/f/<cat>/ and clean old paths."""
    spec = json.load(open(DATA_JOBS, encoding="utf-8"))
    jobs = spec["jobs"]
    moved = 0
    kept = 0
    missing = 0

    for job in jobs:
        rel = job["f"].replace("/", os.sep)
        old_p = os.path.join(AUDIO_DIR, rel)
        new_p = os.path.join(AUDIO_DIR, "f", rel)
        if os.path.exists(new_p):
            kept += 1
        elif os.path.exists(old_p):
            os.makedirs(os.path.dirname(new_p), exist_ok=True)
            raw = open(old_p, "rb").read()
            trimmed = trim_mp3_trailing_silence(raw)
            with open(new_p, "wb") as fh:
                fh.write(trimmed)
            os.remove(old_p)
            moved += 1
        else:
            missing += 1

    # Remove old top-level category dirs (vocab, examples, sentences, grammar, affixes, numbers, system)
    for top in ("vocab", "examples", "sentences", "grammar", "affixes", "numbers", "system", "clips"):
        dp = os.path.join(AUDIO_DIR, top)
        if os.path.isdir(dp):
            shutil.rmtree(dp)

    print(f"Migrated female clips to audio/f/: moved={moved}, already_in_f={kept}, need_record={missing}")


if __name__ == "__main__":
    migrate_single_to_dual_layout()
