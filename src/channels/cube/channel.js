// ================= cube channel =================
// Games alternate between two cubes.
// Magic cube: each first-try correct answer fixes good/n of the scrambled stickers (they flip colour).
// Real cube: 26 pieces that turn in layers; each correct answer plays the next part of a
// beginner's-method solve (rubik.js), 16 milestones in all. Between trials he can spin the cube by
// dragging and, on the real cube, turn layers by swiping; the solver carries on from wherever he left it.
const cbWorld = $('#cubeWorld'),
  cbCube = $('#cbCube'),
  cbFx = $('#cbFx');
const CB_FACES = [
  ['front', 'rotateY(0deg)', '#2fbf71'],
  ['right', 'rotateY(90deg)', '#e63946'],
  ['back', 'rotateY(180deg)', '#3a86ff'],
  ['left', 'rotateY(-90deg)', '#ff8c42'],
  ['top', 'rotateX(90deg)', '#f4f4f4'],
  ['bottom', 'rotateX(-90deg)', '#ffd23f'],
];
const CB = {
  st: [],
  wrong0: 0,
  rx: -24,
  ry: -35,
  spin: 8,
  boost: 0,
  timers: [],
  ending: false,
  t0: 0,
  last: 0,
  raf: 0,
  kind: Math.random() < 0.5 ? 'magic' : 'real',
  gen: 0,
};
const cbAt = (ms, fn) => CB.timers.push(setTimeout(fn, ms));
const cbTarget = () => GAME.progress();

function cbBuild() {
  cbCube.innerHTML = CB_FACES.map(
    ([n, r]) => `<div class="cbFace" style="--rot:${r}">${'<s></s>'.repeat(9)}</div>`
  ).join('');
  CB.els = [...cbCube.querySelectorAll('s')];
}
// every sticker: home color (its face) and current color
function cbScramble() {
  const st = [];
  CB_FACES.forEach(([, , c], f) => {
    for (let i = 0; i < 9; i++) st.push({ home: c, cur: c, center: i === 4 });
  });
  const movable = st.filter(s => !s.center),
    cols = shuffle(movable.map(s => s.home));
  movable.forEach((s, i) => (s.cur = cols[i]));
  CB.st = st;
  CB.wrong0 = st.filter(s => s.cur !== s.home).length;
  cbPaint();
}
function cbPaint() {
  CB.st.forEach((s, i) => CB.els[i].style.setProperty('--c', s.cur));
}
const cbWrong = () => CB.st.map((s, i) => i).filter(i => CB.st[i].cur !== CB.st[i].home);
// Fix stickers by swapping pairs (keeps the color counts right) until only `left` are wrong.
function cbSolveTo(left, animate) {
  const changed = new Set();
  let guard = 200;
  while (cbWrong().length > left && guard--) {
    const w = cbWrong(),
      a = pick(w),
      A = CB.st[a];
    const b =
      w.find(j => CB.st[j].cur === A.home && CB.st[j].home === A.cur) ?? w.find(j => CB.st[j].cur === A.home);
    if (b === undefined) break;
    [A.cur, CB.st[b].cur] = [CB.st[b].cur, A.cur];
    changed.add(a);
    changed.add(b);
  }
  if (!animate) {
    cbPaint();
    return 0;
  }
  [...changed].forEach((i, k) => {
    const el = CB.els[i];
    setTimeout(() => {
      el.classList.add('flip');
      setTimeout(() => el.style.setProperty('--c', CB.st[i].cur), 200);
      setTimeout(() => el.classList.remove('flip'), 430);
      tone(1800 + Math.random() * 500, 0, 0.03, 'square', 0.035);
      noiseBurst(0.03, 0.05);
    }, k * 90);
  });
  return changed.size;
}
const cbLeftFor = p => Math.round(CB.wrong0 * (1 - p));

// ---------- size + slow turn ----------
function cbSize() {
  const r = cbWorld.getBoundingClientRect();
  if (r.width) cbWorld.style.setProperty('--cs', Math.round(Math.min(r.height * 0.34, r.width * 0.3)) + 'px');
}
function cbLoop(now) {
  CB.raf = requestAnimationFrame(cbLoop);
  const dt = Math.min(50, now - (CB.last || now));
  CB.last = now;
  if (theme !== 'cube') return;
  CB.ry += (dt / 1000) * (CB.spin + CB.boost);
  CB.boost *= Math.pow(0.2, dt / 1000);
  cbCube.style.transform = `rotateX(${CB.rx}deg) rotateY(${CB.ry}deg)`;
  const t = CB.frozen != null ? CB.frozen : GAME.playing() && CB.t0 ? (Date.now() - CB.t0) / 1000 : 0;
  $('#cbTime').textContent = t < 600 ? t.toFixed(2) : '9:59.99';
}

