"""Characterization tests for Clickety.

Runs the built index.html (python3 build.py first) in headless Chrome with a fake clock, a fake speech engine and a seeded
random number generator, plays scripted sessions, and collects what the app saved
(session text and picture-word statuses). Run with --record to save the reference copy,
or with no flag to compare against it.

    python3 tests/characterize.py [--record] [--page index.html]
"""
import asyncio, json, sys, os, datetime, functools, http.server, threading
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
REF = os.path.join(HERE, 'reference.json')
PORT = 8799

INIT = r"""
(()=>{
  // Seeded random numbers (mulberry32), in two streams. Random calls made while a trial is
  // being set up (words, card positions, photos, categories) and when a game starts use their
  // own stream, so decorative animations, whose timing depends on the real machine, cannot
  // shift which trials come up. Trial set-up is detected by the class change clearTrial()
  // makes at the start of nextTrial(); the window closes when that task finishes.
  const gen = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const trialRand = gen(12345), otherRand = gen(999);
  let inTrial = false;
  const rem = DOMTokenList.prototype.remove;
  DOMTokenList.prototype.remove = function (...a) {
    if (a.length >= 3 && a[0] === 'trialOn' && a[2] === 'cardsUp') { inTrial = true; queueMicrotask(() => { inTrial = false; }); }
    return rem.apply(this, a);
  };
  window.__trialMode = (v) => { inTrial = v; };
  Math.random = () => inTrial ? trialRand() : otherRand();
  // fake speech: starts 40 ms after speak(), ends after a length-based time
  const spoken = window.__spoken = [];
  let timers = [];
  const fake = { speaking:false, pending:false, onvoiceschanged:null,
    getVoices(){ return []; },
    speak(u){ spoken.push(u.text); this.speaking = true;
      timers.push(setTimeout(()=>{ u.onstart && u.onstart(); }, 40));
      timers.push(setTimeout(()=>{ this.speaking = false; u.onend && u.onend(); }, 240 + u.text.length * 30)); },
    cancel(){ timers.forEach(clearTimeout); timers = []; this.speaking = false; },
    pause(){}, resume(){} };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.__noBootGuide = true;
})();
"""

DRIVER = r"""
window.__drv = {
  tiles(){ return [...document.querySelectorAll('#tiles .tile')]; },
  state(){
    const t = this.tiles(); const end = !document.querySelector('#endScreen').hidden;
    const cat = !document.querySelector('#catBar').hidden && document.querySelector('#app').classList.contains('catOn');
    return { n: t.length, down: t.some(x => x.classList.contains('down')), end, cat,
      spoken: window.__spoken.length, last: window.__spoken[window.__spoken.length-1] || '' };
  },
  press(el){ el.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, isPrimary:true, cancelable:true})); },
  release(el){ el.dispatchEvent(new PointerEvent('pointerup', {bubbles:true, isPrimary:true})); },
  correctIndex(word){
    const t = this.tiles(), s = document.querySelector('#sample');
    if (!s.hidden) { const src = s.querySelector('img').getAttribute('src');
      return t.findIndex(x => x.querySelector('img') && x.querySelector('img').getAttribute('src') === src); }
    const i = t.findIndex(x => x.dataset.w === word || word.endsWith(' ' + x.dataset.w));
    if (i < 0) throw new Error('no card for "' + word + '" among ' + t.map(x => x.dataset.w));
    return i;
  },
  tapTile(i){ this.press(this.tiles()[i]); },
  wrongIndex(word){ const c = this.correctIndex(word); return c === 0 ? 1 : 0; },
};
"""

def settings(**kw):
    base = {"afterErr": "small", "freePlay": 0, "picMode": False, "picRatio": 3, "picPass": 2, "picSessions": 2,
            "picReinf": "mix", "music": False, "words": ["cat", "dog", "ball", "fish", "cup", "sun", "book", "car"],
            "perGame": 5, "maxTrials": 12, "choices": 3, "onWrong": "retry", "prefix": "", "textCase": "lower",
            "rate": 1, "voice": "", "sfx": False, "flip": True, "theme": "ocean", "mode": "words"}
    base.update(kw)
    return base

