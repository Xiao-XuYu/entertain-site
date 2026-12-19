# 生成汉字"读音+含义"语音：python tools/gen_voice.py [--force] [字...]
# 朗读文本来自 scripts/voice-text.js（window.CHAR_VOICE），输出 voice/<字>.mp3
import asyncio
import json
import os
import sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEXT_JS = os.path.join(ROOT, "scripts", "voice-text.js")
OUT = os.path.join(ROOT, "voice")
VOICE = "zh-CN-XiaoyiNeural"
RATE = "-8%"
CONCURRENCY = 8


def load_texts():
    src = open(TEXT_JS, encoding="utf-8").read()
    body = src[src.index("{"): src.rindex("}") + 1]
    return json.loads(body)


async def gen_one(sem, ch, text, force):
    path = os.path.join(OUT, f"{ch}.mp3")
    if not force and os.path.exists(path) and os.path.getsize(path) > 500:
        return "skip"
    async with sem:
        tmp = path + ".part"
        for attempt in range(3):
            try:
                await edge_tts.Communicate(text, VOICE, rate=RATE).save(tmp)
                if os.path.getsize(tmp) > 500:
                    os.replace(tmp, path)
                    return "ok"
            except Exception as e:
                err = e
                await asyncio.sleep(1 + attempt)
        return f"FAIL {ch}: {err}"


async def main():
    args = sys.argv[1:]
    force = "--force" in args
    only = [a for a in args if not a.startswith("--")]
    texts = load_texts()
    if only:
        missing = [c for c in only if c not in texts]
        if missing:
            sys.exit(f"voice-text.js 中没有: {''.join(missing)}")
        texts = {c: texts[c] for c in only}
    os.makedirs(OUT, exist_ok=True)
    sem = asyncio.Semaphore(CONCURRENCY)
    results = await asyncio.gather(*(gen_one(sem, c, t, force) for c, t in texts.items()))
    ok = results.count("ok")
    skip = results.count("skip")
    fails = [r for r in results if r.startswith("FAIL")]
    print(f"generated={ok} skipped={skip} failed={len(fails)} total={len(texts)}")
    for f in fails:
        print(f)
    if fails:
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
