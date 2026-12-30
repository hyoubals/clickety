"""Build index.html from src/.

    python3 build.py

Core files wrap the learning modes listed in src/modes.txt and the channels listed in
src/channels.txt. For each mode, src/modes/<id>/ may hold style.css, overlay.html (on top of the
scene) and mode.js (must call registerMode). For each channel,
src/channels/<id>/ may hold style.css, layers.html (inside #app, before the bar),
scene.html (inside .scene) and channel.js (must call registerChannel); an optional rubik.js or music.js is added just before it.
"""
import os, re, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
read = lambda *p: open(os.path.join(SRC, *p)).read()

def channel_ids():
    ids = [l.strip() for l in read('channels.txt').splitlines() if l.strip() and not l.startswith('#')]
    for i in ids:
        if not os.path.isfile(os.path.join(SRC, 'channels', i, 'channel.js')):
            sys.exit(f'build: channel "{i}" has no src/channels/{i}/channel.js')
    return ids

def mode_ids():
    ids = [l.strip() for l in read('modes.txt').splitlines() if l.strip() and not l.startswith('#')]
    if not ids: sys.exit('build: src/modes.txt lists no modes')
    for i in ids:
        if not os.path.isfile(os.path.join(SRC, 'modes', i, 'mode.js')):
            sys.exit(f'build: mode "{i}" has no src/modes/{i}/mode.js')
    return ids

# Channels learn about the game only through GAME (game-a.js), never through the game's
# internal state G, so the core can change without breaking a channel. Any use of the bare
# name G is refused (G.good, !G, f(G), return G, x = G, G == null, `${G}` ...). Allowed: G in
# a string or comment, and G as an object key ({ G: ... }, e.g. a chord table).
KEY_G = re.compile(r"(^|[{,])(\s*)G(\s*:)")
BARE_G = re.compile(r"(?<![\w$.])G(?![\w$])")

def code_only(src):
    """src with strings, template text and comments blanked (newlines kept), so only code is left.
    Code inside a template's ${...} is kept. (A regex literal is read as code: fine here.)"""
    out, stack, i, n = [], [], 0, len(src)   # stack: open templates (`) and ${ } braces inside them
    while i < n:
        c = src[i]
        if stack and stack[-1] == '`':                       # template text
            if c == '\\': out.append('  '); i += 2; continue
            if c == '`': stack.pop(); out.append(' '); i += 1; continue
            if src.startswith('${', i): stack.append('{'); out.append('  '); i += 2; continue
            out.append('\n' if c == '\n' else ' '); i += 1; continue
        if c in '\'"':                                       # a quoted string, on one line
            j = i + 1
            while j < n and src[j] != c and src[j] != '\n': j += 2 if src[j] == '\\' else 1
            out.append(' ' * (j + 1 - i)); i = j + 1; continue
        if src.startswith('//', i):
            j = src.find('\n', i); j = n if j < 0 else j; out.append(' ' * (j - i)); i = j; continue
        if src.startswith('/*', i):
            j = src.find('*/', i + 2); j = n if j < 0 else j + 2
            out.append(''.join('\n' if ch == '\n' else ' ' for ch in src[i:j])); i = j; continue
        if c == '`': stack.append('`'); out.append(' '); i += 1; continue
        if stack and c == '{': stack.append('{')
        if stack and c == '}':
            stack.pop(); out.append(' '); i += 1; continue  # closes a ${ (or a { inside one)
        out.append(c); i += 1
    return ''.join(out)

def uses_g(line):
    return bool(BARE_G.search(KEY_G.sub(r"\1\2_\3", line)))

def check_channel(ch, code):
    for n, line in enumerate(code_only(code).splitlines(), 1):
        if uses_g(line):
            sys.exit(f'build: src/channels/{ch}/channel.js:{n} uses G; use GAME instead (see game-a.js)\n  {code.splitlines()[n-1].strip()}')

def part(ch, name, kind='channels'):
    p = os.path.join(SRC, kind, ch, name)
    return open(p).read() if os.path.isfile(p) else ''

PHOTO_DIR = os.path.join(ROOT, 'assets', 'photos')

def photo_pack(split=None):
    """Embed assets/photos (listed in manifest.json) as PHOTO_PACK, resized to 320px JPEG.
    With split (a folder), write each photo there as photos/<name>.jpg and point to the file instead."""
    import json, base64, io
    mf = os.path.join(PHOTO_DIR, 'manifest.json')
    items = json.load(open(mf)) if os.path.isfile(mf) else []
    out = []
    if items:
        from PIL import Image
    for it in items:
        im = Image.open(os.path.join(PHOTO_DIR, it['file']))
        if im.mode in ('RGBA', 'LA', 'P'):
            im = im.convert('RGBA'); bg = Image.new('RGB', im.size, 'white'); bg.paste(im, mask=im.split()[-1]); im = bg
        im = im.convert('RGB')
        # crop the white studio margin so the object fills the card, then pad to a square
        from PIL import ImageChops
        bg = Image.new('RGB', im.size, (255, 255, 255))
        box = ImageChops.difference(im, bg).convert('L').point(lambda v: 255 if v > 18 else 0).getbbox()
        if box: im = im.crop(box)
        side = int(max(im.size) * 1.1); sq = Image.new('RGB', (side, side), 'white')
        sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2)); im = sq
        im.thumbnail((320, 320), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, 'JPEG', quality=80)
        if split:
            name = os.path.splitext(it['file'])[0] + '.jpg'
            os.makedirs(os.path.join(split, 'photos'), exist_ok=True)
            open(os.path.join(split, 'photos', name), 'wb').write(b.getvalue()); src = 'photos/' + name
        else:
            src = 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
        out.append({**{k: it[k] for k in ('word', 'file', 'credit', 'license')}, **({'off': True} if it.get('off') else {}),
                    'src': src})
    return 'const PHOTO_PACK=' + json.dumps(out) + ';\n'

