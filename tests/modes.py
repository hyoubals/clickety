"""Learning modes: each one can be added or withdrawn on its own, and Counting does what it should.

- builds the page with every mode, with each mode taken out, and with each mode alone. In each:
  Quick start lists exactly those modes, a saved choice of a withdrawn mode does no harm, and
  every mode plays a trial with an error and a trial without, ends, and saves its session.
- All settings: the mode menu and each mode's own settings are saved and come back.
- Counting: the number of things, the cards, the counting along, the data.

    python3 tests/modes.py          (about 5 minutes; builds its own pages from src/)

Needs: playwright (python) and google-chrome.
"""
import asyncio, collections, datetime, json, os, re, sys, tempfile
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT); sys.path.insert(0, os.path.join(ROOT, 'tests'))
import build
from stale_timers import FAKE_SPEECH

HOOK = ("window.__t={G:()=>G,S:()=>S,modes:()=>MODE_ORDER.map(id=>({id,quick:MODES[id].quick!==false,name:MODES[id].name})),"
        "opts:id=>MODES[id].options||[],openSettings:()=>openSettings(),spoken:()=>window.__spoken||[],"
        "pool:(...a)=>countPool(...a),draw:(max,n)=>{const was=G,out=[];G={count:{},mode:MODES.count};S.countMax=max;"
        "for(let i=0;i<n;i++){const t=MODES.count.trial();out.push([+t.word,t.thing,t.pool.map(Number),t.places.map(r=>r.length),t.text])}G=was;return out}};\n")
fails = []
def check(cond, msg, quiet=False):
    if not (cond and quiet): print(('  ok   ' if cond else '  FAIL ') + msg, flush=True)
    if not cond: fails.append(msg)

def page_file(name, modes=None):
    path = os.path.join(tempfile.gettempdir(), f'clickety_modes_{name}.html')
    build.build(modes=modes, out_file=path)
    src = open(path).read()
    boot = re.compile(r'function boot\s*\(data\)\s*\{')
    assert len(boot.findall(src)) == 1
    hook = HOOK if modes is None or 'count' in modes else re.sub(r'"?pool:.*$', '};\n', HOOK, flags=re.S)
    open(path, 'w').write(boot.sub(lambda m: hook + m.group(0), src))
    return 'file://' + path

async def open_page(b, url, saved=None, W=1067, H=520):
    ctx = await b.new_context(viewport={'width': W, 'height': H}); pg = await ctx.new_page(); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    pg.on('console', lambda m: pg.errs.append(m.text) if m.type == 'error' and 'trial choice' in m.text else None)
    await pg.clock.install(time=datetime.datetime(2026, 12, 30, 15, 0, 0))
    await pg.add_init_script(FAKE_SPEECH.replace('window.__noBootGuide = true;', ''))
    s = {'freePlay': 0, 'music': False, 'sfx': False, 'theme': 'ocean', **(saved or {})}
    await pg.add_init_script(f"if(!localStorage.sharkSnack)localStorage.setItem('sharkSnack',{json.dumps(json.dumps(s))});localStorage.setItem('muted','1')")
    await pg.goto(url); await pg.clock.run_for(800)
    return pg

ev = lambda pg, js: pg.evaluate(js)
async def tap(pg, js_find): await ev(pg, f"({js_find}).click()")
RIGHT = "[...document.querySelectorAll('#tiles .tile')].find(x=>x.dataset.w===__t.G().cur.word)"
WRONG = "[...document.querySelectorAll('#tiles .tile')].find(x=>x.dataset.w!==__t.G().cur.word)"
async def hold(pg, sel):
    await ev(pg, f"document.querySelector('{sel}').dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true}}))")
    await pg.clock.run_for(450)
    await ev(pg, f"document.querySelector('{sel}').dispatchEvent(new PointerEvent('pointerup',{{bubbles:true}}))")

async def quick_play(pg, mode):
    """Quick start: pick the mode, go, and press Play."""
    await ev(pg, "document.querySelector('#startQuick').click()")
    await ev(pg, f"document.querySelector('.qMode[data-mode=\"{mode}\"]').click()")
    await ev(pg, "document.querySelector('#qGo').click()"); await pg.clock.run_for(300)
    await ev(pg, "document.querySelector('.gCard[data-ch=\"ocean\"]').click()"); await pg.clock.run_for(600)
    await ev(pg, "document.querySelector('#play').click()"); await pg.clock.run_for(700)

async def play_game(pg, trials=6):
    """First trial: an error, then right. After that, right every time, until the game ends."""
    for i in range(trials):
        if await ev(pg, "!__t.G().cur"): break
        if await ev(pg, "!!__t.G().mode.noCards"):
            if i == 0: await hold(pg, '#catNo'); await pg.clock.run_for(600)
            await hold(pg, '#catYes')
        else:
            await tap(pg, "document.querySelector('#tiles .tile')"); await pg.clock.run_for(1500)
            probe = await ev(pg, "!!__t.G().cur.probe")
            if i == 0 and not probe:
                await tap(pg, WRONG); await pg.clock.run_for(12000)
            await tap(pg, RIGHT)
        await pg.clock.run_for(4500)
    await pg.clock.run_for(20000)

