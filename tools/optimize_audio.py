#!/usr/bin/env python3
"""Lossless MP3 trailing-silence trimmer & semantic folder organizer for Indonesian audio.

How lossless trimming works (0% re-encoding, 100% bit-identical speech waveform):
- Microsoft edge-tts outputs raw MPEG-2 Layer 3, 24 kHz mono, 48 kbps CBR frames
  (exactly 144 bytes = 24 ms per frame, no ID3 tags).
- Every short clip includes ~800–1,200 ms of inaudible trailing silence floor
  (global_gain <= 138, roughly -55 to -65 dB) or exact zero-bit frames (part2_3_length == 0).
- In MP3, the bit reservoir (main_data_begin) ONLY points backwards, never forwards.
  Truncating trailing silent frames after `last_voiced_frame + tail_frames` (120 ms safety
  decay tail) modifies ZERO audio bytes and ZERO headers in the kept speech frames:
  `trimmed == raw[:len(trimmed)]` is guaranteed bit-for-bit identical.
"""
import json
import os
import shutil
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WEB_DIR = os.path.join(ROOT, "web", "indonesian")
DATA_JOBS = os.path.join(WEB_DIR, "data", "audio_jobs.json")
AUDIO_DIR = os.path.join(WEB_DIR, "audio")
LEGACY_CLIPS_DIR = os.path.join(AUDIO_DIR, "clips")

FRAME_SIZE = 144  # MPEG-2 Layer 3, 24kHz mono, 48kbps
MIN_VOICED_GAIN = 142  # ~ -51 dB; safely below even soft final -h/-s/-k/-t consonants
TAIL_SAFETY_FRAMES = 5  # 5 * 24 ms = 120 ms natural decay tail


def trim_mp3_trailing_silence(raw: bytes, min_gain: int = MIN_VOICED_GAIN, tail_frames: int = TAIL_SAFETY_FRAMES) -> bytes:
    """Losslessly truncate dead trailing silence frames from an edge-tts 48kbps 24kHz mono MP3.

    Returns an exact prefix of `raw` (zero re-encoding, zero header mutation).
    If the stream is not uniform 144-byte MPEG-2 Layer 3 48kbps 24kHz mono frames, returns `raw` unchanged.
    """
    n = len(raw)
    if n < FRAME_SIZE * 10 or n % FRAME_SIZE != 0:
        return raw
    nf = n // FRAME_SIZE
    last_voiced = -1
    for i in range(nf):
        off = i * FRAME_SIZE
        # Verify MPEG-2 Layer 3 48kbps 24kHz mono sync & header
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
    # Never shrink below 18 frames (432 ms)
    keep_frames = max(keep_frames, min(nf, 18))
    return raw[: keep_frames * FRAME_SIZE]


def organize_and_optimize():
    spec = json.load(open(DATA_JOBS, encoding="utf-8"))
    jobs = spec["jobs"]

    # Calculate pre-cleanup legacy overhead
    legacy_files = ["words.json", "sents.json", "nums.json"]
    legacy_bytes = 0
    for lf in legacy_files:
        p = os.path.join(AUDIO_DIR, lf)
        if os.path.exists(p):
            legacy_bytes += os.path.getsize(p)

    # Index any existing MP3 files (either in legacy clips/ or already in categorized dirs)
    existing_by_hash = {}
    if os.path.isdir(LEGACY_CLIPS_DIR):
        for fn in os.listdir(LEGACY_CLIPS_DIR):
            if fn.endswith(".mp3"):
                h16 = fn[:-4]
                existing_by_hash[h16] = os.path.join(LEGACY_CLIPS_DIR, fn)

    want_rel = set()
    cat_stats = defaultdict(lambda: {"count": 0, "before": 0, "after": 0})
    total_before = 0
    total_after = 0
    missing = []

    for job in jobs:
        rel = job["f"].replace("/", os.sep)
        dst = os.path.join(AUDIO_DIR, rel)
        want_rel.add(os.path.normpath(dst))

        src = existing_by_hash.get(job["h"])
        if src is None and os.path.exists(dst):
            src = dst
        if src is None or not os.path.exists(src):
            missing.append((job["h"], job["f"], job["t"]))
            continue

        raw = open(src, "rb").read()
        trimmed = trim_mp3_trailing_silence(raw)

        # Bit-exactness assertion: trimmed must be an exact prefix of raw & valid MP3 frame multiple
        assert trimmed == raw[: len(trimmed)], f"Non-prefix trim on {job['f']}"
        assert len(trimmed) >= FRAME_SIZE * 18 and len(trimmed) % FRAME_SIZE == 0, f"Invalid size on {job['f']}"

        os.makedirs(os.path.dirname(dst), exist_ok=True)
        tmp = dst + ".tmp"
        with open(tmp, "wb") as fh:
            fh.write(trimmed)
        os.replace(tmp, dst)

        total_before += len(raw)
        total_after += len(trimmed)
        st = cat_stats[job["c"]]
        st["count"] += 1
        st["before"] += len(raw)
        st["after"] += len(trimmed)

    if missing:
        raise RuntimeError(f"Missing {len(missing)} source clips! First 5: {missing[:5]}")

    # Remove obsolete flat clips/ directory & legacy base64 packs
    if os.path.isdir(LEGACY_CLIPS_DIR):
        shutil.rmtree(LEGACY_CLIPS_DIR)
    removed_legacy = []
    for lf in legacy_files:
        p = os.path.join(AUDIO_DIR, lf)
        if os.path.exists(p):
            os.remove(p)
            removed_legacy.append(lf)

    # Prune any stray MP3 files inside audio/ not in want_rel
    pruned = 0
    for root, dirs, files in os.walk(AUDIO_DIR, topdown=False):
        for fn in files:
            fp = os.path.normpath(os.path.join(root, fn))
            if fn.endswith(".mp3") and fp not in want_rel:
                os.remove(fp)
                pruned += 1
        for d in dirs:
            dp = os.path.join(root, d)
            if os.path.isdir(dp) and not os.listdir(dp):
                os.rmdir(dp)

    print("=== Categorized & Losslessly Optimized Indonesian Audio ===")
    for cat in spec["dirs"]:
        st = cat_stats[cat]
        saved_pct = (1 - st["after"] / st["before"]) * 100 if st["before"] else 0
        print(f"  {cat:14s}: {st['count']:4d} clips | {st['before']/1048576:6.2f} MiB -> {st['after']/1048576:6.2f} MiB (-{saved_pct:4.1f}%)")
    grand_before = total_before + legacy_bytes
    grand_saved = grand_before - total_after
    print("-----------------------------------------------------------")
    print(f"  Clips only    : {len(jobs)} clips | {total_before/1048576:.2f} MiB -> {total_after/1048576:.2f} MiB (saved {(total_before-total_after)/1048576:.2f} MiB, -{(1-total_after/total_before)*100:.1f}%)")
    print(f"  Legacy packs  : removed {removed_legacy} ({legacy_bytes/1048576:.2f} MiB)")
    print(f"  GRAND TOTAL   : {grand_before/1048576:.2f} MiB -> {total_after/1048576:.2f} MiB (saved {grand_saved/1048576:.2f} MiB, -{grand_saved*100/grand_before:.1f}%)")
    print(f"  Pruned stray  : {pruned} files")


if __name__ == "__main__":
    organize_and_optimize()
