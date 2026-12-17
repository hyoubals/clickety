"""Start a new channel from the template.

    python3 new_channel.py robot "Robots"

Creates src/channels/robot/ and adds it to the end of src/channels.txt.
Then edit the three files, run `python3 build.py` and `python3 tests/smoke.py --quick`.
"""
import os, re, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) != 3: sys.exit(__doc__)
cid, name = sys.argv[1], sys.argv[2]
if not re.fullmatch(r'[a-z][a-z0-9]*', cid): sys.exit('id: lowercase letters/digits, starting with a letter')
dst = os.path.join(ROOT, 'src', 'channels', cid)
if os.path.exists(dst): sys.exit(f'{dst} already exists')
os.makedirs(dst)
tpl = os.path.join(ROOT, 'src', 'channels', '_template')
for f in os.listdir(tpl):
    t = open(os.path.join(tpl, f)).read().replace('__ID__', cid).replace('__NAME__', name)
    open(os.path.join(dst, f), 'w').write(t)
with open(os.path.join(ROOT, 'src', 'channels.txt'), 'a') as fh: fh.write(cid + '\n')
print(f'created {dst} and added "{cid}" to src/channels.txt')