async def variants(b):
    every = build.mode_ids()
    sets = [('all', every)] + [(f'without_{m}', [x for x in every if x != m]) for m in every] + [(f'only_{m}', [m]) for m in every]
    for name, modes in sets:
        print(f'\n[{name.replace("_", " ")}]')
        url = page_file(name, modes)
        gone = next((m for m in every if m not in modes), None)
        # as if the tablet had last used a mode that is no longer there
        pg = await open_page(b, url, {'mode': gone, 'perGame': 2} if gone else {'perGame': 2})
        listed = await ev(pg, "[...document.querySelectorAll('#qModes .qMode')].map(x=>x.dataset.mode)")
        quick = [m['id'] for m in await ev(pg, "__t.modes()") if m['quick']]
        check(listed == quick == [m for m in modes if m != 'custom'], f'Quick start lists {listed}')
        if gone:
            check(await ev(pg, "!document.querySelector('#qModes .on')"), f'"{gone}" was the saved mode: nothing is picked, he has to choose')
            await ev(pg, "document.querySelector('#quick').hidden=true;document.querySelector('#play').click()"); await pg.clock.run_for(700)
            check(await ev(pg, "!!__t.G()&&!!__t.G().cur"), f'Play still starts a game ({await ev(pg, "__t.G()&&__t.G().mode.id")})')
        check(not pg.errs, f'no page errors {pg.errs[:2]}', quiet=True)
        await pg.context.close()
        for m in quick if name == 'all' or len(modes) == 1 else []:
            pg = await open_page(b, url, {'perGame': 2})
            await quick_play(pg, m); await play_game(pg)
            h = await ev(pg, "JSON.parse(localStorage.getItem('sharkSnackSessions')||'[]')")
            check(await ev(pg, "!document.querySelector('#endScreen').hidden") and len(h) == 1 and h[0]['ok'] == 2 and h[0]['n'] == 3 and 'undefined' not in h[0]['text'],
                  f'{m}: an error, then 2 right answers; the game ends and is saved as "{h[0]["mode"] if h else None}"')
            check(await ev(pg, "document.querySelector('#catBar')?document.querySelector('#catBar').hidden:true"), f'{m}: nothing of the mode is left on the end screen', quiet=True)
            check(not pg.errs, f'{m}: no page errors {pg.errs[:2]}', quiet=True)
            await pg.context.close()

async def settings(b, url):
    print('\n[all settings] the mode menu and each mode\'s own settings')
    pg = await open_page(b, url, {'mode': 'words', 'catFade': 40})
    modes = await ev(pg, "__t.modes()")
    for m in [x['id'] for x in modes]:
        await ev(pg, f"__t.openSettings();document.querySelector('#setMode').value='{m}';document.querySelector('#setMode').dispatchEvent(new Event('change'))")
        opts = await ev(pg, f"__t.opts('{m}').map(o=>[o.key,o.values.map(v=>v[0])])")
        shown = await ev(pg, "[...document.querySelectorAll('#setModeOpts select')].map(s=>s.dataset.k)")
        check(shown == [k for k, _ in opts], f'{m}: its settings are shown {shown}')
        for k, vals in opts: await ev(pg, f"document.querySelector('#mo-{k}').value={json.dumps(str(vals[-1]))}")
        await ev(pg, "document.querySelector('#setForm').requestSubmit()"); await pg.clock.run_for(200)
        # what was written to the tablet, opened as a new visit (headless Chrome can reload before its storage has settled)
        kept = json.loads(await ev(pg, "localStorage.getItem('sharkSnack')"))
        errs = pg.errs; await pg.context.close()
        check(not errs, f'{m}: no page errors {errs[:2]}', quiet=True)
        pg = await open_page(b, url, kept)
        S = await ev(pg, "__t.S()")
        check(S['mode'] == m and all(S[k] == vals[-1] for k, vals in opts), f'{m}: saved, and still there after a restart')
    check((await ev(pg, "__t.S()"))['catFade'] == 40, 'saving settings leaves the Categories grid fade alone')
    check(not pg.errs, f'no page errors {pg.errs[:2]}')
    await pg.context.close()

