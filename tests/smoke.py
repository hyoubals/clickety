"""Clickety smoke test.

Plays real games in every channel (headless Chrome), switches channels mid-game,
previews every ending, and fails on any page error or broken flow.

    python3 tests/smoke.py            # all checks
    python3 tests/smoke.py --quick    # skip the full-game runs
    python3 tests/smoke.py --channel dino   # quick checks + full games starting on one channel

Needs: playwright (python) and google-chrome.
"""
import json, io, base64
import asyncio, os, re, sys, tempfile
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUICK = '--quick' in sys.argv
ONLY = sys.argv[sys.argv.index('--channel') + 1] if '--channel' in sys.argv else None
HOOK = ("window.__t={G:()=>G,theme:()=>theme,ws:()=>wordStatus(),photos:()=>PHOTOS,picWords:()=>PIC_WORDS,openSettings:()=>openSettings(),music:()=>!!MUS,offered:()=>offered(),"
        "order:()=>typeof CHANNEL_ORDER!=='undefined'?CHANNEL_ORDER:Object.keys(THEMES),"
        "ch:id=>{const c=(typeof CHANNELS!=='undefined'?CHANNELS:THEMES)[id];return {win:c.win,soso:c.soso,name:c.name||id}}};\n")

TEST_WORDS = ['dog', 'cat', 'fish', 'ball', 'cup', 'sun', 'book', 'car', 'shoe', 'apple', 'bed', 'hat']
def test_photo(word, i):
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (120, 120), (40 + 17 * i % 200, 90 + 31 * i % 160, 200 - 13 * i % 150))
    ImageDraw.Draw(im).text((10, 50), word, fill='white')
    b = io.BytesIO(); im.save(b, 'JPEG'); return b.getvalue()
def test_pack():
    return [{'word': w, 'file': w + '.jpg', 'credit': 'test image', 'license': 'test',
             'src': 'data:image/jpeg;base64,' + base64.b64encode(test_photo(w, i)).decode()} for i, w in enumerate(TEST_WORDS)] + \
           [{'word': w, 'file': w + '_2.jpg', 'credit': 'test image', 'license': 'test',
             'src': 'data:image/jpeg;base64,' + base64.b64encode(test_photo(w + '2', i + 40)).decode()} for i, w in enumerate(TEST_WORDS[:4])]

def build():
    src = open(os.path.join(ROOT, 'index.html')).read()
    import re
    BOOT = re.compile(r'function boot\s*\(data\)\s*\{')
    assert len(BOOT.findall(src)) == 1
    src = BOOT.sub(lambda m: HOOK + m.group(0), src)
    # tests run on a stand-in photo set so they don't depend on the real one
    i = src.index('const PHOTO_PACK='); j = src.index(';\n', i)
    src = src[:i] + 'const PHOTO_PACK=' + json.dumps(test_pack()) + src[j:]
    path = os.path.join(tempfile.gettempdir(), 'shark_smoke.html')
    open(path, 'w').write(src)
    return 'file://' + path

fails = []
def check(cond, msg):
    print(('  ok   ' if cond else '  FAIL ') + msg)
    if not cond: fails.append(msg)

async def fresh(b, url, theme, W=1024, H=768, guide=False):
    pg = await b.new_page(viewport={'width': W, 'height': H})
    pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    if guide is False: await pg.add_init_script("window.__noBootGuide=1")
    await pg.goto(url); await pg.wait_for_timeout(200)
    await pg.evaluate(f"localStorage.clear();localStorage.setItem('sharkSnack',JSON.stringify({{theme:'{theme}',freePlay:0}}))")
    await pg.reload(); await pg.wait_for_timeout(400)
    return pg

async def next_chan(pg):
    """Tap the channel button and go to the next channel (via the guide when it opens)."""
    await pg.click('#chan'); await pg.wait_for_timeout(150)
    if await pg.evaluate("!document.getElementById('guide').hidden"):
        nxt = await pg.evaluate("(()=>{const o=__t.offered(),i=o.indexOf(__t.theme());return o[(i+1)%o.length]})()")
        await pg.click(f'.gCard[data-ch="{nxt}"]')
    await pg.wait_for_timeout(650)

async def wait_ready(pg, limit=5000):
    """Wait until the trial accepts responses (the instruction has finished)."""
    t = 0
    while t < limit:
        if await pg.evaluate("!!(__t.G()&&__t.G().cur&&!__t.G().cur.down&&!__t.G().lock)"): return True
        await pg.wait_for_timeout(100); t += 100
    return False

async def wait_end(pg, limit_ms):
    t = 0
    while t < limit_ms:
        if await pg.evaluate("!document.getElementById('endScreen').hidden"): return t
        await pg.wait_for_timeout(250); t += 250
    return None

