// ---------- a real 3x3 puzzle cube: the model, and a maker of puzzles with short solutions ----------
// Coordinates match CSS 3D: x right, y down, z toward the viewer. Faces: U = -y (top), D = +y,
// R = +x, L = -x, F = +z, B = -z. A cube state is 54 sticker colours, each named by the face it
// belongs to when solved ('U','R','F','D','L','B'). Moves use standard notation (R, U', F2 ...).
const RC_N = { U: [0, -1, 0], D: [0, 1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };
const RC_FACES = 'URFDLB';
const rcRot = (v, ax, s) =>
  ax === 0
    ? [v[0], -s * v[2], s * v[1]]
    : ax === 1
      ? [s * v[2], v[1], -s * v[0]]
      : [-s * v[1], s * v[0], v[2]];
const rcEq = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const rcAdd = (...vs) => vs.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], [0, 0, 0]);
// every sticker: the cubie it sits on (p) and the way it faces (n)
const RC_STK = [];
const RC_KEY = {};
for (const f of RC_FACES) {
  const n = RC_N[f];
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const p = [x, y, z];
        if (p[0] * n[0] + p[1] * n[1] + p[2] * n[2] === 1) {
          RC_KEY[p + '|' + n] = RC_STK.length;
          RC_STK.push({ p, n, face: f });
        }
      }
}
const rcIdx = (p, n) => RC_KEY[p + '|' + n];
// a quarter turn of each face, clockwise as seen from outside that face
const RC_CW = { R: ['F', 'U'], L: ['F', 'D'], U: ['F', 'L'], D: ['F', 'R'], F: ['U', 'R'], B: ['U', 'L'] };
const RC_TURN = {};
for (const f of RC_FACES) {
  const n = RC_N[f],
    ax = n.findIndex(v => v !== 0),
    l = n[ax],
    [a, b] = RC_CW[f];
  const s = rcEq(rcRot(RC_N[a], ax, 1), RC_N[b]) ? 1 : -1;
  RC_TURN[f] = { ax, l, s };
}
// permutation tables: sticker i moves to PERM[m][i]
const RC_PERM = {};
for (const f of RC_FACES) {
  const { ax, l, s } = RC_TURN[f];
  for (const [suf, q] of [
    ['', 1],
    ["'", 3],
    ['2', 2],
  ]) {
    const P = [];
    RC_STK.forEach((st, i) => {
      let p = st.p,
        n = st.n;
      if (p[ax] === l)
        for (let k = 0; k < q; k++) {
          p = rcRot(p, ax, s);
          n = rcRot(n, ax, s);
        }
      P[i] = rcIdx(p, n);
    });
    RC_PERM[f + suf] = P;
  }
}
const RC_MOVES = Object.keys(RC_PERM);
const rcSolved = () => RC_STK.map(s => s.face);
function rcApply(st, m) {
  const P = RC_PERM[m],
    o = new Array(54);
  for (let i = 0; i < 54; i++) o[P[i]] = st[i];
  return o;
}
const rcSeq = s => s.trim().split(/\s+/).filter(Boolean);
function rcApplySeq(st, seq) {
  for (const m of seq) st = rcApply(st, m);
  return st;
}
const rcIsSolved = st => st.every((c, i) => c === RC_STK[i].face);
// algorithms written for the front face are re-aimed at another side (frame k: front = SIDES[k])
const RC_SIDES = ['F', 'R', 'B', 'L'];
const rcFrame = (seq, k) =>
  seq.map(m => {
    const i = RC_SIDES.indexOf(m[0]);
    return i < 0 ? m : RC_SIDES[(i + k) % 4] + m.slice(1);
  });

// ---------- the puzzle: built backwards from its own solution ----------
// Solving any jumble by a beginner's method takes about 150 turns. So the solution comes first: a made-up one
// of 24 to 30 turns, in the order speed cubers work (a cross, four corner-and-edge pairs, the last layer).
// Played backwards from a finished cube, it gives the jumble to start from. Of a few dozen, the best mixed is
// used: as mixed as 25 random turns make it.
const RC_AXIS = { U: 0, D: 0, R: 1, L: 1, F: 2, B: 2 };
const rcAny = l => l[Math.floor(Math.random() * l.length)];
const rcInverse = seq =>
  seq
    .slice()
    .reverse()
    .map(m => (m[1] === '2' ? m : m[1] ? m[0] : m + "'"));
const RC_U = [[], ['U'], ['U2'], ["U'"]];
// a pair dropped into the front right corner; the last layer turned the right way up
const RC_PAIRS = ["R U R'", "F' U' F", "R U' R'", "F' U F", "R U2 R'", "F' U2 F"].map(rcSeq);
const RC_LAST = [
  "R U R' U R U2 R'",
  "R U2 R' U' R U' R'",
  "R' U' R U' R' U2 R",
  "R' U2 R U R' U R",
  "F R U R' U' F'",
  "F U R U' R' F'",
  "R U R' U' R' F R F'",
  "F R' F' R U R U' R'",
].map(rcSeq);
// the pairs of stickers side by side on the same face
const RC_BESIDE = [];
RC_STK.forEach((a, i) =>
  RC_STK.forEach((b, j) => {
    if (j > i && a.face === b.face && a.p.reduce((d, v, k) => d + Math.abs(v - b.p[k]), 0) === 1) RC_BESIDE.push([i, j]);
  })
);
const rcMixed = st =>
  st.filter((c, i) => c !== RC_STK[i].face).length + RC_BESIDE.filter(([i, j]) => st[i] !== st[j]).length;
// Returns {start, moves, marks}: start = the turns that jumble a finished cube; marks[k] = how many moves are
// done after milestone k+1 of 16 (4 for the cross, 2 for each pair, 4 for the last layer).
function rcPuzzle() {
  let best = null;
  for (let tries = 0, good = 0; good < 30 && tries < 600; tries++) {
    const cross = [];
    while (cross.length < 6) {
      const m = rcAny(RC_MOVES),
        last = cross[cross.length - 1];
      if (!last || RC_AXIS[m[0]] !== RC_AXIS[last[0]]) cross.push(m);
    }
    const stages = [cross];
    for (const k of [0, 1, 2, 3].sort(() => Math.random() - 0.5)) stages.push([...rcAny(RC_U), ...rcFrame(rcAny(RC_PAIRS), k)]);
    stages.push([...rcAny(RC_U), ...rcFrame(rcAny(RC_LAST), rcAny([0, 1, 2, 3])), ...rcAny(RC_U)]);
    const moves = stages.flat();
    // no layer turned twice running, and not too long
    if (moves.length > 30 || moves.some((m, i) => i && m[0] === moves[i - 1][0])) continue;
    good++;
    const start = rcInverse(moves),
      mix = rcMixed(rcApplySeq(rcSolved(), start));
    if (best && mix <= best.mix) continue;
    const marks = [];
    let n = 0;
    stages.forEach((s, i) => {
      const parts = i === 0 || i === 5 ? 4 : 2;
      for (let j = 1; j <= parts; j++) marks.push(n + Math.round((s.length * j) / parts));
      n += s.length;
    });
    best = { start, moves, marks, mix };
  }
  return best;
}
