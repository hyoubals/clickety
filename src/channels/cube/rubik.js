// ---------- a real 3x3 puzzle cube: model + beginner's-method solver ----------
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
const rcAt = (st, faces, f) => st[rcIdx(rcAdd(...faces.map(x => RC_N[x])), RC_N[f])];
function rcScramble(n) {
  const seq = [];
  let last = '';
  while (seq.length < (n || 25)) {
    const m = RC_MOVES[Math.floor(Math.random() * 18)];
    if (m[0] === last || ('UD'.includes(m[0]) && 'UD'.includes(last) && m[0] < last)) continue;
    seq.push(m);
    last = m[0];
  }
  return seq;
}
// algorithms written for the front face are re-aimed at another side (frame k: front = SIDES[k])
const RC_SIDES = ['F', 'R', 'B', 'L'];
const rcFrame = (seq, k) =>
  seq.map(m => {
    const i = RC_SIDES.indexOf(m[0]);
    return i < 0 ? m : RC_SIDES[(i + k) % 4] + m.slice(1);
  });
// tidy a move list: U U -> U2, U U' -> nothing
function rcTidy(seq) {
  const q = { '': 1, "'": 3, 2: 2 },
    out = [];
  for (const m of seq) {
    const prev = out[out.length - 1];
    if (prev && prev[0] === m[0]) {
      const t = (q[prev.slice(1)] + q[m.slice(1)]) % 4;
      out.pop();
      if (t) out.push(m[0] + ['', '', '2', "'"][t]);
    } else out.push(m);
  }
  return out;
}
// find where the piece with these colours sits
const RC_EDGES = [
  ['U', 'F'],
  ['U', 'R'],
  ['U', 'B'],
  ['U', 'L'],
  ['D', 'F'],
  ['D', 'R'],
  ['D', 'B'],
  ['D', 'L'],
  ['F', 'R'],
  ['R', 'B'],
  ['B', 'L'],
  ['L', 'F'],
];
const RC_CORN = [
  ['U', 'F', 'R'],
  ['U', 'R', 'B'],
  ['U', 'B', 'L'],
  ['U', 'L', 'F'],
  ['D', 'R', 'F'],
  ['D', 'B', 'R'],
  ['D', 'L', 'B'],
  ['D', 'F', 'L'],
];
const rcSet = a => a.slice().sort().join('');
function rcFind(st, cols, list) {
  const want = rcSet(cols);
  return list.find(fs => rcSet(fs.map(f => rcAt(st, fs, f))) === want);
}
const rcPieceOK = (st, fs) => fs.every(f => rcAt(st, fs, f) === f);