function cbReward(tile) {
  if (CB.kind === 'real') {
    flyFood(
      tile,
      () => {
        rcRunTo(rcMile(), false);
      },
      { svg: CB_BIT_SVG, target: () => cbCube.getBoundingClientRect(), noMouth: 1 }
    );
    return;
  }
  const left = cbLeftFor(cbTarget());
  flyFood(
    tile,
    () => {
      CB.boost = 120;
      const n = cbSolveTo(left, true);
      if (!n) tone(988, 0, 0.15, 'triangle', 0.08);
      setTimeout(() => tone(1319, 0, 0.12, 'sine', 0.07, 1760), n * 90 + 250);
    },
    { svg: CB_BIT_SVG, target: () => cbCube.getBoundingClientRect(), noMouth: 1 }
  );
}
const CB_BIT_SVG =
  '<rect x="18" y="18" width="64" height="64" rx="12" fill="#111"/><rect x="24" y="24" width="24" height="24" rx="5" fill="#2fbf71"/><rect x="52" y="24" width="24" height="24" rx="5" fill="#ffd23f"/><rect x="24" y="52" width="24" height="24" rx="5" fill="#e63946"/><rect x="52" y="52" width="24" height="24" rx="5" fill="#3a86ff"/>';

function cbConfetti(n) {
  const r = cbCube.getBoundingClientRect(),
    w = cbWorld.getBoundingClientRect(),
    cx = r.left - w.left + r.width / 2,
    cy = r.top - w.top + r.height / 2;
  for (let i = 0; i < (n || 40); i++) {
    const b = document.createElement('i');
    b.className = 'cbBit';
    b.style.background = CB_FACES[i % 6][2];
    b.style.left = cx + 'px';
    b.style.top = cy + 'px';
    const a = Math.random() * 6.28,
      d = 120 + Math.random() * 260;
    b.style.setProperty('--dx', Math.cos(a) * d + 'px');
    b.style.setProperty('--dy', Math.sin(a) * d - 60 + 'px');
    b.style.setProperty('--r', Math.random() * 720 - 360 + 'deg');
    cbFx.appendChild(b);
    setTimeout(() => b.remove(), 1450);
  }
}
function cbFanfare(t) {
  [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, (t || 0) + i * 0.08, 0.5, 'triangle', 0.11));
  [523, 659, 784, 1047].forEach(f => tone(f, (t || 0) + 0.5, 1.2, 'sine', 0.06));
}

function cubeFinish(perfect, mode) {
  if (CB.kind === 'real') return rcFinish(perfect, mode);
  CB.ending = true;
  CB.timers.forEach(clearTimeout);
  CB.timers = [];
  if (!perfect) {
    CB.boost = 200;
    [523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.15, 'triangle', 0.08));
    return 900;
  }
  app.classList.add('biting');
  CB.frozen = CB.t0 ? (Date.now() - CB.t0) / 1000 : 0;
  cbAt(200, () => {
    CB.boost = 300;
    cbSolveTo(0, true);
  });
  cbAt(1600, () => {
    cbWorld.classList.add('solved');
    CB.boost = 900;
    cbFanfare();
    ding(0.3);
    $('#cbTimer').classList.add('press');
    cbShow(true);
  });
  if (mode === 'burst') {
    // the cube pops open into its six faces, hangs there, then snaps back together
    cbAt(2700, () => {
      cbWorld.style.setProperty('--gap', `calc(var(--cs) * .55)`);
      sweep(300, 900, 0.5, 'sine', 0.08);
      cbConfetti(30);
    });
    cbAt(3300, () => {
      CB.rx = -24;
      CB.boost = -200;
    });
    cbAt(4700, () => {
      cbWorld.style.setProperty('--gap', '0px');
      [0, 0.09, 0.18].forEach(t => tone(1500, t, 0.05, 'square', 0.06));
      noiseBurst(0.1, 0.12, 0.2);
    });
    cbAt(5400, () => {
      CB.boost = 1200;
      cbConfetti(60);
      cbFanfare();
    });
    return 7400;
  }
  cbAt(2000, () => cbConfetti(50));
  [4, 13, 22, 31].forEach((k, i) => cbAt(2700 + i * 560, () => cbRipple(CB.els[k])));
  cbAt(4900, () => {
    CB.boost = 1000;
    cbConfetti(60);
    cbFanfare();
  });
  return 6600;
}
function cubeReset() {
  CB.timers.forEach(clearTimeout);
  CB.timers = [];
  CB.ending = false;
  CB.boost = 0;
  CB.t0 = 0;
  CB.frozen = null;
  cbWorld.classList.remove('solved');
  cbShow(false);
  cbCat.classList.remove('up');
  cbCat.firstElementChild.getAnimations().forEach(a => a.cancel());
  cbWorld.style.setProperty('--gap', '0px');
  cbFx.innerHTML = '';
  $('#cbTimer').classList.remove('press');
  CB.gen++;
  CB.kind = CB.kind === 'real' ? 'magic' : 'real';
  cbWorld.classList.toggle('real', CB.kind === 'real');
  if (CB.kind === 'real') {
    CB.spin = 0;
    CB.rx = -28;
    CB.ry = -38;
    rcBuild();
    RC.spread = 0;
    RC.scr = rcScramble(25);
    rcFresh();
  } else {
    CB.spin = 8;
    cbBuild();
    cbScramble();
  }
}
function cubeSync() {
  if (CB.ending) return;
  cbSize();
  if (GAME.playing() && !CB.t0) CB.t0 = Date.now();
  if (CB.kind === 'real') {
    rcSync();
    return;
  }
  // keep the stickers matching progress (channel switches can change it)
  const left = cbLeftFor(cbTarget());
  if (cbWrong().length > left) cbSolveTo(left, false);
  else if (cbWrong().length < left) {
    cbScramble();
    cbSolveTo(left, false);
  }
}

