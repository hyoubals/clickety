"""Leftover timers from a finished game must not act on the next one.

Three timers move a game on after a pause: after a wrong card with "go on to the next
trial", after a probe, and before the end screen. If a new game starts during that pause,
the old timer must do nothing. Each case below starts a new game during the pause and
checks that the new game is still on its first trial, with no end screen over it.

    python3 build.py && python3 tests/stale_timers.py

Needs: playwright (python) and google-chrome.
"""
import asyncio, datetime, json, os, sys, tempfile
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOOK = "window.__t={G:()=>G};\n"
FAKE_SPEECH = r"""
(()=>{
  let timers = [];
  const fake = { speaking:false, pending:false, onvoiceschanged:null, getVoices(){ return []; },
    speak(u){ (window.__spoken = window.__spoken || []).push(u.text); this.speaking = true;
      timers.push(setTimeout(()=>{ u.onstart && u.onstart(); }, 40));
      timers.push(setTimeout(()=>{ this.speaking = false; u.onend && u.onend(); }, 240 + u.text.length * 30)); },
    cancel(){ timers.forEach(clearTimeout); timers = []; this.speaking = false; }, pause(){}, resume(){} };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.__noBootGuide = true;
})();
"""

def page_file():
    src = open(os.path.join(ROOT, 'index.html')).read()
    import re
    BOOT = re.compile(r'function boot\s*\(data\)\s*\{')
    assert len(BOOT.findall(src)) == 1
    path = os.path.join(tempfile.gettempdir(), 'clickety_stale.html')
    open(path, 'w').write(BOOT.sub(lambda m: HOOK + m.group(0), src))
    return 'file://' + path

def settings(**kw):
    s = {"afterErr": "small", "freePlay": 0, "picMode": False, "music": False, "sfx": False, "flip": True,
         "words": ["cat", "dog", "ball", "fish", "cup"], "perGame": 3, "maxTrials": 10, "choices": 3,
         "onWrong": "retry", "prefix": "", "textCase": "lower", "rate": 1, "voice": "", "theme": "ocean", "mode": "words"}
    s.update(kw)
    return s

fails = []
def check(cond, msg):
    print(('  ok   ' if cond else '  FAIL ') + msg)
    if not cond: fails.append(msg)

async def open_game(browser, S):
    ctx = await browser.new_context(viewport={'width': 1280, 'height': 800})
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    await page.clock.install(time=datetime.datetime(2026, 12, 19, 15, 0, 0))
    await page.add_init_script(FAKE_SPEECH)
    await page.add_init_script(f"localStorage.setItem('sharkSnack',{json.dumps(json.dumps(S))});localStorage.setItem('muted','1')")
    await page.goto(URL)
    await page.clock.run_for(1500)
    await page.evaluate("document.querySelector('#play').click()")
    await page.clock.run_for(600)
    return ctx, page, errors

# Turn the cards over, wait for the word, and return the right and a wrong card's index.
async def show_cards(page):
    await page.evaluate("window.__t.G().cur.down && document.querySelector('#tiles .tile').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true}))")
    await page.clock.run_for(1200)
    return await page.evaluate("""(()=>{const t=[...document.querySelectorAll('#tiles .tile')],c=window.__t.G().cur;
      const s=document.querySelector('#sample'),src=!s.hidden&&s.querySelector('img').getAttribute('src');
      const right=t.findIndex(x=>src?x.querySelector('img').getAttribute('src')===src:x.dataset.w===c.word);
      return {right,wrong:right===0?1:0,probe:!!c.probe}})()""")

async def tap(page, i):
    await page.evaluate(f"document.querySelectorAll('#tiles .tile')[{i}].dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true,isPrimary:true}}))")

async def new_game_now(page):
    # Play again: the same handler the end screen's button uses
    await page.evaluate("document.querySelector('#again').click()")

async def fresh(page):
    return await page.evaluate("({i:window.__t.G().i,trials:window.__t.G().trials.length,cur:!!window.__t.G().cur,end:!document.querySelector('#endScreen').hidden})")

async def case_move_on(browser):
    print('[after a wrong card, "go on to the next trial"]')
    ctx, page, errors = await open_game(browser, settings(onWrong='next'))
    cards = await show_cards(page)
    await tap(page, cards['wrong'])
    await page.clock.run_for(300)
    await new_game_now(page)
    await page.clock.run_for(3000)
    s = await fresh(page)
    check(s['i'] == 0 and s['trials'] == 0 and s['cur'], f'the new game is still on its first trial ({s})')
    check(not errors, f'no page errors {errors}')
    await ctx.close()

async def case_probe(browser):
    print('[after a probe]')
    S = settings(picMode=True, mode='custom', picReinf='match', picRatio=2, words=['cat', 'dog', 'ball'])
    ctx, page, errors = await open_game(browser, S)
    for _ in range(8):   # play matching trials until a probe comes up
        cards = await show_cards(page)
        if cards['probe']: break
        await tap(page, cards['right'])
        await page.clock.run_for(4500)
    check(cards['probe'], 'a probe trial came up')
    await tap(page, cards['right'])
    await page.clock.run_for(300)
    await new_game_now(page)
    await page.clock.run_for(3000)
    s = await fresh(page)
    check(s['i'] == 0 and s['trials'] == 0 and s['cur'], f'the new game is still on its first trial ({s})')
    check(not errors, f'no page errors {errors}')
    await ctx.close()

async def case_end_screen(browser):
    print('[the end screen of a game that was replaced]')
    ctx, page, errors = await open_game(browser, settings(perGame=1))
    cards = await show_cards(page)
    await tap(page, cards['right'])
    await page.clock.run_for(3500)       # reward, then finish: the channel's ending is playing
    ending = await page.evaluate("document.querySelector('#endScreen').hidden && !window.__t.G().cur")
    check(ending, 'the ending is playing, end screen not up yet')
    await new_game_now(page)
    await page.clock.run_for(12000)
    s = await fresh(page)
    check(not s['end'], f'no end screen over the new game ({s})')
    check(not errors, f'no page errors {errors}')
    await ctx.close()

async def main():
    global URL
    URL = page_file()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for case in (case_move_on, case_probe, case_end_screen):
            await case(b)
        await b.close()
    print('ALL PASSED' if not fails else f'{len(fails)} FAILED')
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    asyncio.run(main())