# Trial scripts. Letters per trial:
#  C correct after the word         W wrong, then correct          V two wrongs, then correct
#  E early tap (outside the 150 ms allowance), then correct
#  G early tap inside the allowance on the right card (counts as the response)
#  g early tap inside the allowance on a wrong card, then correct
#  X wrong only (for "go on to the next trial")
#  Categories: Y correct, N incorrect then correct, R incorrect, rewind, correct, T correct then rewind the trial and score again
SCENARIOS = [
    ("words, retry, small", settings(), [None], "CWEGgVCWCCCC"),
    ("words, show answer, full reward", settings(onWrong="show", afterErr="full"), [None], "WVCGgEWC"),
    ("words, move on, nothing", settings(onWrong="next", afterErr="none", perGame=4, maxTrials=10), [None], "XCXGgCEC"),
    ("words, play time with Go", settings(freePlay=5, perGame=3, prefix="Find"), [None], "CWCC"),
    ("picture matching with probes, 2 sessions", settings(picMode=True, mode="custom", picReinf="match", picRatio=2,
        picPass=2, picSessions=1, perGame=4, maxTrials=14, words=["cat", "dog", "ball"]), [None, None], "CWCXCGCWCCCCCC"),
    ("receptive ID", settings(picMode=True, mode="rid", picReinf="lr", picRatio=0, perGame=4), [None], "CWEgCC"),
    ("categories", settings(mode="cat", perGame=4, maxTrials=10), [None], "YNRTYNY"),
]

async def play(page, script, sessions):
    d = 'window.__drv'
    async def st(): return await page.evaluate(f'{d}.state()')
    async def run(ms): await page.clock.run_for(ms)
    i = 0
    for _ in sessions:
        btn = '#play' if i == 0 else '#again'
        await page.evaluate(f"__trialMode(true);document.querySelector('{btn}').click();__trialMode(false)")
        await run(300)
        guard = 0
        while True:
            guard += 1
            if guard > 60: raise RuntimeError('session did not end')
            s = await st()
            if s['end']: break
            a = script[i % len(script)]; i += 1
            if os.environ.get('CK_DEBUG'): print('  trial', i, a, s)
            if s['cat']:
                await cat_trial(page, a, run)
                await run(5000)
                continue
            if not s['n']:
                await run(1000); i -= 1; continue
            if s['down']:
                await page.evaluate(f'{d}.tapTile(0)')   # turn the cards over
            if a in 'Gg':
                await run(100)
                word = await page.evaluate(f'{d}.state().last')
                # the word has been sent to the speech engine at reveal; find the right card now
                idx = await page.evaluate(f'{d}.correctIndex({json.dumps(word)})') if a == 'G' else \
                    await page.evaluate(f'{d}.wrongIndex({json.dumps(word)})')
                await page.evaluate(f'{d}.tapTile({idx})')
                await run(900)
                if a == 'g':
                    word = (await st())['last']
                    await page.evaluate(f'{d}.tapTile({d}.correctIndex({json.dumps(word)}))')
            elif a == 'E':
                await run(50)
                word = (await st())['last']
                await page.evaluate(f'{d}.tapTile({d}.correctIndex({json.dumps(word)}))')
                await run(875)
                await page.evaluate(f'{d}.tapTile({d}.correctIndex({json.dumps(word)}))')
            else:
                # times are chosen so response times land mid-way between the 0.1 s steps the
                # session text rounds to; a few ms of scheduling jitter then cannot change them
                await run(925)
                word = (await st())['last']
                wrongs = {'C': 0, 'W': 1, 'V': 2, 'X': 1}[a]
                for _w in range(wrongs):
                    await page.evaluate(f'{d}.tapTile({d}.wrongIndex({json.dumps(word)}))')
                    await run(1500)
                if a != 'X':
                    await page.evaluate(f'{d}.tapTile({d}.correctIndex({json.dumps(word)}))')
            await run(4000)
            # play time: press Go! after 2 s if it is showing
            if await page.evaluate("!document.querySelector('#goNext').hidden"):
                await run(2000)
                await page.evaluate("document.querySelector('#goNext').click()")
                await run(1000)
        await run(15000)

async def cat_trial(page, a, run):
    async def hold(sel):
        await page.evaluate(f"window.__drv.press(document.querySelector('{sel}'))")
        await run(450)
        await page.evaluate(f"window.__drv.release(document.querySelector('{sel}'))")
        await run(200)
    if a == 'Y': await hold('#catYes')
    elif a == 'N': await hold('#catNo'); await run(800); await hold('#catYes')
    elif a == 'R': await hold('#catNo'); await hold('#catBack'); await hold('#catYes')
    elif a == 'T':
        await hold('#catYes'); await run(600); await hold('#catBack'); await run(800); await hold('#catNo'); await hold('#catYes')
    else: await hold('#catYes')