// ---------- things to tap during play time ----------
$('#cbTimer').addEventListener('pointerdown', () => {
  ac();
  retrigger($('#cbTimer'), 'press', 300);
  tone(1760, 0, 0.08, 'square', 0.05);
  tone(2350, 0.1, 0.1, 'square', 0.05);
  logTap('timer');
  if (!cbLive()) return;
  if (CB.kind === 'real') cbShowOff();
  else {
    [4, 13, 22, 31].forEach((k, i) => cbAt(i * 260, () => cbLive() && cbRipple(CB.els[k])));
    CB.boost = 900;
  }
});
$('#cbLamp').addEventListener('pointerdown', () => {
  ac();
  cbWorld.classList.toggle('dark');
  tone(cbWorld.classList.contains('dark') ? 300 : 600, 0, 0.06, 'square', 0.06);
  noiseBurst(0.03, 0.08);
  logTap('lamp');
});
addEventListener('resize', () => {
  if (theme === 'cube') cbSize();
});

// ================= the real cube =================
const RC = { cubies: [], busy: false, dirty: false, plan: null, pi: 0, scr: [], spread: 0, gen: 0 };
const RC_COL = { U: '#f4f4f4', D: '#ffd23f', F: '#2fbf71', B: '#3a86ff', R: '#e63946', L: '#ff8c42' };
const RC_FROT = {
  F: '',
  B: 'rotateY(180deg)',
  R: 'rotateY(90deg)',
  L: 'rotateY(-90deg)',
  U: 'rotateX(90deg)',
  D: 'rotateX(-90deg)',
};
const rcMile = () => Math.round(cbTarget() * 16);
function rcBuild() {
  RC.cubies = [];
  let h = '';
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        if (!x && !y && !z) continue;
        const home = [x, y, z];
        RC.cubies.push({
          home,
          pos: home.slice(),
          M: [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
        });
        h +=
          '<div class="rcCubie">' +
          RC_FACES.split('')
            .map(f => {
              const n = RC_N[f],
                a = n.findIndex(v => v);
              const on = home[a] === n[a];
              return `<div class="rcF${on ? ' on' : ''}" data-f="${f}" style="--fr:${RC_FROT[f] || 'rotateY(0deg)'};${on ? '--k:' + RC_COL[f] : ''}"></div>`;
            })
            .join('') +
          '</div>';
      }
  cbCube.innerHTML = h;
  const els = [...cbCube.querySelectorAll('.rcCubie')];
  RC.cubies.forEach((c, i) => {
    c.el = els[i];
    els[i].rc = c;
  });
  RC.cubies.forEach(c => (c.el.style.transform = rcTf(c)));
}
// world transform of a piece: its place, then its own turned orientation (M holds the turned x, y, z axes)
function rcTf(c, extra) {
  const k = 1 + RC.spread,
    M = c.M;
  return `${extra || ''} translate3d(calc(var(--c) * ${c.pos[0] * k}),calc(var(--c) * ${c.pos[1] * k}),calc(var(--c) * ${c.pos[2] * k})) matrix3d(${M[0][0]},${M[0][1]},${M[0][2]},0,${M[1][0]},${M[1][1]},${M[1][2]},0,${M[2][0]},${M[2][1]},${M[2][2]},0,0,0,0,1)`;
}
const rcWorldN = (c, f) => {
  const n = RC_N[f],
    M = c.M;
  return [0, 1, 2].map(i => n[0] * M[0][i] + n[1] * M[1][i] + n[2] * M[2][i]);
};
// the 54 sticker colours as the solver sees them (named by the centre they match, so slices are fine)
function rcState() {
  const st = new Array(54);
  RC.cubies.forEach(c =>
    RC_FACES.split('').forEach(f => {
      const n = RC_N[f],
        a = n.findIndex(v => v);
      if (c.home[a] === n[a]) st[rcIdx(c.pos, rcWorldN(c, f))] = f;
    })
  );
  const map = {};
  RC_FACES.split('').forEach(X => (map[st[rcIdx(RC_N[X], RC_N[X])]] = X));
  return st.map(c => map[c]);
}
function rcModelTurn(ax, l, s, q) {
  RC.cubies.forEach(c => {
    if (c.pos[ax] !== l) return;
    for (let i = 0; i < q; i++) {
      c.pos = rcRot(c.pos, ax, s);
      c.M = c.M.map(v => rcRot(v, ax, s));
    }
  });
}
const rcMoveSpec = m => {
  const t = RC_TURN[m[0]],
    q = m.endsWith("'") ? 3 : m.endsWith('2') ? 2 : 1;
  return q === 3 ? [t.ax, t.l, -t.s, 1] : [t.ax, t.l, t.s, q];
};
// one animated layer turn
function rcTurn(ax, l, s, q, dur) {
  return new Promise(res => {
    const axis = ['1,0,0', '0,1,0', '0,0,1'][ax],
      ang = s * 90 * q,
      layer = RC.cubies.filter(c => c.pos[ax] === l);
    layer.forEach(c => {
      c.el.style.transition = 'none';
      c.el.style.transform = rcTf(c, `rotate3d(${axis},0deg)`);
    });
    void cbCube.offsetWidth;
    layer.forEach(c => {
      c.el.style.transition = `transform ${dur}ms cubic-bezier(.4,0,.3,1)`;
      c.el.style.transform = rcTf(c, `rotate3d(${axis},${ang}deg)`);
    });
    tone(1500 + Math.random() * 500, 0, 0.03, 'square', 0.03);
    noiseBurst(0.035, 0.05);
    setTimeout(() => {
      rcModelTurn(ax, l, s, q);
      layer.forEach(c => {
        c.el.style.transition = 'none';
        c.el.style.transform = rcTf(c);
      });
      res();
    }, dur + 10);
  });
}
function rcRenderAll() {
  RC.cubies.forEach(c => {
    c.el.style.transition = 'none';
    c.el.style.transform = rcTf(c);
  });
}
// back to this game's scramble, with a fresh plan
function rcFresh() {
  RC.cubies.forEach(c => {
    c.pos = c.home.slice();
    c.M = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
  });
  RC.scr.forEach(m => rcModelTurn(...rcMoveSpec(m)));
  RC.plan = rcSolve(rcState());
  RC.pi = 0;
  RC.dirty = false;
  rcRenderAll();
}
const rcEnd = m => (m <= 0 || !RC.plan ? 0 : RC.plan.marks[Math.min(16, m) - 1]);
// play the solve up to milestone m (from wherever the cube is, if he has turned it)
async function rcRunTo(m, fast) {
  if (RC.busy) {
    RC.want = Math.max(RC.want || 0, m);
    return;
  }
  RC.busy = true;
  const gen = CB.gen;
  try {
    if (RC.dirty || !RC.plan) {
      RC.plan = rcSolve(rcState());
      RC.pi = 0;
      RC.dirty = false;
    }
    if (!RC.plan) return;
    const end = rcEnd(m),
      n = end - RC.pi;
    if (n <= 0) {
      tone(988, 0, 0.15, 'triangle', 0.08);
      return;
    }
    const dur = fast ? 60 : Math.max(45, Math.min(170, 1800 / n));
    while (RC.pi < end && gen === CB.gen) {
      // he started turning it himself: finish this part instantly and let him play
      if (RC.skip) {
        while (RC.pi < end) {
          rcModelTurn(...rcMoveSpec(RC.plan.moves[RC.pi]));
          RC.pi++;
        }
        rcRenderAll();
        break;
      }
      const [ax, l, s, q] = rcMoveSpec(RC.plan.moves[RC.pi]);
      await rcTurn(ax, l, s, q, dur * (q === 2 ? 1.4 : 1));
      RC.pi++;
    }
    if (gen === CB.gen) {
      CB.boost = 40;
      tone(1319, 0, 0.12, 'sine', 0.07, 1760);
    }
  } finally {
    RC.busy = false;
    RC.skip = false;
    if (RC.want && gen === CB.gen) {
      const w = RC.want;
      RC.want = 0;
      rcRunTo(w, fast);
    } else RC.want = 0;
    const ps = RC.pendingSwipe;
    RC.pendingSwipe = null;
    if (ps && gen === CB.gen && !CB.ending) rcSwipe(...ps);
  }
}
function rcSync() {
  if (RC.busy || !RC.plan) return;
  const end = rcEnd(rcMile());
  if (RC.dirty) return; // his twists stay; the next answer re-plans
  if (end < RC.pi) rcFresh();
  while (RC.pi < end) {
    rcModelTurn(...rcMoveSpec(RC.plan.moves[RC.pi]));
    RC.pi++;
  }
  rcRenderAll();
}
function rcFinish(perfect, mode) {
  CB.ending = true;
  CB.timers.forEach(clearTimeout);
  CB.timers = [];
  if (!perfect) {
    CB.boost = 200;
    [523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.15, 'triangle', 0.08));
    return 900;
  }
  app.classList.add('biting');
  CB.frozen = CB.t0 ? (Date.now() - CB.t0) / 1000 : 0;
  return (async () => {
    const gen = CB.gen;
    while (RC.busy && gen === CB.gen) await new Promise(r => setTimeout(r, 60));
    RC.want = 0;
    RC.skip = false;
    RC.pendingSwipe = null;
    await rcRunTo(16, true);
    if (gen !== CB.gen) return 0;
    cbWorld.classList.add('solved');
    CB.boost = 900;
    cbFanfare();
    ding(0.3);
    $('#cbTimer').classList.add('press');
    cbShow(true);
    if (mode === 'burst') {
      cbAt(1000, () => {
        RC.spread = 0.55;
        RC.cubies.forEach(c => {
          c.el.style.transition = 'transform .7s cubic-bezier(.3,1.4,.5,1)';
          c.el.style.transform = rcTf(c);
        });
        sweep(300, 900, 0.5, 'sine', 0.08);
        cbConfetti(30);
      });
      cbAt(1600, () => {
        CB.rx = -24;
        CB.boost = -200;
      });
      cbAt(3000, () => {
        RC.spread = 0;
        RC.cubies.forEach(c => (c.el.style.transform = rcTf(c)));
        [0, 0.09, 0.18].forEach(t => tone(1500, t, 0.05, 'square', 0.06));
        noiseBurst(0.1, 0.12, 0.2);
      });
      cbAt(3700, () => {
        CB.boost = 1200;
        cbConfetti(60);
        cbFanfare();
      });
      return 5800;
    }
    cbAt(400, () => cbConfetti(50));
    // solved, so the slice turns make a checkerboard; hold it, then put it back
    cbAt(1000, async () => {
      const go = () => gen === CB.gen;
      if (!(await cbTurns(CB_SHOW, 300, go))) return;
      CB.boost = 500;
      cbConfetti(30);
      [784, 988, 1175].forEach((f, i) => tone(f, i * 0.08, 0.3, 'triangle', 0.1));
      await new Promise(r => setTimeout(r, 1200));
      if (!(await cbTurns(CB_SHOW, 220, go))) return;
      CB.boost = 1100;
      cbConfetti(60);
      cbFanfare();
    });
    return 6200;
  })();
}

