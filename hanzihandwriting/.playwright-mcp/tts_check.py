# 读音回归检查：插件浏览器里点读音按钮，应能通过有道 le=zh 播放真实普通话音频
import asyncio, json
from playwright.async_api import async_playwright

URL = "http://localhost:3000/"

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.connect_over_cdp("http://localhost:8222")
        ctx = browser.contexts[0]
        page = await ctx.new_page()
        try:
            await page.goto(URL, wait_until="load")
            await page.wait_for_timeout(800)
            await page.click("#soundBtn")
            await page.wait_for_timeout(3000)
            state = await page.evaluate("""() => {
              const as = [...document.querySelectorAll('audio')];
              return as.map(a => ({paused: a.paused, ct: a.currentTime, dur: a.duration,
                                    err: a.error ? a.error.code : null, src: a.src.slice(0, 55)}));
            }""")
            print("STATE:", json.dumps(state, ensure_ascii=False))
            ok = any(a["ct"] > 0.3 and not a["err"] and "youdao" in a["src"] for a in state)
            print("RESULT:", "PASS" if ok else "FAIL")
        finally:
            await page.close()

asyncio.run(main())