async def full_game(b, url, start, order):
    print(f'\n[full game] start on {start}')
    pg = await fresh(b, url, start)
    check(await pg.evaluate("__t.theme()") == start, f'boots into saved channel {start}')
    await pg.click('#play'); await pg.wait_for_timeout(500)
    switches = 0
    for i in range(20):
        if not await pg.evaluate("!!__t.G().cur"): break
        if i == 3:  # switch through every channel and back to start
            for _ in order:
                await next_chan(pg); switches += 1
            check(await pg.evaluate("__t.theme()") == start, 'cycling the channel button returns to the start channel')
        w = await pg.evaluate("__t.G().cur.word")
        await pg.click('.tile >> nth=0'); await pg.wait_for_timeout(750)
        if i == 1:
            ws = await pg.evaluate("[...document.querySelectorAll('.tile')].map(x=>x.dataset.w)")
            await pg.click(f'.tile[data-w="{[x for x in ws if x != w][0]}"]'); await pg.wait_for_timeout(800)
        n0 = await pg.evaluate("__t.G().i")
        await pg.click(f'.tile[data-w="{w}"]'); await pg.wait_for_timeout(3000)
        for _ in range(120):  # the next trial starts when the reward is over (Train's rides are longer)
            if await pg.evaluate(f"__t.G().i > {n0}"): break
            await pg.wait_for_timeout(100)
        await pg.wait_for_timeout(300)
        if i == 4 and len(order) > 1:  # finish the game on a different channel
            await next_chan(pg); switches += 1
    end_theme = await pg.evaluate("__t.theme()")
    g = await pg.evaluate("({good:__t.G().good,n:__t.G().n,trials:__t.G().trials.length,chan:__t.G().chan.length})")
    check(g['good'] >= g['n'], f"goal reached ({g['good']}/{g['n']} in {g['trials']} trials)")
    check(g['chan'] == switches, f"{switches} channel switches logged")
    t = await wait_end(pg, 24000)
    check(t is not None, f'end screen appears after the {end_theme} ending')
    title = await pg.evaluate("document.getElementById('endTitle').textContent")
    check(title == (await pg.evaluate(f"__t.ch('{end_theme}').win")), f'end title is the {end_theme} win title: {title!r}')
    text = await pg.evaluate("__t.G().text")
    chan_line = [l for l in text.split('\n') if l.startswith('Channels')]
    check(bool(chan_line) and 'switched to' in chan_line[0], 'session notes list the channel switches')
    names = [await pg.evaluate(f"__t.ch('{c}').name") for c in order]
    check(all(n in chan_line[0] for n in names), f'session notes name every channel: {chan_line[0][:120]}')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def previews(b, url, theme):
    print(f'\n[ending previews] {theme}')
    pg = await fresh(b, url, theme)
    modes = await pg.evaluate("[...document.querySelectorAll('#endPreview [data-end]')].map(x=>x.dataset.end)")
    check('miss' in modes and len(modes) >= 2, f'preview buttons: {modes}')
    win, soso = await pg.evaluate(f"__t.ch('{theme}').win"), await pg.evaluate(f"__t.ch('{theme}').soso")
    for m in modes:
        await pg.evaluate(f"document.querySelector('#endPreview [data-end=\"{m}\"]').click()")
        t = await wait_end(pg, 26000)
        title = await pg.evaluate("document.getElementById('endTitle').textContent")
        win = await pg.evaluate(f"__t.ch('{theme}').win")   # can depend on the game (the garden's vegetable)
        check(t is not None and title == (soso if m == 'miss' else win), f'{m}: end screen after {t}ms, title {title!r}')
        check(await pg.evaluate("__t.theme()") == theme, f'{m}: still on {theme}')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def settings_keep_channel(b, url, order):
    print('\n[settings] saving settings keeps the channel')
    other = order[-1]
    pg = await fresh(b, url, other)
    await pg.evaluate("__t.openSettings()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('setForm').requestSubmit()"); await pg.wait_for_timeout(200)
    check(await pg.evaluate("document.getElementById('settings').hidden"), 'settings form saved and closed')
    await pg.reload(); await pg.wait_for_timeout(400)
    check(await pg.evaluate("__t.theme()") == other, f'still on {other} after saving settings and reloading')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def chan_states(b, url, order):
    print('\n[channel button] reachable on menus, greyed only mid-trial')
    pg = await fresh(b, url, order[0])
    st = lambda: pg.evaluate("""(()=>{const c=document.getElementById('chan'),r=c.getBoundingClientRect(),
        top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        return c.classList.contains('spent')?'grey':c.contains(top)?'live':'covered'})()""")
    check(await st() == 'live', 'start screen: live and tappable')
    await next_chan(pg)
    check(await pg.evaluate("__t.theme()") == order[1 % len(order)], 'start screen: tapping changes the channel')
    check(await pg.evaluate("!document.getElementById('startScreen').hidden"), 'start screen stays up after switching')
    await next_chan(pg)
    await pg.click('#play'); await pg.wait_for_timeout(500)
    check(await st() == 'live', 'cards face down: live')
    w = await pg.evaluate("__t.G().cur.word")
    await pg.click('#tiles .tile >> nth=0'); await wait_ready(pg)
    check(await st() == 'grey', 'cards flipped: greyed')
    await pg.click(f'.tile[data-w="{w}"]'); await pg.wait_for_timeout(1000)
    check(await st() == 'grey', 'reward playing: greyed')
    await pg.wait_for_timeout(2600)
    check(await st() == 'live', 'next trial face down: live')
    await pg.evaluate("__t.openSettings()")
    await pg.evaluate("document.querySelector('#endPreview [data-end=\"miss\"]').click()"); await pg.wait_for_timeout(600)
    check(await st() == 'grey', 'ending preview playing: greyed')
    await wait_end(pg, 5000)
    check(await st() == 'live', 'end screen: live and tappable')
    want = order[(order.index(await pg.evaluate("__t.theme()")) + 1) % len(order)]
    await next_chan(pg)
    check(await pg.evaluate("__t.theme()") == want, 'end screen: tapping changes the channel')
    check(await pg.evaluate("!document.getElementById('endScreen').hidden"), 'end screen stays up after switching')
    await pg.click('#again'); await pg.wait_for_timeout(600)
    check(await pg.evaluate("__t.theme()") == want and await pg.evaluate("!!__t.G().cur"), 'play again starts on the new channel')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def music_states(b, url, order):
    print('\n[music] plays only during an ocean game')
    pg = await fresh(b, url, 'ocean')
    check(not await pg.evaluate("__t.music()"), 'start screen: silent')
    await pg.click('#play'); await pg.wait_for_timeout(500)
    check(await pg.evaluate("__t.music()"), 'ocean game: playing')
    await next_chan(pg)
    th = await pg.evaluate("__t.theme()")
    check(await pg.evaluate("__t.music()"), f'{th}: plays its own music')
    await pg.click('#mute'); await pg.wait_for_timeout(150)
    check(not await pg.evaluate("__t.music()"), 'mute button: music stops')
    await pg.click('#mute'); await pg.wait_for_timeout(150)
    check(await pg.evaluate("__t.music()"), 'mute button again: music back')
    for _ in order[1:]:
        if await pg.evaluate("__t.theme()") != 'ocean': await next_chan(pg)
    check(await pg.evaluate("__t.music()"), 'back on ocean: playing again')
    await pg.evaluate("__t.openSettings()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('music').checked=false;document.getElementById('setForm').requestSubmit()"); await pg.wait_for_timeout(200)
    check(not await pg.evaluate("__t.music()"), 'music turned off in settings: stops')
    await pg.evaluate("__t.openSettings()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.getElementById('music').checked=true;document.getElementById('setForm').requestSubmit()"); await pg.wait_for_timeout(200)
    check(await pg.evaluate("__t.music()"), 'music turned back on: plays')
    await pg.evaluate("__t.openSettings()"); await pg.evaluate("document.querySelector('#endPreview [data-end=\"plain\"]').click()"); await pg.wait_for_timeout(400)
    check(not await pg.evaluate("__t.music()"), 'ending: stops')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def guide_and_offered(b, url, order):
    print('\n[channel guide + channels offered]')
    pg = await fresh(b, url, order[0])
    await pg.click('#chan'); await pg.wait_for_timeout(200)
    cards = await pg.evaluate("[...document.querySelectorAll('.gCard')].map(c=>c.dataset.ch)")
    check(cards == order if len(order) >= 3 else True, f'guide shows every channel in order: {cards}')
    check(await pg.evaluate("document.querySelector('.gCard.on').dataset.ch") == order[0], 'current channel is highlighted')
    await pg.click('.gTitle'); await pg.wait_for_timeout(150)
    check(await pg.evaluate("document.getElementById('guide').hidden") and await pg.evaluate("__t.theme()") == order[0], 'tapping outside the cards closes the guide, no switch')
    await pg.click('#chan'); await pg.wait_for_timeout(150); await pg.click(f'.gCard[data-ch="{order[-1]}"]'); await pg.wait_for_timeout(650)
    check(await pg.evaluate("__t.theme()") == order[-1], f'picking a card switches to it ({order[-1]})')
    # turn channels off in settings
    async def set_off(ids):
        await pg.evaluate("__t.openSettings()"); await pg.wait_for_timeout(150)
        await pg.evaluate(f"document.querySelectorAll('#chanChecks input').forEach(x=>x.checked=!{ids}.includes(x.dataset.ch))")
        await pg.evaluate("document.getElementById('setForm').requestSubmit()"); await pg.wait_for_timeout(500)
    await set_off(order[1:])
    check(await pg.evaluate("document.getElementById('chan').hidden"), 'one channel offered: channel button hidden')
    check(await pg.evaluate("__t.theme()") == order[0], 'turning off the current channel moves to an offered one')
    await set_off(order[2:])
    check(not await pg.evaluate("document.getElementById('chan').hidden"), 'two offered: button back')
    await pg.click('#chan'); await pg.wait_for_timeout(650)
    check(await pg.evaluate("document.getElementById('guide').hidden") and await pg.evaluate("__t.theme()") == order[1], 'two offered: button flips straight to the other channel')
    await set_off(order)
    check(not await pg.evaluate("document.getElementById('setErr').hidden"), 'turning every channel off is refused')
    await pg.evaluate("document.getElementById('settings').hidden=true")
    await pg.reload(); await pg.wait_for_timeout(400)
    check(await pg.evaluate("__t.offered()") == order[:2], 'offered channels persist after reload')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def pic_mode(b, url):
    print('\n[picture trials (experimental)]')
    pg = await fresh(b, url, 'ocean')
    await pg.evaluate("localStorage.setItem('sharkSnack',JSON.stringify({theme:'ocean',freePlay:0,picMode:true,picRatio:2,picPass:2,picSessions:1,perGame:4,maxTrials:30}))")
    await pg.reload(); await pg.wait_for_timeout(400)
    await pg.click('#play'); await pg.wait_for_timeout(500)
    probes = []; reinforced_ok = True
    for i in range(30):
        cur = await pg.evaluate("__t.G()&&__t.G().cur&&{type:__t.G().cur.type,word:__t.G().cur.word}")
        if not cur: break
        await pg.click('#tiles .tile >> nth=0'); await wait_ready(pg)
        if cur['type'] == 'match':
            check(await pg.evaluate("!document.getElementById('sample').hidden"), 'match trial shows the sample picture') if i < 3 else None
        g0 = await pg.evaluate("__t.G().good")
        await pg.click(f'#tiles .tile[data-w="{cur["word"]}"]'); await pg.wait_for_timeout(250)
        served = await pg.evaluate("!!document.querySelector('#tiles .tile.served')")
        if cur['type'] == 'probe':
            probes.append(cur['word'])
            check(not served, f'probe "{cur["word"]}": no reward') if len(probes) <= 2 else None
            await pg.wait_for_timeout(900)
            check(await pg.evaluate("__t.G()?__t.G().good:-1") == g0, 'probe: progress unchanged') if len(probes) <= 2 else None
        else:
            reinforced_ok = reinforced_ok and served
            await pg.wait_for_timeout(3000)
    check(reinforced_ok, 'every correct reinforced trial was rewarded')
    check(len(probes) >= 2 and probes[0] == probes[1], f'a word gets its probes back to back: {probes[:4]}')
    await wait_end(pg, 12000)
    ws = await pg.evaluate("__t.ws()")
    check(ws[probes[0]]['status'] == 'known', f'"{probes[0]}" passed 2 of 2 and is now Known (needs 1 session)')
    text = await pg.evaluate("__t.G().text")
    check('Probes:' in text and 'now Known' in text, 'session notes list probes and the status change')
    # settings: status list and override
    await pg.evaluate("__t.openSettings()"); await pg.wait_for_timeout(200)
    n = await pg.evaluate("document.querySelectorAll('#wsGrid select').length")
    check(n == len(TEST_WORDS), f'settings list every word with a photo, once each ({n})')
    check(await pg.evaluate("document.querySelectorAll('#tiles .tile svg, #sample svg').length") == 0, 'no drawings anywhere in trials')
    await pg.evaluate("document.querySelector('#wsGrid select[data-w=\"dog\"]').value='off';document.getElementById('setForm').requestSubmit()"); await pg.wait_for_timeout(200)
    check((await pg.evaluate("__t.ws()"))['dog']['status'] == 'off', 'a status change in settings is saved')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def device_photos(b, url):
    print('\n[photos added on this device]')
    pg = await fresh(b, url, 'ocean')
    await pg.evaluate("__t.openSettings()"); await pg.wait_for_timeout(200)
    d = tempfile.mkdtemp()
    for i, name in enumerate(['Teddy_Bear.jpg', 'dog (2).jpg']):
        open(os.path.join(d, name), 'wb').write(test_photo(name, i + 5))
    await pg.set_input_files('#photoIn', [os.path.join(d, n) for n in ['Teddy_Bear.jpg', 'dog (2).jpg']])
    await pg.wait_for_timeout(800)
    words = await pg.evaluate("[...document.querySelectorAll('#wsGrid select')].map(s=>s.dataset.w)")
    check('teddy bear' in words, f'a new word appears from its file name: {"teddy bear" in words}')
    check(await pg.evaluate("__t.photos()['dog'].from") == 'device', 'your photo replaces the built-in one for that word')
    await pg.reload(); await pg.wait_for_timeout(800)
    check(await pg.evaluate("__t.photos()['teddy bear']&&__t.photos()['teddy bear'].from") == 'device', 'added photos are still there after reloading')
    await pg.evaluate("__t.openSettings();document.getElementById('picBox').open=true"); await pg.wait_for_timeout(200)
    await pg.click('[data-del="dog"]'); await pg.wait_for_timeout(300)
    check(await pg.evaluate("__t.photos()['dog'].from") == 'pack', 'removing your photo brings back the built-in one')
    await pg.click('[data-del="teddy bear"]'); await pg.wait_for_timeout(300)
    check(await pg.evaluate("!__t.photos()['teddy bear']&&!__t.picWords().includes('teddy bear')"), 'a word with no photo leaves the list')
    check('test image' in await pg.evaluate("document.getElementById('credits').textContent"), 'built-in photo credits are listed')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def train_jobs(b, url):
    print('\n[train] each correct answer rides to the next stop; its job can be done in play time')
    pg = await fresh(b, url, 'train')
    await pg.evaluate("localStorage.setItem('sharkSnack',JSON.stringify({theme:'train',freePlay:30,perGame:8,flip:false}))")
    await pg.reload(); await pg.wait_for_timeout(400)
    check(await pg.evaluate("__train.stops().join()") == 'board,load,off,unload,switch,board,load,off', 'a goal of 8 makes 8 stops, the track change halfway')
    await pg.click('#play')
    for _ in range(2):
        await wait_ready(pg)
        w = await pg.evaluate("__t.G().cur.word")
        await pg.click(f'#tiles .tile[data-w="{w}"]')
        for _ in range(80):  # the ride is over when play time starts (the Go! button)
            if await pg.evaluate("!!__t.G().free"): break
            await pg.wait_for_timeout(100)
        check(await pg.evaluate("__train.at()") == await pg.evaluate("__t.G().good") - 1, 'play time starts once the train is at the next stop')
        if await pg.evaluate("__t.G().good") >= 2: break
        await pg.click('#goNext', force=True)
    for _ in range(30):  # the hint shows on the next frame drawn
        if await pg.is_visible('#trJob'): break
        await pg.wait_for_timeout(100)
    check(await pg.evaluate("__train.job()") == 'load' and await pg.is_visible('#trJob') and await pg.evaluate("document.querySelectorAll('#trW .trHint').length") == 4, 'train stopped at the cargo stop: the pallet and crates wiggle, ready to tap')
    check(await pg.evaluate("__train.loaded()") == 0, 'nothing is on the flatcar before the cargo stop')
    await pg.click('#trJob', force=True)
    for _ in range(60):
        if await pg.evaluate("__train.loaded()") == 4: break
        await pg.wait_for_timeout(100)
    check(await pg.evaluate("__train.loaded()") == 4, 'tapping it loads the pallet of crates onto the train')
    check('train job: load the crates' in await pg.evaluate("JSON.stringify(__t.G().taps)"), 'the job is logged with scene taps')
    # a wrong answer: the train waits
    await pg.click('#goNext', force=True); await wait_ready(pg)
    check(not await pg.is_visible('#trJob') and await pg.evaluate("document.querySelectorAll('#trW .trHint').length") == 0, 'no job hint shows during a trial')
    w = await pg.evaluate("__t.G().cur.word")
    await pg.click(f'#tiles .tile:not([data-w="{w}"])'); await pg.wait_for_timeout(1500)
    check(await pg.evaluate("__train.at()") == 1, 'a wrong answer leaves the train waiting at the platform')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def cube_view(b, url):
    print('\n[cube] he can turn the cube to look at it in play time, never twist it; the answers solve it')
    pg = await fresh(b, url, 'cube')
    await pg.evaluate("localStorage.setItem('sharkSnack',JSON.stringify({theme:'cube',freePlay:30,perGame:5,flip:false}))")
    await pg.reload(); await pg.wait_for_timeout(400)
    view, puzzle = "__cube.CB.V.toString()", "__cube.state().join('')"
    async def drag():
        x, y = await pg.evaluate("(r=>[r.x+r.width/2,r.y+r.height/2])(document.querySelector('.cbStage').getBoundingClientRect())")
        await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + 90, y - 60, steps=8); await pg.mouse.up()
        await pg.wait_for_timeout(150)
    await pg.click('#play'); await wait_ready(pg)
    v, p = await pg.evaluate(view), await pg.evaluate(puzzle)
    await drag()
    check(v == await pg.evaluate(view), 'the cube does not turn during a trial')
    await pg.wait_for_timeout(1200)
    check(await pg.evaluate('__cube.CT.still'), 'the cat sleeps through a trial')
    n = await pg.evaluate('__cube.RC.plan.moves.length')
    check(20 <= n <= 30, f'the puzzle has a short solution ({n} turns)')
    w = await pg.evaluate("__t.G().cur.word")
    await pg.click(f'#tiles .tile[data-w="{w}"]')
    for _ in range(80):
        if await pg.evaluate("!!__t.G().free&&!__cube.RC.busy"): break
        await pg.wait_for_timeout(100)
    check(await pg.evaluate("document.getElementById('cbCat').classList.contains('up')"), 'a right answer wakes the cat')
    q = await pg.evaluate(puzzle)
    check(p != q and await pg.evaluate("__cube.RC.pi") > 0, 'a correct answer solves the next part by itself')
    v = await pg.evaluate(view)
    await drag()
    check(v != await pg.evaluate(view), 'in play time a drag turns the whole cube')
    check(q == await pg.evaluate(puzzle), 'and leaves the puzzle as it was')
    check('cube turned to look' in await pg.evaluate("JSON.stringify(__t.G().taps)"), 'looking round the cube is logged with scene taps')
    await pg.evaluate("__cube.run(16,true)")
    check(await pg.evaluate("__cube.solved()"), 'the last part leaves every side matching')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def boot_and_fallback(b, url):
    print('\n[startup] opens on the channel guide; picture mode without photos plays word matching')
    pg = await fresh(b, url, 'ocean', guide=True)
    check(await pg.is_visible('#quick') and not await pg.is_visible('#guide'), 'the app opens on quick start')
    await pg.click('#qGo'); await pg.wait_for_timeout(200)
    check(await pg.is_visible('#qMsg'), 'quick start asks for a mode before going on')
    await pg.click('.qMode[data-mode="words"]'); await pg.click('#qGo'); await pg.wait_for_timeout(300)
    check(await pg.is_visible('#guide') and not await pg.is_visible('#quick'), 'after quick start, the learner gets the channel guide')
    await pg.click('.gCard[data-ch="train"]'); await pg.wait_for_timeout(400)
    check(await pg.evaluate("__t.theme()") == 'train' and not await pg.is_visible('#guide'), 'picking a channel there shows its start screen')
    await pg.evaluate("localStorage.setItem('sharkSnackWords',JSON.stringify(Object.fromEntries(__t.picWords().map(w=>[w,{status:'off',passes:0,missed:0}]))));localStorage.setItem('sharkSnack',JSON.stringify({theme:'train',freePlay:0,picMode:true}))")
    await pg.add_init_script("window.__noBootGuide=1")
    await pg.reload(); await pg.wait_for_timeout(500)
    await pg.click('#play'); await pg.wait_for_timeout(500)
    check(await pg.evaluate("!!__t.G()&&!__t.G().pic"), 'picture mode with no photos starts a word-matching game')
    await pg.evaluate("__t.openSettings()"); await pg.wait_for_timeout(200)
    await pg.click('#setForm button[type=submit]'); await pg.wait_for_timeout(200)
    check(await pg.is_hidden('#settings'), 'settings save with picture mode on and no photos')
    await pg.evaluate("__t.openSettings();document.querySelectorAll('#chanChecks input').forEach(c=>c.checked=false)")
    await pg.click('#setForm button[type=submit]'); await pg.wait_for_timeout(200)
    check('channel' in await pg.evaluate("document.getElementById('setErr').textContent"), 'with no channels picked, the message says so')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def exemplars(b, url):
    print('\n[photos] several photos per word: sample and match always the same photo')
    pg = await fresh(b, url, 'ocean')
    await pg.evaluate("localStorage.setItem('sharkSnack',JSON.stringify({theme:'ocean',freePlay:0,picMode:true,picReinf:'match',picRatio:0,flip:false,perGame:12,maxTrials:12}))")
    await pg.reload(); await pg.wait_for_timeout(400)
    await pg.click('#play')
    same = True; seen = set()
    for _ in range(10):
        await wait_ready(pg)
        r = await pg.evaluate("(()=>{const c=__t.G().cur;const s=document.querySelector('#sample img').src;const t=document.querySelector(`#tiles .tile[data-w=\"${c.word}\"] img`).src;return [c.word,c.photo,s===t]})()")
        same = same and r[2]; seen.add(r[1])
        await pg.click(f'#tiles .tile[data-w="{r[0]}"]'); await pg.wait_for_timeout(3300)
    check(same, 'the sample and its correct match are the same photo on every trial')
    check(any(f and f.endswith('_2.jpg') for f in seen) or len(seen) > 5, f'trials use the extra photos too ({len(seen)} different)')
    txt = await pg.evaluate("resultsText ? '' : ''") if False else ''
    check(await pg.evaluate("__t.G().trials.every(t=>t.photo)"), 'each trial records which photo was the target')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def quick_rid(b, url):
    print('\n[quick start] receptive ID with photos, reinforced, saved for review')
    pg = await fresh(b, url, 'ocean', guide=True)
    await pg.evaluate("localStorage.setItem('sharkSnackSessions','[]')")
    await pg.click('.qMode[data-mode="rid"]')
    await pg.click('#quick .seg[data-k="perGame"] button[data-v="5"]')
    await pg.click('#quick .seg[data-k="freePlay"] button[data-v="0"]')
    await pg.click('#quick .seg[data-k="choices"] button[data-v="3"]')
    await pg.click('#qGo'); await pg.wait_for_timeout(300)
    await pg.click('.gCard[data-ch="space"]'); await pg.wait_for_timeout(400)
    await pg.click('#play')
    types = set(); probes = 0
    for _ in range(5):
        await pg.wait_for_timeout(500)
        if await pg.evaluate("__t.G().cur&&__t.G().cur.down"): await pg.click('#tiles .tile >> nth=0')
        await wait_ready(pg, 8000)
        c = await pg.evaluate("(()=>{const c=__t.G().cur;return [c.type,c.word,!!c.probe,document.querySelectorAll('#tiles .tile img').length]})()")
        types.add(c[0]); probes += c[2]
        await pg.click(f'#tiles .tile[data-w="{c[1]}"]'); await pg.wait_for_timeout(3400)
    check(types == {'lr'} and probes == 0, f'every trial is a reinforced receptive ID trial with photos ({types}, probes {probes})')
    info = await pg.evaluate("[__t.G().n,__t.G().good,__t.G().trials.length]")
    for _ in range(30):
        if await pg.is_visible('#endScreen'): break
        await pg.wait_for_timeout(500)
    check(await pg.is_visible('#endScreen'), f'the game ends after 5 correct (goal, correct, trials: {info})')
    await pg.click('#endData'); await pg.wait_for_timeout(300)
    check(await pg.evaluate("document.querySelectorAll('#rvList button').length") == 1, 'the finished session is in session data')
    await pg.click('#rvList button'); await pg.wait_for_timeout(200)
    txt = await pg.evaluate("document.getElementById('rvText').value")
    check('Mode: Receptive ID' in txt and 'photo:' in txt, 'its record names the mode and the photo for each trial')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()
    pg = await fresh(b, url, 'ocean', guide=True)
    await pg.click('.qMode[data-mode="rid"]'); await pg.click('#qGo'); await pg.wait_for_timeout(300)
    await pg.click('.gCard[data-ch="ocean"]'); await pg.wait_for_timeout(300); await pg.click('#play')
    await pg.wait_for_timeout(500); await pg.click('#tiles .tile >> nth=0'); await wait_ready(pg, 8000)
    w = await pg.evaluate("__t.G().cur.word"); await pg.click(f'#tiles .tile[data-w="{w}"]'); await pg.wait_for_timeout(500)
    await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    await pg.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
    h = await pg.evaluate("JSON.parse(localStorage.getItem('sharkSnackSessions')||'[]')")
    check(len(h) >= 1 and h[0].get('done') is False, 'a session left mid-way is saved as stopped early')
    await pg.close()