// ---------- gestures: drag to spin the cube; on the real cube, swipe across it to turn a layer ----------
const rcView = () => new DOMMatrix(`rotateX(${CB.rx}deg) rotateY(${CB.ry}deg)`);
function rcSwipe(face, dx, dy) {
  const c = face.parentNode.rc,
    f = face.dataset.f,
    n = rcWorldN(c, f),
    P = [0, 1, 2].map(i => c.pos[i] + n[i] * 0.5),
    V = rcView();
  const proj = v => {
    const q = V.transformPoint(new DOMPoint(v[0], v[1], v[2]));
    return [q.x, q.y];
  };
  const p0 = proj(P),
    dl = Math.hypot(dx, dy);
  let best = null;
  for (const a of [0, 1, 2]) {
    if (n[a]) continue;
    const w = [0, 0, 0];
    w[a] = 1;
    const v = [w[1] * P[2] - w[2] * P[1], w[2] * P[0] - w[0] * P[2], w[0] * P[1] - w[1] * P[0]];
    const p1 = proj(P.map((x, i) => x + v[i] * 0.05)),
      ex = p1[0] - p0[0],
      ey = p1[1] - p0[1],
      el = Math.hypot(ex, ey) || 1,
      sc = (ex * dx + ey * dy) / (el * dl);
    if (!best || Math.abs(sc) > Math.abs(best.sc)) best = { a, sc };
  }
  if (!best || Math.abs(best.sc) < 0.4) return false;
  RC.dirty = true;
  RC.busy = true;
  rcTurn(best.a, c.pos[best.a], best.sc > 0 ? 1 : -1, 1, 170).then(() => {
    RC.busy = false;
  });
  logTap('cube turn');
  return true;
}
let cbDrag = null;
cbWorld.addEventListener('pointerdown', e => {
  if (e.target.closest('#cbLamp,#cbTimer,#cbCat') || CB.ending) return;
  ac();
  const face = CB.kind === 'real' && e.target.closest('.rcF');
  cbDrag = {
    x: e.clientX,
    y: e.clientY,
    lx: e.clientX,
    ly: e.clientY,
    lt: performance.now(),
    vx: 0,
    moved: false,
    face,
    done: false,
    onCube: !!e.target.closest('#cbCube'),
    st: e.target.closest('.cbFace s'),
    id: e.pointerId,
  };
  try {
    cbWorld.setPointerCapture(e.pointerId);
  } catch (err) {}
});
cbWorld.addEventListener('pointermove', e => {
  const d = cbDrag;
  if (!d || d.done || e.pointerId !== d.id) return;
  const dx = e.clientX - d.x,
    dy = e.clientY - d.y;
  if (d.face) {
    if (Math.hypot(dx, dy) > 14) {
      d.done = true;
      d.moved = true;
      if (!RC.busy) rcSwipe(d.face, dx, dy);
      else if (!CB.ending) {
        RC.skip = true;
        RC.pendingSwipe = [d.face, dx, dy];
      }
    }
    return;
  }
  if (!d.moved && Math.hypot(dx, dy) < 8) return;
  if (!d.moved) {
    d.moved = true;
    logTap('cube spin');
  }
  const now = performance.now(),
    mx = e.clientX - d.lx,
    my = e.clientY - d.ly;
  d.vx = (mx / Math.max(8, now - d.lt)) * 1000;
  d.lx = e.clientX;
  d.ly = e.clientY;
  d.lt = now;
  CB.ry += mx * 0.45;
  CB.rx = Math.max(-70, Math.min(70, CB.rx - my * 0.35));
  CB.boost = 0;
});
const cbUp = e => {
  const d = cbDrag;
  if (!d || e.pointerId !== d.id) return;
  cbDrag = null;
  if (!d.moved) {
    if (cbLive() && d.onCube) {
      if (d.face) cbPopPiece(d.face);
      else if (d.st) cbRipple(d.st);
      logTap('cube sticker');
    } else if (CB.kind === 'magic' && d.onCube) {
      CB.boost = CB.boost > 0 ? -600 : 600;
      CB.rx = CB.rx < -10 ? 18 : -24;
      sweep(400, 700, 0.25, 'triangle', 0.06);
      [0, 0.08, 0.16].forEach(t => tone(1900, t, 0.03, 'square', 0.03));
      logTap('cube');
    } else if (d.face) {
      tone(1700, 0, 0.03, 'square', 0.03);
    }
    return;
  }
  if (!d.face) CB.boost = Math.max(-900, Math.min(900, d.vx * 0.45));
};
cbWorld.addEventListener('pointerup', cbUp);
cbWorld.addEventListener('pointercancel', cbUp);

