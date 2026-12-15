#!/usr/bin/env python3
"""使用微軟標準印尼語神經語音（id-ID-GadisNeural）預錄所有單字、例句、文法與詞綴音檔。

特色：
- 單字與短詞（<=3詞）使用 rate="-8%" 清晰咬字；句子使用 rate="-4%" 自然雅加達腔調。
- 只補錄缺少的音檔（以 SHA-1 16 碼命名），並清理不再需要的舊檔。
- 同時把 36 個數字基本詞打包成輕量 audio/nums.json，供 1–1,000,000 動態數字流暢組裝發音。
"""
import asyncio
import base64
import json
import os
import sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.path.join(ROOT, "web", "indonesian", "data", "audio_jobs.json")
CLIPS = os.path.join(ROOT, "web", "indonesian", "audio", "clips")
NUMS_OUT = os.path.join(ROOT, "web", "indonesian", "audio", "nums.json")
CONCURRENCY = int(os.environ.get("TTS_CONCURRENCY", "10"))


async def record_one(sem, voice_name, item, path, stats):
    text = item["t"]
    rate = item.get("r", "-6%")
    async with sem:
        for attempt in range(5):
            try:
                tmp = path + ".part"
                await edge_tts.Communicate(text, voice_name, rate=rate).save(tmp)
                if os.path.getsize(tmp) < 600:
                    raise RuntimeError("MP3 過小，重試")
                os.replace(tmp, path)
                stats["ok"] += 1
                if stats["ok"] % 100 == 0:
                    print(f"  進度：{stats['ok']}/{stats['todo']} ...", flush=True)
                return
            except Exception as e:  # noqa: BLE001
                if attempt == 4:
                    stats["fail"].append((text, str(e)[:120]))
                    return
                await asyncio.sleep(1.5 * (attempt + 1))


async def main():
    spec = json.load(open(DATA, encoding="utf-8"))
    voice_name = spec["voiceName"]
    jobs = spec["jobs"]
    num_blocks = set(spec.get("numBlocks", []))
    os.makedirs(CLIPS, exist_ok=True)

    want = {item["h"] + ".mp3": item for item in jobs}
    removed = 0
    for f in os.listdir(CLIPS):
        if f.endswith(".mp3") and f not in want:
            os.remove(os.path.join(CLIPS, f))
            removed += 1

    todo = [(fname, item) for fname, item in want.items() if not os.path.exists(os.path.join(CLIPS, fname))]
    print(f"清單 {len(want)} 段（聲音 {voice_name}），已有 {len(want) - len(todo)}，需錄 {len(todo)}，刪除舊檔 {removed}", flush=True)

    stats = {"ok": 0, "todo": len(todo), "fail": []}
    sem = asyncio.Semaphore(CONCURRENCY)
    await asyncio.gather(*(record_one(sem, voice_name, item, os.path.join(CLIPS, fname), stats) for fname, item in todo))
    print(f"錄製完成 {stats['ok']}，失敗 {len(stats['fail'])}", flush=True)
    for t, e in stats["fail"][:20]:
        print("  失敗：", t, e)

    # 打包 36 個數字基礎音檔至輕量 nums.json，供動態 1–1,000,000 數字聽力零延遲組裝播放
    nums_pack = {}
    for item in jobs:
        if item["t"] in num_blocks:
            fp = os.path.join(CLIPS, item["h"] + ".mp3")
            if os.path.exists(fp):
                with open(fp, "rb") as fh:
                    nums_pack[item["t"]] = base64.b64encode(fh.read()).decode("ascii")
    with open(NUMS_OUT, "w", encoding="utf-8") as fh:
        json.dump(nums_pack, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"已產生 nums.json：{len(nums_pack)}/{len(num_blocks)} 個數字積木", flush=True)

    if todo and stats["ok"] == 0:
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
