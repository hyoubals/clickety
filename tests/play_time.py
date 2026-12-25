"""Poke every channel all over during play time, then make sure the game carries on as if nothing happened.

Play time is the learner's: whatever he taps, drags or holds must not raise an error, change the score, add or
lose a trial, or leave anything flying about once the next trial starts.

    python3 tests/play_time.py             every channel
    python3 tests/play_time.py garden      just one
"""
import asyncio, random, sys
import smoke
from playwright.async_api import async_playwright

SIZES = [(1180, 820), (1067, 520), (390, 844)]  # iPad, small Samsung tablet, phone


async def answer(pg):
    await smoke.wait_ready(pg, 20000)
    w = await pg.evaluate('__t.G().cur.word')
    had = await pg.evaluate("document.querySelectorAll('.pip.done').length")
    await pg.click(f'#tiles .tile[data-w="{w}"]')
    await pg.wait_for_function('__t.G().cur&&__t.G().cur.done', timeout=3000)
    got = await pg.evaluate("[document.querySelectorAll('.pip.done').length,__t.G().good]")
    smoke.check(got[0] == got[1] == had + 1, f'the token lands with the answer, not after it {got}')
    await pg.wait_for_function('__t.G().free||!document.getElementById("endScreen").hidden', timeout=30000)


async def poke(pg, rnd, W, H, n):
    """n random taps, drags and holds over the scene, keeping clear of the Go button and the top bar"""
    go = await pg.evaluate("(()=>{const r=document.getElementById('goNext').getBoundingClientRect();return [r.left-8,r.top-8,r.right+8,r.bottom+8]})()")

    top = await pg.evaluate("document.querySelector('.scene').getBoundingClientRect().top") + 40

    def spot():
        while True:
            x, y = rnd.uniform(4, W - 4), rnd.uniform(top, H - 6)
            if not (go[0] < x < go[2] and go[1] < y < go[3]):
                return x, y

    for _ in range(n):
        kind = rnd.random()
        x, y = spot()
        await pg.mouse.move(x, y)
        await pg.mouse.down()
        if kind < 0.35:
            for _ in range(rnd.randint(2, 6)):
                await pg.mouse.move(*spot(), steps=3)
        elif kind < 0.5:
            await pg.wait_for_timeout(rnd.randint(200, 700))
        await pg.mouse.up()
        await pg.wait_for_timeout(rnd.randint(20, 160))


STATE = "(()=>{const g=__t.G();return JSON.stringify([g.good,g.trials.length,g.i])})()"


async def main():
    only = [a for a in sys.argv[1:] if not a.startswith('-')]
    url = smoke.build()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await smoke.fresh(b, url, 'ocean')
        channels = [c for c in await pg.evaluate('__t.order()') if not only or c in only]
        await pg.close()
        for ch in channels:
            for k, (W, H) in enumerate(SIZES):
                print(f'[{ch}] {W}x{H}')
                rnd = random.Random(f'{ch}{k}')
                pg = await smoke.fresh(b, url, ch, W=W, H=H)
                await pg.evaluate("c=>localStorage.setItem('sharkSnack',JSON.stringify({theme:c,freePlay:60,perGame:3,flip:false}))", ch)
                await pg.reload()
                await pg.wait_for_timeout(400)
                await pg.click('#play')
                for trial in range(2):
                    await answer(pg)
                    before = await pg.evaluate(STATE)
                    await poke(pg, rnd, W, H, 30)
                    smoke.check(await pg.evaluate(STATE) == before, f'poking about leaves the score and the trials alone ({before})')
                    # start the next trial in the middle of a drag, with things still in the air
                    await poke(pg, rnd, W, H, 3)
                    await pg.mouse.move(W * 0.3, H * 0.5)
                    await pg.mouse.down()
                    await pg.evaluate("document.getElementById('goNext').click()")
                    await pg.mouse.move(W * 0.6, H * 0.4, steps=4)
                    await pg.mouse.up()
                    smoke.check(await smoke.wait_ready(pg, 20000), 'the next trial starts and takes answers')
                await answer(pg)
                smoke.check(await pg.evaluate('__t.G().good') == 3, 'all three right answers count')
                await pg.wait_for_function('!document.getElementById("endScreen").hidden', timeout=45000)
                smoke.check(not pg.errs, f'no page errors {pg.errs}')
                await pg.close()
        await b.close()
    if smoke.fails:
        print(f'{len(smoke.fails)} FAILED')
        sys.exit(1)
    print('ALL PASSED')


if __name__ == '__main__':
    asyncio.run(main())