async def scenario(browser, name, S, sessions, script, page_file):
    ctx = await browser.new_context(viewport={'width': 1280, 'height': 800})
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    await page.clock.install(time=datetime.datetime(2026, 12, 19, 15, 0, 0))
    await page.add_init_script(INIT)
    await page.add_init_script(f"try{{localStorage.setItem('sharkSnack',{json.dumps(json.dumps(S))});localStorage.setItem('muted','1')}}catch(e){{}}")
    await page.goto(f'http://127.0.0.1:{PORT}/{page_file}')
    await page.clock.run_for(1500)
    await page.evaluate(DRIVER)
    await play(page, script, sessions)
    out = await page.evaluate("({sessions:JSON.parse(localStorage.getItem('sharkSnackSessions')||'[]').map(h=>({...h,id:undefined})),words:JSON.parse(localStorage.getItem('sharkSnackWords')||'null')})")
    await ctx.close()
    # only the first add_init_script runs once per load; settings are re-applied on reload, so run once
    return {'name': name, 'errors': errors, **out}

def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Q, directory=ROOT)
    
    http.server.ThreadingHTTPServer.allow_reuse_address = True
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

async def main():
    record = '--record' in sys.argv
    page_file = sys.argv[sys.argv.index('--page') + 1] if '--page' in sys.argv else 'index.html'
    srv = serve()
    results = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        sem = asyncio.Semaphore(3)
        async def one(sc):
            async with sem:
                r = await scenario(b, *sc, page_file)
                print(f"{r['name']}: {len(r['sessions'])} session(s) saved, {len(r['errors'])} page error(s)", flush=True)
                return r
        only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else ''
        results = await asyncio.gather(*[one(sc) for sc in SCENARIOS if only in sc[0]])
        await b.close()
    srv.shutdown()
    if record:
        if os.path.exists(REF) and '--only' in sys.argv:
            old = {f['name']: f for f in json.load(open(REF))}; old.update({r['name']: r for r in results}); results = list(old.values())
        json.dump(results, open(REF, 'w'), indent=1)
        print('reference saved:', REF)
        return
    ref = json.load(open(REF))
    # Response times are rounded to 0.1 s in the session text, and the headless browser adds a
    # few ms of scheduling jitter, so a time may land on either side of a rounding step. Times
    # may differ by at most 0.1 s; everything else must match exactly. (The scoring unit tests
    # check response time to the millisecond.)
    import re
    TIME = re.compile(r'(\d+\.\d)( ?s\b)')
    def times(t): return [float(x) for x, _ in TIME.findall(t)]
    # the time a session started may land on the next second
    CLOCK = re.compile(r'(\d+:\d+:)\d+( [AP]M)')
    def same_text(a, b):
        a, b = CLOCK.sub(r'\1xx\2', a), CLOCK.sub(r'\1xx\2', b)
        if TIME.sub('T', a) != TIME.sub('T', b): return False
        return all(abs(x - y) <= 0.1001 for x, y in zip(times(a), times(b)))
    def same(r, f):
        if r.keys() != f.keys(): return False
        for k in r:
            if k == 'sessions':
                if len(r[k]) != len(f[k]): return False
                for x, y in zip(r[k], f[k]):
                    if {**x, 'text': '', 'when': ''} != {**y, 'text': '', 'when': ''} or not same_text(x['when'], y['when']) or not same_text(x['text'], y['text']): return False
            elif r[k] != f[k]: return False
        return True
    bad = 0
    ref = {f['name']: f for f in ref}
    for r in results:
        f = ref[r['name']]
        if not same(r, f):
            bad += 1
            print('DIFFERENT:', r['name'])
            a = json.dumps(f, indent=1).splitlines(); c = json.dumps(r, indent=1).splitlines()
            import difflib
            print('\n'.join(list(difflib.unified_diff(a, c, 'reference', 'now', lineterm=''))[:60]))
    print('ALL SAME' if not bad else f'{bad} scenario(s) differ')
    sys.exit(1 if bad else 0)

asyncio.run(main())