async def counting(b, url):
    print('\n[counting] what it asks')
    pg = await open_page(b, url, {'mode': 'count', 'perGame': 4, 'countMax': 5, 'choices': 3})
    for mx in (3, 5, 10):
        t = await ev(pg, f"__t.draw({mx},3000)")
        by = collections.Counter(x[0] for x in t)
        check(set(by) == set(range(1, mx + 1)) and max(by.values()) - min(by.values()) <= 1, f'1 to {mx}: every number comes up equally often')
        check(all(a[0] != c[0] for a, c in zip(t, t[1:])), f'1 to {mx}: never the same number twice in a row', quiet=True)
        check(all(sum(x[3]) == x[0] and x[0] in x[2] and all(1 <= p <= mx for p in x[2]) and len(set(x[2])) == len(x[2]) for x in t),
              f'1 to {mx}: the right number of things, and the right number is always among the cards', quiet=True)
    mid = [x for x in t if 4 <= x[0] <= 7]   # away from the ends of the range
    rank = collections.Counter(sorted(x[2]).index(x[0]) for x in mid)
    check(max(rank.values()) < 1.35 * min(rank.values()), f'the right number is no more often the middle one ({dict(sorted(rank.items()))})')
    ones = [x[1] for x in t if x[0] == 1]; more = [x[1] for x in t if x[0] > 1]
    check('apple' in ones and 'apples' in more and 'apples' not in ones, 'one apple, two apples')
    check(any(x[4] == 'How many blocks?' for x in t) and any(x[1].startswith('red ') for x in t), 'asks "How many blocks?"; colours are in the data, not in the question')

    print('\n[counting] on screen')
    await ev(pg, "__t.S().countMax=5;document.querySelector('#quick').hidden=true;document.querySelector('#play').click()"); await pg.clock.run_for(700)
    sizes = set(); n_ok = True
    check(await ev(pg, "document.querySelector('#sample').classList.contains('covered')&&getComputedStyle(document.querySelector('.countThings')).visibility==='hidden'"), 'the things are face down until he taps a card')
    await tap(pg, "document.querySelector('#tiles .tile')"); await pg.clock.run_for(1500)
    word = int(await ev(pg, "__t.G().cur.word"))
    check(await ev(pg, "document.querySelectorAll('#sample i svg').length") == word, f'shows {word} of them')
    check((await ev(pg, "__t.spoken().at(-1)")).startswith('How many '), f'asks {await ev(pg, "__t.spoken().at(-1)")!r}')
    check(await ev(pg, "(()=>{const s=document.querySelector('.countCard').getBoundingClientRect(),t=document.querySelector('#tiles').getBoundingClientRect();return s.top>0&&s.bottom<=t.top&&t.bottom<=innerHeight})()"), 'the things and the number cards fit on a small tablet')
    k0 = await ev(pg, "__t.spoken().length")
    await tap(pg, WRONG); await pg.clock.run_for(900)
    await tap(pg, RIGHT); await pg.clock.run_for(50)
    check(await ev(pg, "__t.G().cur.attempts") == 1, 'taps while it counts along are not scored')
    await pg.clock.run_for(9000)
    said = (await ev(pg, "__t.spoken()"))[k0:]
    names = 'one two three four five'.split()
    check(said[:-1] == names[:word] and said[-1].startswith('How many'), f'after an error it counts along, then asks again: {said}')
    check(await ev(pg, f"({RIGHT}).classList.contains('hint')"), 'then the right number is highlighted')
    await tap(pg, RIGHT); await pg.clock.run_for(2500)
    check(await ev(pg, "__t.G().good===0&&__t.G().trials.length===1&&__t.G().trials[0].corrected===2&&__t.G().trials[0].prompted"), 'right after help: no star, recorded as corrected with the answer shown')
    for _ in range(8):
        if await ev(pg, "!__t.G().cur"): break
        r = await ev(pg, "(()=>{const r=document.querySelector('.countCard').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()"); sizes.add(tuple(r))
        await tap(pg, "document.querySelector('#tiles .tile')"); await pg.clock.run_for(1500)
        n_ok = n_ok and await ev(pg, "document.querySelectorAll('#sample i svg').length===+__t.G().cur.word")
        await tap(pg, RIGHT); await pg.clock.run_for(4500)
    check(n_ok and len(sizes) == 1, f'the card is the same size for every number {sizes}')
    await pg.clock.run_for(20000)
    txt = await ev(pg, "__t.G().text")
    check('Mode: Counting' in txt and 'by number' in txt and re.search(r'^1\. Counting: "\d [a-z ]+" \| choices: \d, \d, \d', txt, re.M), 'the session data has the numbers, the things and the choices')
    print('    ' + '\n    '.join(l for l in txt.split('\n') if re.match(r'Trial types|Counting|Right on|Errors|1\. ', l)))
    check(not pg.errs, f'no page errors {pg.errs[:2]}')
    await pg.context.close()

    print('\n[counting] with "go on to the next trial" it does not stop to count along')
    pg = await open_page(b, url, {'mode': 'count', 'onWrong': 'next', 'flip': False})
    await ev(pg, "document.querySelector('#quick').hidden=true;document.querySelector('#play').click()"); await pg.clock.run_for(2500)
    check(await ev(pg, "getComputedStyle(document.querySelector('.countThings')).visibility==='visible'"), 'cards not face down: the things show right away')
    await tap(pg, WRONG); await pg.clock.run_for(2500)
    check(await ev(pg, "__t.G().trials.length===1&&__t.G().i===1") and not await ev(pg, "__t.spoken().some(x=>x==='one')"), 'the next trial starts')
    check(not pg.errs, f'no page errors {pg.errs[:2]}')
    await pg.context.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        url = page_file('full')
        await counting(b, url)
        await settings(b, url)
        await variants(b)
        await b.close()
    print('\n' + ('ALL PASSED' if not fails else f'{len(fails)} FAILED:\n  ' + '\n  '.join(fails)))
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    asyncio.run(main())
