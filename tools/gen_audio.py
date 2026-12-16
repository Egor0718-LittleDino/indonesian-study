#!/usr/bin/env python3
"""使用微軟標準印尼語神經語音（雙聲道：女聲 id-ID-GadisNeural + 男聲 id-ID-ArdiNeural）預錄全站所有音檔。

特色：
- 單字與短詞（<=3詞）使用 rate="-8%" 清晰咬字；句子使用 rate="-4%" 自然雅加達腔調。
- 依人聲與語意自動分類至 audio/{f,m}/{numbers,vocab/a1..b2,examples/a1..b2,sentences,grammar,affixes,system}/。
- 錄製後自動進行「零重新編碼無損尾端靜音裁切」（保留 120ms 自然尾韻），在不改變音質下縮減近 30% 體積。
- 僅增量補錄缺檔，並清理不再需要的舊檔（保留 audio/gemini/ 示範音檔）。
"""
import asyncio
import json
import os
import sys

import edge_tts

from optimize_audio import trim_mp3_trailing_silence

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.path.join(ROOT, "web", "indonesian", "data", "audio_jobs.json")
AUDIO_DIR = os.path.join(ROOT, "web", "indonesian", "audio")
CONCURRENCY = int(os.environ.get("TTS_CONCURRENCY", "12"))


async def record_one(sem, voice_name, item, path, stats):
    text = item["t"]
    rate = item.get("r", "-6%")
    async with sem:
        for attempt in range(5):
            try:
                os.makedirs(os.path.dirname(path), exist_ok=True)
                tmp = path + ".part"
                await edge_tts.Communicate(text, voice_name, rate=rate).save(tmp)
                raw = open(tmp, "rb").read()
                if len(raw) < 600:
                    raise RuntimeError("MP3 過小，重試")
                trimmed = trim_mp3_trailing_silence(raw)
                with open(tmp, "wb") as fh:
                    fh.write(trimmed)
                os.replace(tmp, path)
                stats["ok"] += 1
                if stats["ok"] % 100 == 0:
                    print(f"  進度：{stats['ok']}/{stats['todo']} ...", flush=True)
                return
            except Exception as e:  # noqa: BLE001
                if attempt == 4:
                    stats["fail"].append((voice_name, text, str(e)[:120]))
                    return
                await asyncio.sleep(1.5 * (attempt + 1))


async def main():
    spec = json.load(open(DATA, encoding="utf-8"))
    voices = spec.get("voices") or {spec.get("voiceKey", "f"): spec["voiceName"]}
    jobs = spec["jobs"]
    os.makedirs(AUDIO_DIR, exist_ok=True)

    want = {}
    for vkey, vname in voices.items():
        for item in jobs:
            rel = item["f"].replace("/", os.sep)
            full = os.path.normpath(os.path.join(AUDIO_DIR, vkey, rel))
            want[full] = (vname, item)

    gemini_dir = os.path.normpath(os.path.join(AUDIO_DIR, "gemini"))
    removed = 0
    for root, dirs, files in os.walk(AUDIO_DIR, topdown=False):
        norm_root = os.path.normpath(root)
        if norm_root == gemini_dir or norm_root.startswith(gemini_dir + os.sep):
            continue
        for fn in files:
            fp = os.path.normpath(os.path.join(root, fn))
            if fn.endswith(".mp3") and fp not in want:
                os.remove(fp)
                removed += 1
        for d in dirs:
            dp = os.path.normpath(os.path.join(root, d))
            if dp == gemini_dir:
                continue
            if os.path.isdir(dp) and not os.listdir(dp):
                os.rmdir(dp)

    todo = [(full, vname, item) for full, (vname, item) in want.items() if not os.path.exists(full)]
    print(
        f"雙語音清單 {len(want)} 段（聲音 {', '.join(f'{k}={v}' for k, v in voices.items())}），"
        f"已有 {len(want) - len(todo)}，需錄 {len(todo)}，刪除舊檔 {removed}",
        flush=True,
    )

    stats = {"ok": 0, "todo": len(todo), "fail": []}
    sem = asyncio.Semaphore(CONCURRENCY)
    await asyncio.gather(*(record_one(sem, vname, item, full, stats) for full, vname, item in todo))
    print(f"錄製完成 {stats['ok']}，失敗 {len(stats['fail'])}", flush=True)
    for vn, t, e in stats["fail"][:20]:
        print("  失敗：", vn, t, e)

    if todo and stats["fail"]:
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
