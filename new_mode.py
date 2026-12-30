"""Start a new learning mode from the template.

    python3 new_mode.py letters "Letter names"

Creates src/modes/letters/ and adds it to the end of src/modes.txt.
Then edit mode.js, run `python3 build.py` and `python3 tests/modes.py`.
"""
import os, re, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) != 3: sys.exit(__doc__)
mid, name = sys.argv[1], sys.argv[2]
if not re.fullmatch(r'[a-z][a-z0-9]*', mid): sys.exit('id: lowercase letters/digits, starting with a letter')
if "'" in name or '\\' in name: sys.exit("name: no ' or \\ please")
dst = os.path.join(ROOT, 'src', 'modes', mid)
if os.path.exists(dst): sys.exit(f'{dst} already exists')
os.makedirs(dst)
tpl = os.path.join(ROOT, 'src', 'modes', '_template')
for f in os.listdir(tpl):
    t = open(os.path.join(tpl, f)).read().replace('__ID__', mid).replace('__NAME__', name)
    open(os.path.join(dst, f), 'w').write(t)
with open(os.path.join(ROOT, 'src', 'modes.txt'), 'a') as fh: fh.write(mid + '\n')
print(f'created {dst} and added "{mid}" to src/modes.txt')