# Scripts the page loads by name. The single-file build puts each one inline in place of its
# <script src> tag; the split build writes it beside index.html and keeps the tag.
LOCAL_SCRIPTS = {'scoring.js': ('core', 'scoring.js'),   # what a response counts as (see tests/scoring.test.js)
                 'qrcode.js': ('vendor', 'qrcode.js')}   # QR code maker for the Session data screen (MIT)

def local_scripts(out, split=None):
    for name, path in LOCAL_SCRIPTS.items():
        tag = f'<script src="{name}"></script>'
        assert out.count(tag) == 1, f'build: expected one {tag}'
        if split:
            open(os.path.join(split, name), 'w').write(read(*path))
        else:
            js = read(*path)
            assert '</script' not in js.lower(), f'build: {name} contains </script'
            out = out.replace(tag, '<script>\n' + js.rstrip('\n') + '\n</script>')
    return out

WEB_FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
             '<link href="https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Fredoka:wght@500;600;700&family=Press+Start+2P&display=swap" rel="stylesheet">\n')

def build(split=None, web=False, modes=None, out_file=None):
    """split: a folder to write a multi-file version to (index.html + photos/*.jpg + silent.wav + local scripts).
    web: also load the web fonts (for our own web host; Claude artifacts block outside requests).
    modes: build with only these modes, whatever modes.txt says; out_file: write the page there (tests/modes.py)."""
    ids = channel_ids()
    modes = modes or mode_ids()
    mpart = lambda name: ''.join(part(m, name, 'modes') for m in modes)
    overlays = read('core', 'overlays.html')
    assert overlays.count('<!--MODES-->\n') == 1, 'build: overlays.html needs one <!--MODES--> line'
    for i in ids: check_channel(i, part(i, 'channel.js'))
    out = (read('core', 'head.html') + read('core', 'style.css') + mpart('style.css')
           + ''.join(part(i, 'style.css') for i in ids)
           + read('core', 'app-open.html')
           + ''.join(part(i, 'layers.html') for i in ids)
           + read('core', 'bar.html')
           + ''.join(part(i, 'scene.html') for i in ids)
           + overlays.replace('<!--MODES-->\n', mpart('overlay.html'))
           + read('core', 'game-a.js') + read('core', 'modes.js')
           + photo_pack(split) + read('core', 'pictures.js') + read('core', 'art.js')
           + mpart('mode.js')
           + ''.join(part(i, 'rubik.js') + part(i, 'music.js') + part(i, 'channel.js') for i in ids)
           + read('core', 'game-b.js')
           + read('core', 'close.html'))
    out = out.rstrip('\n') + '\n'
    out = local_scripts(out, split)
    if web:
        i = out.index('</title>') + len('</title>'); out = out[:i] + '\n' + WEB_FONTS + out[i:]
    if split:
        import re, base64
        m = re.search(r"const SILENT\s*=\s*'data:audio/wav;base64,([A-Za-z0-9+/=]+)'", out)
        open(os.path.join(split, 'silent.wav'), 'wb').write(base64.b64decode(m.group(1)))
        out = out[:m.start()] + "const SILENT='silent.wav'" + out[m.end():]
        open(os.path.join(split, 'index.html'), 'w').write(out)
        print(f'built {split}/index.html + {len(os.listdir(os.path.join(split, "photos")))} photos + silent.wav + {", ".join(LOCAL_SCRIPTS)}, {len(out)//1024} KB page')
        return
    open(out_file or os.path.join(ROOT, 'index.html'), 'w').write(out)
    print(f'built {out_file or "index.html"}: {len(modes)} modes ({", ".join(modes)}), {len(ids)} channels ({", ".join(ids)}), {len(out)//1024} KB')

if __name__ == '__main__':
    # python3 build.py            -> index.html, everything inside one file (tests use this)
    # python3 build.py --split DIR -> DIR/index.html with photos/ and silent.wav as real files (for publishing)
    # add --web for the GitHub Pages site (web fonts back on): python3 build.py --split docs --web
    if '--split' in sys.argv:
        d = sys.argv[sys.argv.index('--split') + 1]
        import shutil; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
        build(d, web='--web' in sys.argv)
        if '--web' in sys.argv: open(os.path.join(d, '.nojekyll'), 'w').close()
    else:
        build()
