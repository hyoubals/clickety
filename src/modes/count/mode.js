// ================= Counting =================
// Shows a number of things and asks "How many?"; he taps the number.
// The things turn over together with the question, so response time includes the counting.
// Every number in the range comes up equally often, and so does every kind of thing.

// ---------- what can be counted: add a line here to add a kind of thing ----------
// [name of one, name of several, drawing on a 100 x 100 box]. A drawing that is a function is
// given a colour (COUNT_COLORS), so "blocks" are red in one trial and blue in another.
const COUNT_COLORS = [
  ['red', '#e63946', '#b3202c'],
  ['blue', '#2f7fe0', '#1d57a5'],
  ['yellow', '#ffcf2e', '#cf9a00'],
  ['green', '#3fae5a', '#27803c'],
  ['purple', '#9a5fe0', '#6b38ad'],
  ['orange', '#ff8c2a', '#cc640a'],
];
const countShape = d => (f, s) =>
  `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="5" stroke-linejoin="round"/>`;
const COUNT_SHAPES = [
  ['circle', 'circles', countShape('M50 8A42 42 0 1 1 49.9 8Z')],
  ['square', 'squares', countShape('M12 12H88V88H12Z')],
  ['triangle', 'triangles', countShape('M50 10L93 86H7Z')],
  [
    'star',
    'stars',
    countShape('M50 6L62.9 35.2L94.7 38.5L70.9 59.8L77.6 91L50 75L22.4 91L29.1 59.8L5.3 38.5L37.1 35.2Z'),
  ],
  [
    'heart',
    'hearts',
    countShape(
      'M50 90C18 66 8 50 8 34C8 20 18 11 30 11C39 11 46 16 50 24C54 16 61 11 70 11C82 11 92 20 92 34C92 50 82 66 50 90Z'
    ),
  ],
];
const countFood = n => (FOODS.find(f => f[0] === n) || ['', ''])[1];
const COUNT_THINGS = [
  ['apple', 'apples', ART.apple],
  ['cookie', 'cookies', ART.cookie],
  ['duck', 'ducks', ART.duck],
  ['fish', 'fish', ART.fish],
  ['ball', 'balls', ART.ball],
  ['flower', 'flowers', ART.flower],
  ['carrot', 'carrots', ART.carrot],
  ['bus', 'buses', ART.bus],
  ['cupcake', 'cupcakes', countFood('cupcake')],
  ['donut', 'donuts', countFood('donut')],
  [
    'block',
    'blocks',
    // a toy building block: four studs on top, two sides
    (f, s) =>
      `<g stroke="${s}" stroke-width="3" stroke-linejoin="round"><path d="M50 26L94 44V74L50 95L6 74V44Z" fill="${f}"/><path d="M50 63L94 44V74L50 95Z" fill="${s}" fill-opacity=".45"/><path d="M6 44L50 63L94 44M50 63V95" fill="none"/>${[
        [50, 34],
        [28, 43],
        [72, 43],
        [50, 52],
      ]
        .map(
          ([x, y]) =>
            `<path d="M${x - 10} ${y - 7}V${y}A10 4.5 0 0 0 ${x + 10} ${y}V${y - 7}Z" fill="${f}"/><ellipse cx="${x}" cy="${y - 7}" rx="10" ry="4.5" fill="${f}"/><ellipse cx="${x}" cy="${y - 7}" rx="10" ry="4.5" fill="#fff" fill-opacity=".28"/>`
        )
        .join('')}</g>`,
  ],
  [
    'car',
    'cars',
    (f, s) =>
      `<path d="M6 66C6 54 12 50 22 48L32 30C34 26 38 24 42 24H62C67 24 70 26 73 30L82 47C91 49 95 54 95 62V70C95 73 93 75 90 75H11C8 75 6 73 6 70Z" fill="${f}" stroke="${s}" stroke-width="3.5" stroke-linejoin="round"/><path d="M31 47L39 32H49V47ZM54 32H62C64 32 66 33 67 35L74 47H54Z" fill="#cfeeff" stroke="${s}" stroke-width="2.5" stroke-linejoin="round"/><g fill="#1d2230"><circle cx="28" cy="75" r="12"/><circle cx="74" cy="75" r="12"/></g><g fill="#d5dbe6"><circle cx="28" cy="75" r="5"/><circle cx="74" cy="75" r="5"/></g><rect x="88" y="55" width="7" height="7" rx="3" fill="#fff3b0"/>`,
  ],
  [
    'balloon',
    'balloons',
    (f, s) =>
      `<path d="M50 74C46 82 56 86 50 97" stroke="#6b7890" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M50 4C30 4 18 18 18 36C18 54 34 68 46 71L42 78H58L54 71C66 68 82 54 82 36C82 18 70 4 50 4Z" fill="${f}" stroke="${s}" stroke-width="3.5" stroke-linejoin="round"/><path d="M29 34C30 24 36 17 43 15" stroke="#fff" stroke-opacity=".7" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  ],
];
const COUNT_WORDS = 'zero one two three four five six seven eight nine ten'.split(' ');

// ---------- choosing a trial ----------
// Draws from a shuffled bag, refilled when empty, and never the same thing twice in a row.
function countDraw(key, all) {
  const B = G.count[key] || (G.count[key] = { bag: [], last: null });
  if (!B.bag.length) {
    B.bag = shuffle(all);
    // the bag is drawn from the end: keep the last one before the refill from coming up again
    if (B.bag.length > 1 && B.bag[B.bag.length - 1] === B.last) B.bag.unshift(B.bag.pop());
  }
  return (B.last = B.bag.pop());
}
// The numbers the cards come from: a run of numbers around the right one, so the wrong cards are
// close to it. Where the run starts is random, so the middle number is no more likely to be right.
function countPool(n, max, cards) {
  const len = Math.min(max, cards + 1),
    lo = Math.max(1, n - len + 1),
    hi = Math.min(n, max - len + 1),
    from = lo + Math.floor(Math.random() * (hi - lo + 1));
  return [...Array(len).keys()].map(i => String(from + i));
}
// Where the things go. Neat: rows of up to five. Mixed up: the same places, nudged and tilted
// at random (never far enough to touch). Returns the rows, each a list of [dx, dy, tilt].
function countRows(n, mixed) {
  const top = n <= 5 ? n : n <= 8 ? Math.ceil(n / 2) : 5,
    r = k => (mixed ? (Math.random() * 2 - 1) * k : 0);
  return [top, n - top].filter(Boolean).map(k => [...Array(k)].map(() => [r(16), r(22), r(24)]));
}
// The picture card. Things are numbered in reading order, for counting along. It is the same size
// for every number in the range, so its size (face down too) never gives the answer away.
function countCard(c) {
  let i = 0;
  const rows = c.places
    .map(
      row =>
        `<div>${row
          .map(
            ([x, y, a]) =>
              `<i data-n="${++i}"><svg viewBox="0 0 100 100" style="transform:translate(${x.toFixed(0)}%,${y.toFixed(0)}%) rotate(${a.toFixed(0)}deg)">${c.art}</svg></i>`
          )
          .join('')}</div>`
    )
    .join('');
  return `<div class="countCard${c.mixed ? ' mixed' : ''}" style="--cols:${Math.min(5, c.max)};--rows:${c.max > 5 ? 2 : 1}" role="img" aria-label="Things to count"><div class="countThings">${rows}</div>${BACK}</div>`;
}

// ---------- teaching after an error ----------
// Count the things out loud together, one at a time, then the core shows the answer and asks again.
function countAlong(c, done) {
  const things = [...document.querySelectorAll('#sample .countThings i')];
  let n = 0;
  const next = () => {
    if (!G || G.cur !== c || c.done) return;
    if (n) things[n - 1].classList.remove('now');
    if (n >= things.length) return void setTimeout(done, 350);
    const el = things[n++];
    el.classList.add('now', 'counted');
    let went = false;
    speak(COUNT_WORDS[n], 0, () => {
      if (went) return;
      went = true;
      setTimeout(next, 260);
    });
  };
  things.forEach(t => t.classList.remove('counted', 'now'));
  next();
}

registerMode('count', {
  name: 'Counting',
  label: 'Counting',
  blurb: 'Sees some things, hears "How many?", taps the number.',
  types: { count: 'Counting' },
  options: [
    {
      key: 'countMax',
      label: 'Count up to',
      dflt: 5,
      values: [
        [3, '3'],
        [5, '5'],
        [10, '10'],
      ],
    },
    {
      key: 'countWhat',
      label: 'What to count',
      dflt: 'both',
      values: [
        ['shapes', 'Shapes'],
        ['things', 'Things'],
        ['both', 'Both'],
      ],
    },
    {
      key: 'countLayout',
      label: 'Arranged',
      dflt: 'neat',
      values: [
        ['neat', 'In rows'],
        ['mixed', 'Mixed up'],
      ],
    },
    {
      key: 'countHelp',
      label: 'Count along after an error',
      dflt: 'on',
      values: [
        ['on', 'On'],
        ['off', 'Off'],
      ],
      help: 'Counts the things out loud with him, shows the right number and asks again. Off, or when errors go on to the next trial: the "After a wrong response" setting is used as it is.',
    },
  ],
  start() {
    G.count = {};
  },
  trial() {
    const max = S.countMax,
      n = countDraw(
        'n',
        [...Array(max).keys()].map(i => i + 1)
      ),
      kinds = [
        ...(S.countWhat !== 'things' ? COUNT_SHAPES : []),
        ...(S.countWhat !== 'shapes' ? COUNT_THINGS : []),
      ],
      [one, many, art] = countDraw('kind', kinds),
      col = typeof art === 'function' ? pick(COUNT_COLORS) : null,
      mixed = S.countLayout === 'mixed';
    return {
      type: 'count',
      word: String(n),
      text: `How many ${many}?`,
      pool: countPool(n, max, S.choices),
      thing: (col ? col[0] + ' ' : '') + (n === 1 ? one : many),
      art: col ? art(col[1], col[2]) : art,
      max,
      mixed,
      places: countRows(n, mixed),
    };
  },
  cardClass: 'num',
  sample: countCard,
  coverSample: true,
  sayFirst: () => true,
  onWrong: () => (S.countHelp === 'on' && S.onWrong !== 'next' ? 'show' : S.onWrong),
  help(c, done) {
    if (S.countHelp === 'on') countAlong(c, done);
    else done();
  },
  wrongText: () =>
    S.countHelp === 'on' && S.onWrong !== 'next'
      ? 'count the things out loud together, show the number and retry'
      : WRONG[S.onWrong],
  shown: t => `${t.word} ${t.thing}${t.mixed ? ' (mixed up)' : ''}`,
  missed: t => `${t.word} ${t.thing}`,
  timing: '',
  summary(g) {
    const t = g.trials,
      errs = t.filter(x => !x.ok && x.first != null),
      off = errs.filter(x => Math.abs(x.first - x.word) === 1).length,
      L = [
        `Counting: numbers 1 to ${Math.max(S.countMax, ...t.map(x => +x.word))}, things ${S.countLayout === 'mixed' ? 'mixed up' : 'in rows'}`,
        'Response time runs from the start of the question, when the things are first seen, so it includes counting them.',
        `Early taps (before the question, not scored): ${g.early || 0}`,
      ];
    const by = {};
    t.forEach(x => {
      const b = by[x.word] || (by[x.word] = { n: 0, ok: 0, said: [] });
      b.n++;
      if (x.ok) b.ok++;
      else if (x.first != null) b.said.push(x.first);
    });
    L.push(
      'Right on the first try, by number: ' +
        Object.keys(by)
          .sort((a, b) => a - b)
          .map(
            k => `${k}: ${by[k].ok}/${by[k].n}${by[k].said.length ? ` (chose ${by[k].said.join(', ')})` : ''}`
          )
          .join('; ')
    );
    if (errs.length) L.push(`Errors one away from the right number: ${off} of ${errs.length}`);
    return L;
  },
});