// ================= play time at the desk =================
// Between trials: every sticker plays a note (the magic cube ripples, the real one pops the piece out),
// the timer starts a show-off routine, and the cat wakes up to swat the cube. With the lamp off it all glows.
const cbLive = () => theme === 'cube' && GAME.playTime() && !CB.ending;
const CB_NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
function cbNote(i) {
  tone(CB_NOTES[i], 0, 0.35, 'triangle', 0.15);
  tone(CB_NOTES[i] * 2, 0, 0.2, 'sine', 0.05);
}
// magic cube: the sticker he touched flips, and the flip spreads across that side and round to the rest
function cbRipple(s) {
  const k = CB.els.indexOf(s);
  if (k < 0) return;
  const f = Math.floor(k / 9),
    r = Math.floor((k % 9) / 3),
    c = k % 3;
  cbNote(k % 9);
  [2, 4].forEach((n, j) => tone(CB_NOTES[(k + n) % 9], 0.1 + j * 0.09, 0.25, 'triangle', 0.07));
  CB.els.forEach((el, i) => {
    const same = Math.floor(i / 9) === f,
      d = same ? Math.hypot(Math.floor((i % 9) / 3) - r, (i % 3) - c) * 85 : 260 + ((i * 37) % 9) * 45;
    el.animate(
      [
        { transform: 'none', filter: 'brightness(1)' },
        { transform: 'scale(.45) rotate(90deg)', filter: 'brightness(1.9)' },
        { transform: 'scale(1.06) rotate(180deg)', filter: 'brightness(1.3)', offset: 0.8 },
        { transform: 'rotate(180deg)', filter: 'brightness(1)' },
      ],
      { duration: 420, delay: d, easing: 'ease-out' }
    );
  });
  CB.boost = (c - 1) * 220 || 60;
}
// real cube: the piece under the finger pops out and springs back
function cbPopPiece(face) {
  const c = face.parentNode.rc,
    s = face.dataset.f;
  if (!c || RC.busy) return;
  cbNote((c.home[0] + 1) * 3 + ((c.home[1] + 1 + RC_FACES.indexOf(s)) % 3));
  c.el.style.transition = 'transform .13s ease-out';
  c.el.style.transform = rcTf({ pos: c.pos.map(v => v * 1.5), M: c.M });
  const back = () => {
    if (RC.busy) return void setTimeout(back, 120);
    c.el.style.transition = 'transform .4s cubic-bezier(.3,1.9,.5,1)';
    c.el.style.transform = rcTf(c);
  };
  setTimeout(back, 150);
}
// the show-off: a flurry of slice turns there and back, so the puzzle ends exactly as he left it
const CB_SHOW = [
  [0, 0, 1, 2],
  [1, 0, 1, 2],
  [2, 0, 1, 2],
];
async function cbTurns(list, dur, go) {
  for (const m of list) {
    if (!go()) return false;
    await rcTurn(...m, dur);
  }
  return true;
}
async function cbShowOff() {
  if (RC.busy) return;
  RC.busy = true;
  RC.skip = false;
  const gen = CB.gen,
    was = RC.cubies.map(c => ({ pos: c.pos.slice(), M: c.M.map(v => v.slice()) })),
    go = () => gen === CB.gen && !RC.skip && cbLive(),
    twist = [
      [0, 1, 1, 1],
      [0, -1, -1, 1],
      [1, 1, 1, 1],
      [1, -1, -1, 1],
    ],
    undo = l => l.map(([a, b, s, q]) => [a, b, -s, q]).reverse();
  CB.boost = 520;
  [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.16, 0.2, 'square', 0.05));
  try {
    const all = [...CB_SHOW, ...twist, ...undo(twist), ...undo(CB_SHOW)];
    const ok = await cbTurns(all, 125, go);
    if (ok) {
      cbConfetti(24);
      [1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.07, 0.3, 'triangle', 0.1));
    }
  } finally {
    if (gen === CB.gen) {
      RC.cubies.forEach((c, i) => Object.assign(c, { pos: was[i].pos, M: was[i].M }));
      rcRenderAll();
      RC.busy = false;
      RC.skip = false;
      const w = RC.want,
        ps = RC.pendingSwipe;
      RC.want = 0;
      RC.pendingSwipe = null;
      if (w) rcRunTo(w, false);
      else if (ps && !CB.ending) rcSwipe(...ps);
    }
  }
}
// the cat: asleep on the desk until he taps it, then it leaps up and gives the cube a good swat
const cbCat = $('#cbCat');
function cbMeow(a) {
  sweep(a ? 620 : 520, a ? 1050 : 820, 0.16, 'triangle', 0.16, 0, 9, 25);
  sweep(a ? 1050 : 820, a ? 480 : 430, 0.3, 'triangle', 0.16, 0.16, 9, 25);
}
cbCat.addEventListener('pointerdown', () => {
  if (CB.ending || cbCat.classList.contains('up')) return;
  ac();
  logTap('cat');
  const live = cbLive();
  cbCat.classList.add('up');
  cbMeow(live);
  clearTimeout(CB.catT);
  CB.catT = setTimeout(() => cbCat.classList.remove('up'), live ? 1900 : 1000);
  if (!live) return;
  const a = cbCat.getBoundingClientRect(),
    b = cbCube.getBoundingClientRect(),
    dx = b.right - a.left - a.width * 0.35,
    dy = b.top + b.height * 0.55 - (a.top + a.height / 2);
  cbCat.firstElementChild.animate(
    [
      { transform: 'none', easing: 'ease-out' },
      { transform: 'scale(1.06,.86)', offset: 0.14, easing: 'cubic-bezier(.3,.6,.5,1)' },
      { transform: `translate(${dx}px,${dy - 40}px) rotate(-16deg)`, offset: 0.36 },
      { transform: `translate(${dx - 18}px,${dy}px) rotate(12deg)`, offset: 0.46, easing: 'ease-in' },
      { transform: 'translate(0,0) scale(1.06,.9)', offset: 0.78 },
      { transform: 'none' },
    ],
    { duration: 1500 }
  );
  cbAt(620, () => {
    if (!cbLive()) return;
    noiseBurst(0.12, 0.18);
    sweep(500, 1400, 0.4, 'sine', 0.12);
    CB.boost = -1100;
    cbConfetti(14);
    if (CB.kind === 'magic') cbRipple(CB.els[4]);
  });
  cbAt(1170, () => tone(110, 0, 0.12, 'sine', 0.25, 60));
});