async def contingencies(b, url):
    print('\n[contingencies] corrected answers get no reward; positions are random with a cap')
    pg = await fresh(b, url, 'ocean')
    await pg.evaluate("localStorage.setItem('sharkSnack',JSON.stringify({theme:'ocean',freePlay:0,flip:false,perGame:30,maxTrials:60,choices:3}))")
    await pg.reload(); await pg.wait_for_timeout(400); await pg.click('#play')
    await wait_ready(pg)
    w = await pg.evaluate("__t.G().cur.word")
    wrong = await pg.evaluate(f"[...document.querySelectorAll('#tiles .tile')].map(t=>t.dataset.w).find(x=>x!=='{w}')")
    await pg.click(f'#tiles .tile[data-w="{wrong}"]'); await wait_ready(pg)
    await pg.click(f'#tiles .tile[data-w="{w}"]'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("(()=>{const g=__t.G(),t=g.trials[0];return [g.good,t&&t.corrected,t&&!t.fed]})()")
    check(r[0] == 0 and r[1] == 2 and r[2], f'a corrected answer earns no progress or food and is logged as corrected ({r})')
    await pg.wait_for_timeout(1200)
    check(await pg.evaluate("__t.G().trials.length===1&&!!__t.G().cur&&!__t.G().cur.done"), 'the game moves straight on to the next trial')
    pos = await pg.evaluate("(()=>{const P=[];for(let i=0;i<3000;i++){__t.G().posHist=__t.G().posHist||[];} return 0})()")
    # sample many trial layouts through the real chooser
    seq = []
    for _ in range(40):
        await wait_ready(pg)
        if not await pg.evaluate("!!__t.G().cur"):
            print('   no current trial:', await pg.evaluate("[__t.G().good,__t.G().n,__t.G().trials.length,__t.G().max,document.getElementById('endScreen').hidden]")); break
        c = await pg.evaluate("[__t.G().cur.word,__t.G().cur.pos]"); seq.append(c[1])
        await pg.click(f'#tiles .tile[data-w="{c[0]}"]'); await pg.wait_for_timeout(3300)
    rep = sum(1 for a, b2 in zip(seq, seq[1:]) if a == b2)
    runs = max(len(list(g)) for _, g in __import__('itertools').groupby(seq))
    check(rep >= 4, f'the correct card sometimes stays in the same place ({rep} repeats in {len(seq)-1})')
    check(runs <= 3, f'never more than 3 in a row in one place (longest run {runs})')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def settings_mid_game(b, url):
    print('\n[settings mid-game] switching modes never stalls the game')
    for start, flip in [(False, True), (True, False)]:
        pg = await fresh(b, url, 'ocean')
        await pg.evaluate(f"localStorage.setItem('sharkSnack',JSON.stringify({{theme:'ocean',freePlay:0,picMode:{str(start).lower()},perGame:3,maxTrials:12}}))")
        await pg.reload(); await pg.wait_for_timeout(400)
        await pg.click('#play'); await pg.wait_for_timeout(500)
        await pg.evaluate("__t.openSettings()"); await pg.wait_for_timeout(150)
        await pg.evaluate(f"document.getElementById('setMode').value='{'custom' if flip else 'words'}';document.getElementById('setForm').requestSubmit()"); await pg.wait_for_timeout(200)
        mode = await pg.evaluate("__t.G().cur.type")
        played = 0
        for i in range(12):
            cur = await pg.evaluate("__t.G()&&__t.G().cur&&__t.G().cur.word")
            if not cur: break
            await pg.click('#tiles .tile >> nth=0'); await wait_ready(pg)
            await pg.click(f'#tiles .tile[data-w="{cur}"]'); await pg.wait_for_timeout(3300 if await pg.evaluate("!__t.G().cur||!__t.G().cur.probe") else 1000)
            played += 1
        end = await wait_end(pg, 12000)
        check(end is not None and not pg.errs, f'picture mode {"on" if flip else "off"} mid-game: game finishes ({played} trials, still {mode} mode) {pg.errs[:1]}')
        await pg.click('#again'); await pg.wait_for_timeout(500)
        nxt = await pg.evaluate("__t.G().cur.type")
        check((nxt != 'word') == flip, f'next game uses the new mode ({nxt})')
        await pg.close()

async def free_play(b, url, order):
    print('\n[play time between trials]')
    pg = await fresh(b, url, 'ocean')
    await pg.evaluate("localStorage.setItem('sharkSnack',JSON.stringify({theme:'ocean',freePlay:3,perGame:4,picMode:true,picRatio:2,picReinf:'match'}))")
    await pg.reload(); await pg.wait_for_timeout(400)
    await pg.click('#play'); await pg.wait_for_timeout(500)
    seen_go = seen_skip = False
    for i in range(8):
        cur = await pg.evaluate("__t.G()&&__t.G().cur&&{word:__t.G().cur.word,probe:!!__t.G().cur.probe}")
        if not cur: break
        await pg.click('#tiles .tile >> nth=0'); await wait_ready(pg)
        n0 = await pg.evaluate("__t.G().trials.length")
        await pg.click(f'#tiles .tile[data-w="{cur["word"]}"]')
        if cur['probe']:
            await pg.wait_for_timeout(1100)
            check(await pg.evaluate("document.getElementById('goNext').hidden"), 'after a probe: no play time') if not seen_skip else None
            seen_skip = True; continue
        await pg.wait_for_timeout(3200)
        if await pg.evaluate("__t.G().good>=__t.G().n"): break
        vis = await pg.evaluate("!document.getElementById('goNext').hidden")
        if not seen_go:
            check(vis, 'after the reward: Go! button shows')
            r = await pg.evaluate("(()=>{const s=document.querySelector('.scene').getBoundingClientRect(),e=document.elementFromPoint(s.left+s.width*.3,s.top+s.height*.3);return !!e&&!e.closest('.shelf')})()")
            check(r, 'play time: the field is open')
            check(not await pg.evaluate("document.getElementById('chan').classList.contains('spent')"), 'play time: channel button available')
            await pg.click('#goNext', force=True); await pg.wait_for_timeout(300)
            check(await pg.evaluate("document.getElementById('goNext').hidden&&!!__t.G().cur&&!__t.G().cur.done"), 'Go! starts the next trial right away')
            seen_go = True
        else:
            await pg.wait_for_timeout(3200)
            check(await pg.evaluate("!!__t.G().cur&&!__t.G().cur.done"), 'countdown runs out: next trial starts on its own'); break
    check(seen_go, 'saw a play-time break')
    check(not pg.errs, f'no page errors {pg.errs}')
    await pg.close()

async def sd_first(b, url):
    print('\n[instruction first] taps before the instruction ends are ignored')
    for pic in ['false', 'true']:
        pg = await fresh(b, url, 'ocean')
        await pg.evaluate(f"localStorage.setItem('sharkSnack',JSON.stringify({{theme:'ocean',freePlay:0,picMode:{pic},picReinf:'match',picRatio:0}}))")
        await pg.reload(); await pg.wait_for_timeout(400)
        await pg.click('#play'); await pg.wait_for_timeout(400)
        cur = await pg.evaluate("__t.G().cur.word"); typ = await pg.evaluate("__t.G().cur.type")
        # The first tap starts the instruction. The early tap follows 20 ms later, timed inside the page: a tap in the
        # last 150 ms before the cards open counts as an answer on purpose, and a slow test run used to land there.
        await pg.evaluate("w=>document.querySelector('#tiles .tile').addEventListener('click',()=>setTimeout(()=>{window.__down=document.querySelectorAll('#tiles .tile.down').length;document.querySelector(`#tiles .tile[data-w=\"${w}\"]`).click()},20),{once:true})", cur)
        await pg.click('#tiles .tile >> nth=0'); await pg.wait_for_timeout(120)
        if typ == 'match':
            check(await pg.evaluate("window.__down") > 0, 'matching: choices still face down while "match" is said')
        check(await pg.evaluate("__t.G().trials.length") == 0 and await pg.evaluate("__t.G().cur.first===null"), f'{typ}: an early tap is not scored')
        if typ != 'match':
            check(await pg.evaluate("(__t.G().early||0)") >= 1, f'{typ}: the early tap is counted as early')
        check(await wait_ready(pg), f'{typ}: cards accept answers once the instruction ends')
        await pg.click(f'#tiles .tile[data-w="{cur}"]'); await pg.wait_for_timeout(300)
        check(await pg.evaluate("__t.G().trials.length") == 1, f'{typ}: answer after the instruction is scored')
        check(not pg.errs, f'no page errors {pg.errs}')
        await pg.close()

async def main():
    url = build()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await fresh(b, url, 'ocean'); order = await pg.evaluate("__t.order()"); await pg.close()
        print('channels:', order)
        jobs = [previews(b, url, c) for c in order] + [settings_keep_channel(b, url, order), chan_states(b, url, order), music_states(b, url, order), guide_and_offered(b, url, order), pic_mode(b, url), settings_mid_game(b, url), free_play(b, url, order), sd_first(b, url), device_photos(b, url), train_jobs(b, url), cube_view(b, url), boot_and_fallback(b, url), exemplars(b, url), quick_rid(b, url), contingencies(b, url)]
        if ONLY: jobs += [full_game(b, url, ONLY, order)]
        elif not QUICK: jobs += [full_game(b, url, c, order) for c in order]
        for j in jobs: await j
        await b.close()
    print('\n' + ('ALL PASSED' if not fails else f'{len(fails)} FAILED:\n  ' + '\n  '.join(fails)))
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    asyncio.run(main())
