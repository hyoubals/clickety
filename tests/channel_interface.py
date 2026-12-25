"""What channels put into a game, checked through the page.

- Ocean: one friend swims in per first-try correct answer, and a tap on a friend is
  counted in the session's scene taps.
- Dino: the session data says what the dino built.
- Ending previews with no game in progress work (they start a stand-in game).

    python3 build.py && python3 tests/channel_interface.py [--page index.html]

Needs: playwright (python) and google-chrome.
"""
import asyncio, datetime, json, os, re, sys, tempfile
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = sys.argv[sys.argv.index('--page') + 1] if '--page' in sys.argv else 'index.html'
HOOK = "window.__t={G:()=>G,openSettings:()=>openSettings()};\n"
FAKE_SPEECH = r"""
(()=>{
  let timers = [];
  const fake = { speaking:false, pending:false, onvoiceschanged:null, getVoices(){ return []; },
    speak(u){ this.speaking = true;
      timers.push(setTimeout(()=>{ u.onstart && u.onstart(); }, 40));
      timers.push(setTimeout(()=>{ this.speaking = false; u.onend && u.onend(); }, 240 + u.text.length * 30)); },
    cancel(){ timers.forEach(clearTimeout); timers = []; this.speaking = false; }, pause(){}, resume(){} };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.__noBootGuide = true;
})();
"""

def page_file():
    src = open(os.path.join(ROOT, PAGE)).read()
    boot = re.compile(r'function boot\s*\(data\)\s*\{')
    assert len(boot.findall(src)) == 1
    path = os.path.join(tempfile.gettempdir(), 'clickety_channels.html')
    open(path, 'w').write(boot.sub(lambda m: HOOK + m.group(0), src))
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

async def open_page(browser, S):
    ctx = await browser.new_context(viewport={'width': 1280, 'height': 800})
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    await page.clock.install(time=datetime.datetime(2026, 12, 19, 15, 0, 0))
    await page.add_init_script(FAKE_SPEECH)
    await page.add_init_script(f"localStorage.setItem('sharkSnack',{json.dumps(json.dumps(S))});localStorage.setItem('muted','1')")
    await page.goto(URL)
    await page.clock.run_for(1500)
    return ctx, page, errors

async def answer(page, right=True):
    await page.evaluate("window.__t.G().cur.down && document.querySelector('#tiles .tile').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true}))")
    await page.clock.run_for(1200)
    await page.evaluate(f"""(()=>{{const t=[...document.querySelectorAll('#tiles .tile')],w=window.__t.G().cur.word;
      const i=t.findIndex(x=>x.dataset.w===w);t[{'i' if right else '(i===0?1:0)'}].dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true,isPrimary:true}}))}})()""")

async def case_ocean(browser):
    print('[ocean: friends arrive with correct answers; taps on them are counted]')
    ctx, page, errors = await open_page(browser, settings(perGame=3))
    await page.evaluate("document.querySelector('#play').click()")
    await page.clock.run_for(600)
    counts = []
    for right in (True, False, True):
        await answer(page, right)
        if not right:
            await page.clock.run_for(1500)
            await answer(page, True)
        await page.clock.run_for(4500)
        counts.append(await page.evaluate("document.querySelectorAll('#buddies .buddy').length"))
    check(counts == [1, 1, 2], f'one friend per first-try correct answer (after each trial: {counts})')
    name = await page.evaluate("""(()=>{const b=document.querySelector('#buddies .buddy');
      b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true}));return b.getAttribute('aria-label')})()""")
    taps = await page.evaluate("window.__t.G().taps")
    check(taps.get(name) == 1, f'the tap on "{name}" is counted ({taps})')
    check(not errors, f'no page errors {errors}')
    await ctx.close()

async def case_dino(browser):
    print('[dino: the session data says what the dino built]')
    ctx, page, errors = await open_page(browser, settings(perGame=2, theme='dino'))
    await page.evaluate("document.querySelector('#play').click()")
    await page.clock.run_for(600)
    for _ in range(2):
        await answer(page, True)
        await page.clock.run_for(4500)
    await page.clock.run_for(18000)
    text = await page.evaluate("(JSON.parse(localStorage.getItem('sharkSnackSessions')||'[]')[0]||{}).text||''")
    line = next((l for l in text.splitlines() if l.startswith('Dino built:')), '')
    check(bool(line), f'the session data has a "Dino built" line ({line!r})')
    check(not errors, f'no page errors {errors}')
    await ctx.close()

async def case_preview(browser):
    print('[ending previews with no game in progress]')
    for theme in ('ocean', 'race', 'dino'):
        ctx, page, errors = await open_page(browser, settings(theme=theme))
        await page.evaluate("window.__t.openSettings()")
        await page.evaluate("document.querySelector('#endPreview [data-end]').click()")
        await page.clock.run_for(18000)
        shown = await page.evaluate("!document.querySelector('#endScreen').hidden")
        check(shown and not errors, f'{theme}: an ending preview plays to the end screen, no page errors {errors}')
        await ctx.close()

async def main():
    global URL
    URL = page_file()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for case in (case_ocean, case_dino, case_preview):
            await case(b)
        await b.close()
    print('ALL PASSED' if not fails else f'{len(fails)} FAILED')
    sys.exit(1 if fails else 0)

asyncio.run(main())