// ---------- the light show at the end: lamp off, the cube glows and throws beams round the room ----------
function cbShow(on) {
  cbWorld.classList.toggle('show', !!on);
}

window.__cube = { CB, RC, run: rcRunTo, sync: cubeSync, state: rcState, solved: () => rcIsSolved(rcState()) }; // for tests

registerChannel('cube', {
  name: 'Cube',
  thumb: `<rect width="160" height="100" fill="#34446b"/><circle cx="26" cy="24" r="16" fill="#3d4f7c"/><circle cx="138" cy="30" r="10" fill="#3d4f7c"/><rect y="72" width="160" height="28" fill="#a8744a"/><rect y="72" width="160" height="4" fill="#c48a5a"/><ellipse cx="80" cy="84" rx="46" ry="6" fill="#7a5233" opacity=".6"/><path d="M80 13L125.1 39.5L125.1 90.5L80.0 117.0L34.9 90.5L34.9 39.5Z" fill="#1d2230"/><path d="M80.0 15.4L92.3 22.5L80.0 29.6L67.7 22.5Z" fill="#f4f4f4"/><path d="M65.3 23.9L77.6 31.0L65.3 38.1L53.0 31.0Z" fill="#f4f4f4"/><path d="M50.6 32.4L62.9 39.5L50.6 46.6L38.3 39.5Z" fill="#f4f4f4"/><path d="M94.7 23.9L107.0 31.0L94.7 38.1L82.4 31.0Z" fill="#f4f4f4"/><path d="M80.0 32.4L92.3 39.5L80.0 46.6L67.7 39.5Z" fill="#f4f4f4"/><path d="M65.3 40.9L77.6 48.0L65.3 55.1L53.0 48.0Z" fill="#f4f4f4"/><path d="M109.4 32.4L121.7 39.5L109.4 46.6L97.1 39.5Z" fill="#f4f4f4"/><path d="M94.7 40.9L107.0 48.0L94.7 55.1L82.4 48.0Z" fill="#f4f4f4"/><path d="M80.0 49.4L92.3 56.5L80.0 63.6L67.7 56.5Z" fill="#f4f4f4"/><path d="M37.1 41.5L49.4 48.7L49.4 63.0L37.1 55.8Z" fill="#2fbf71"/><path d="M37.1 58.5L49.4 65.7L49.4 80.0L37.1 72.8Z" fill="#2fbf71"/><path d="M37.1 75.5L49.4 82.7L49.4 97.0L37.1 89.8Z" fill="#2fbf71"/><path d="M51.8 50.0L64.1 57.2L64.1 71.5L51.8 64.3Z" fill="#2fbf71"/><path d="M51.8 67.0L64.1 74.2L64.1 88.5L51.8 81.3Z" fill="#2fbf71"/><path d="M51.8 84.0L64.1 91.2L64.1 105.5L51.8 98.3Z" fill="#2fbf71"/><path d="M66.5 58.5L78.8 65.7L78.8 80.0L66.5 72.8Z" fill="#2fbf71"/><path d="M66.5 75.5L78.8 82.7L78.8 97.0L66.5 89.8Z" fill="#2fbf71"/><path d="M66.5 92.5L78.8 99.7L78.8 114.0L66.5 106.8Z" fill="#2fbf71"/><path d="M81.2 65.7L93.5 58.5L93.5 72.8L81.2 80.0Z" fill="#e63946"/><path d="M81.2 82.7L93.5 75.5L93.5 89.8L81.2 97.0Z" fill="#e63946"/><path d="M81.2 99.7L93.5 92.5L93.5 106.8L81.2 114.0Z" fill="#e63946"/><path d="M95.9 57.2L108.2 50.0L108.2 64.3L95.9 71.5Z" fill="#e63946"/><path d="M95.9 74.2L108.2 67.0L108.2 81.3L95.9 88.5Z" fill="#e63946"/><path d="M95.9 91.2L108.2 84.0L108.2 98.3L95.9 105.5Z" fill="#e63946"/><path d="M110.6 48.7L122.9 41.5L122.9 55.8L110.6 63.0Z" fill="#e63946"/><path d="M110.6 65.7L122.9 58.5L122.9 72.8L110.6 80.0Z" fill="#e63946"/><path d="M110.6 82.7L122.9 75.5L122.9 89.8L110.6 97.0Z" fill="#e63946"/><path d="M58 22l3-6 3 6-6-3h6z" fill="#ffd23f" opacity=".9"/>`,
  label: 'Cube cam 6',
  lead: 'Listen carefully and solve the cube!',
  win: 'Solved! Every side matches!',
  soso: 'Nice cubing!',
  again: 'Scramble again',
  endings: [
    ['plain', 'Solve + spin'],
    ['burst', 'Pop open and snap back'],
  ],
  init() {
    cubeReset();
    cbSize();
    requestAnimationFrame(cbLoop);
  },
  reset() {
    cubeReset();
  },
  sync() {
    cubeSync();
  },
  idle() {
    cubeSync();
  },
  reward(tile) {
    cbReward(tile);
  },
  pickEnding(perfect) {
    if (!perfect) return '';
    return Math.random() < 0.15 ? 'burst' : 'plain';
  },
  finish(perfect, mode) {
    return cubeFinish(perfect, mode);
  },
});