// ---------- the solver: the layer-by-layer beginner's method, white (D) first, yellow (U) last ----------
// Returns {moves, marks}: marks[k] = number of moves after milestone k+1 of 16
// (4 cross edges, 4 white corners, 4 middle edges, yellow cross, yellow edges, corner places, corner twists).
function rcSolve(start) {
  let st = start.slice();
  const moves = [],
    marks = [],
    labels = [];
  const run = seq => {
    seq = rcSeq(seq.join ? seq.join(' ') : seq);
    st = rcApplySeq(st, seq);
    moves.push(...seq);
  };
  const mark = label => {
    marks.push(moves.length);
    labels.push(label);
  };
  const stageStart = () => moves.length;
  const tidyFrom = i => {
    const t = rcTidy(moves.slice(i));
    moves.length = i;
    moves.push(...t);
  };
  // 1. white cross: search for each edge, keeping the ones already placed
  const crossDone = [];
  for (const k of [0, 1, 2, 3]) {
    const S = RC_SIDES[k],
      tgt = ['D', S];
    const s0 = stageStart();
    if (!rcPieceOK(st, tgt)) {
      const keep = [...crossDone, tgt].flatMap(fs =>
        fs.map(f => {
          const home = rcIdx(rcAdd(...fs.map(x => RC_N[x])), RC_N[f]);
          const pos = rcFind(st, fs, RC_EDGES);
          // the sticker of colour f on that piece now
          const cur = pos.map(g => rcIdx(rcAdd(...pos.map(x => RC_N[x])), RC_N[g])).find(i => st[i] === f);
          return [cur, home];
        })
      );
      const path = rcIDDFS(keep, 8);
      if (!path) return null;
      run(path);
    }
    crossDone.push(tgt);
    tidyFrom(s0);
    mark('White cross');
  }
  // 2. white corners: bring each one above its slot, then R U R' U' until it drops in
  for (const k of [0, 1, 2, 3]) {
    const s0 = stageStart();
    const tgt = ['D', RC_SIDES[k], RC_SIDES[(k + 1) % 4]];
    let guard = 0;
    while (!rcPieceOK(st, tgt) && guard++ < 12) {
      let pos = rcFind(st, tgt, RC_CORN);
      if (pos.includes('D')) {
        const j = [0, 1, 2, 3].find(j => rcSet(pos) === rcSet(['D', RC_SIDES[j], RC_SIDES[(j + 1) % 4]]));
        run(rcFrame(rcSeq("R U R'"), j));
        continue;
      }
      let u = 0;
      while (rcSet(rcFind(st, tgt, RC_CORN)) !== rcSet(['U', RC_SIDES[k], RC_SIDES[(k + 1) % 4]]) && u++ < 4)
        run('U');
      let r = 0;
      while (!rcPieceOK(st, tgt) && r++ < 6) run(rcFrame(rcSeq("R U R' U'"), k));
    }
    tidyFrom(s0);
    mark('White corners');
  }
  // 3. middle layer edges
  const mids = [0, 1, 2, 3].map(k => [RC_SIDES[k], RC_SIDES[(k + 1) % 4]]);
  const midCount = () => mids.filter(fs => rcPieceOK(st, fs)).length;
  let guard = 0,
    s0 = stageStart(),
    had = midCount();
  for (let i = 0; i < had; i++) mark('Middle layer');
  while (midCount() < 4 && guard++ < 24) {
    const top = ['UF', 'UR', 'UB', 'UL']
      .map(x => x.split(''))
      .find(fs => !fs.some(f => rcAt(st, fs, f) === 'U'));
    if (top) {
      const side = top.find(f => f !== 'U'),
        cSide = rcAt(st, top, side),
        cTop = rcAt(st, top, 'U'),
        k = RC_SIDES.indexOf(cSide);
      let u = 0;
      while (
        rcAt(st, ['U', RC_SIDES[k]], RC_SIDES[k]) !== cSide ||
        rcAt(st, ['U', RC_SIDES[k]], 'U') !== cTop
      ) {
        run('U');
        if (++u > 4) break;
      }
      if (cTop === RC_SIDES[(k + 1) % 4]) run(rcFrame(rcSeq("U R U' R' U' F' U F"), k));
      else run(rcFrame(rcSeq("U' L' U L U F U' F'"), k));
    } else {
      const k = [0, 1, 2, 3].find(k => !rcPieceOK(st, mids[k]));
      run(rcFrame(rcSeq("U R U' R' U' F' U F"), k));
    }
    const now = midCount();
    if (now > had) {
      tidyFrom(s0);
      for (let i = had; i < now; i++) mark('Middle layer');
      had = now;
      s0 = stageStart();
    }
  }
  if (midCount() < 4) return null;
  // 4-7. the yellow (U) layer: small searches over the standard algorithms
  const pick = (algs, goal, depth) => {
    let best = null;
    const go = (s, path, d) => {
      if (goal(s)) {
        if (!best || path.length < best.length) best = path.slice();
        return;
      }
      if (d === 0) return;
      for (const a of algs) {
        const n = rcApplySeq(s, a);
        path.push(...a);
        go(n, path, d - 1);
        path.length -= a.length;
      }
    };
    for (let d = 0; d <= depth && !best; d++) go(st, [], d);
    return best;
  };
  const U4 = ['', 'U', 'U2', "U'"].map(rcSeq);
  const yCross = s => ['F', 'R', 'B', 'L'].every(f => rcAt(s, ['U', f], 'U') === 'U');
  const FRUR = rcSeq("F R U R' U' F'");
  let p = pick(
    U4.map(u => [...u, ...FRUR]),
    yCross,
    3
  );
  if (!p) return null;
  s0 = stageStart();
  run(p);
  tidyFrom(s0);
  mark('Yellow cross');
  const yEdges = s => ['F', 'R', 'B', 'L'].every(f => rcAt(s, ['U', f], f) === f);
  const SUNE = rcSeq("R U R' U R U2 R' U");
  p = pick([...U4.slice(1), ...U4.map(u => [...u, ...SUNE])], yEdges, 4);
  if (!p) return null;
  s0 = stageStart();
  run(p);
  tidyFrom(s0);
  mark('Yellow edges');
  const cornPlaced = s => RC_CORN.slice(0, 4).every(fs => rcSet(fs.map(f => rcAt(s, fs, f))) === rcSet(fs));
  p = pick(
    [0, 1, 2, 3].map(k => rcFrame(rcSeq("U R U' L' U R' U' L"), k)),
    cornPlaced,
    3
  );
  if (!p) return null;
  s0 = stageStart();
  run(p);
  tidyFrom(s0);
  mark('Yellow corners placed');
  s0 = stageStart();
  for (let i = 0; i < 4; i++) {
    let g = 0;
    while (rcAt(st, ['U', 'F', 'R'], 'U') !== 'U' && g++ < 6) run("R' D' R D");
    run('U');
  }
  let u = 0;
  while (!rcIsSolved(st) && u++ < 4) run('U');
  tidyFrom(s0);
  mark('Yellow corners turned');
  if (!rcIsSolved(st)) return null;
  return { moves, marks, labels };
}
// iterative deepening over all 18 moves, tracking only the stickers we care about
function rcIDDFS(track, maxD) {
  const n = track.length,
    cur = track.map(t => t[0]),
    goal = track.map(t => t[1]),
    path = [];
  const ok = () => {
    for (let i = 0; i < n; i++) if (cur[i] !== goal[i]) return false;
    return true;
  };
  const AX = { U: 0, D: 0, R: 1, L: 1, F: 2, B: 2 };
  const dfs = (d, last) => {
    if (ok()) return true;
    if (d === 0) return false;
    for (const m of RC_MOVES) {
      const f = m[0];
      if (f === last || (AX[f] === AX[last] && f < last)) continue;
      const P = RC_PERM[m],
        sav = cur.slice();
      for (let i = 0; i < n; i++) cur[i] = P[cur[i]];
      path.push(m);
      if (dfs(d - 1, f)) return true;
      path.pop();
      for (let i = 0; i < n; i++) cur[i] = sav[i];
    }
    return false;
  };
  for (let d = 0; d <= maxD; d++) if (dfs(d, '')) return path.slice();
  return null;
}
