// ================= __NAME__ =================
// Template mode: hears a letter, taps it. Copied by:  python3 new_mode.py <id> "<Name>"
// Everything a mode can do is listed at the top of src/core/modes.js; only the five required
// parts are filled in here, plus one setting as an example. Start your own names with the mode's
// id (every file shares one scope, so a name used twice breaks the build).
// Game state goes on G in start(); drawings to reuse are in src/core/art.js (ART) and FOODS.
const __ID__Letters = ['A', 'B', 'C', 'D', 'E', 'F'];

registerMode('__ID__', {
  name: '__NAME__',
  label: '__NAME__',
  blurb: 'Hears a letter, taps it.',
  experimental: true,
  types: { __ID__: '__NAME__' },
  options: [
    {
      key: '__ID__Size',
      label: 'Letters used',
      dflt: 4,
      values: [
        [4, '4'],
        [6, '6'],
      ],
    },
  ],
  start() {
    G.__ID__ = { last: null };
  },
  trial() {
    const pool = __ID__Letters.slice(0, S.__ID__Size),
      w = pick(pool.filter(x => x !== G.__ID__.last));
    G.__ID__.last = w;
    return { type: '__ID__', word: w, text: w, pool };
  },
});
