// ================= cube channel =================
// A close-up of a desk at night. The puzzle cube hovers over a display pad; every first-try correct answer
// plays the next part of a beginner's-method solve (rubik.js), 16 milestones in all. The solving is always
// automatic: the player can't turn the layers, only turn the whole cube by dragging, any way he likes, to look
// at it from every side. Everything is drawn to one scale, set by the cube (about 6 cm): the clock is twice as
// wide, and the cat's head nearly so.
const cbWorld = $('#cubeWorld'),
  cbCube = $('#cbCube'),
  cbFx = $('#cbFx'),
  cbCat = $('#cbCat');
const CB = {
  V: new DOMMatrix(), // which way the cube is facing
  boost: 0, // turning speed left and right, degrees a second
  pitch: 0, // and up and down
  timers: [],
  ending: false,
  t0: 0,
  last: 0,
  gen: 0,
  open: 0, // the scene is his from the moment an answer lands (until this time, then for as long as play time lasts)
};
const CB_COLS = ['#2fbf71', '#e63946', '#3a86ff', '#ff8c42', '#f4f4f4', '#ffd23f'];
const cbAt = (ms, fn) => CB.timers.push(setTimeout(fn, ms));
const cbTarget = () => GAME.progress();
const cbLive = () => theme === 'cube' && !CB.ending && (GAME.playTime() || performance.now() < CB.open);

// ---------- where things stand ----------
// Scene units. The back edge of the desk is y = 400 in both layouts. cube: centre x, y and edge.
const CB_WIDE = {
    box: [0, 0, 1000, 620],
    cube: [500, 262, 158],
    cat: [0, 0, 1],
    clock: [0, 0, 1],
    lamp: [0, 0, 1],
  },
  CB_TALL = {
    box: [190, -290, 620, 1202],
    cube: [392, 252, 158],
    cat: [-128, 0, 1],
    clock: [176, 292, 0.8],
    lamp: [40, -150, 1],
  };
function cbSize() {
  const r = cbWorld.getBoundingClientRect();
  if (!r.width) return;
  const L = (CB.L = r.height > r.width ? CB_TALL : CB_WIDE),
    [x, y, w, h] = L.box,
    k = Math.min(r.width / w, r.height / h);
  CB.k = k;
  cbWorld.querySelectorAll('.cbArt').forEach(s => s.setAttribute('viewBox', L.box.join(' ')));
  const put = (sel, [tx, ty, s]) =>
    cbWorld.querySelectorAll(sel).forEach(g => g.setAttribute('transform', `translate(${tx} ${ty}) scale(${s})`));
  put('.cbCatAt', L.cat);
  put('.cbClockAt', L.clock);
  put('.cbLampAt', L.lamp);
  put('.cbPadAt', [L.cube[0] - 500, 0, 1]);
  // the lamp's light: from the two ends of its mouth to either side of the pad
  const [lx, ly] = L.lamp,
    px = L.cube[0];
  $('#cbBeam').setAttribute(
    'd',
    `M${202 + lx} ${214 + ly}L${384 + lx} ${72 + ly}L${px + 150} 468Q${px} 520 ${px - 150} 468Z`
  );
  const st = cbWorld.style;
  st.setProperty('--cs', Math.round(L.cube[2] * k) + 'px');
  st.setProperty('--cx', r.width / 2 + (L.cube[0] - x - w / 2) * k + 'px');
  st.setProperty('--cy', r.height / 2 + (L.cube[1] - y - h / 2) * k + 'px');
}
const cbHomeView = () => new DOMMatrix().rotateAxisAngle(1, 0, 0, -26).rotateAxisAngle(0, 1, 0, -36);
// turn the cube as seen from the front, whichever way it is facing now
function cbTurnView(yaw, pitch) {
  CB.V = new DOMMatrix().rotateAxisAngle(0, 1, 0, yaw).rotateAxisAngle(1, 0, 0, pitch).multiply(CB.V);
}
function cbLoop(now) {
  if (theme !== 'cube') return setTimeout(cbLoop, 100, now); // resting while another channel is on
  requestAnimationFrame(cbLoop);
  const dt = Math.min(50, now - (CB.last || now)) / 1000;
  CB.last = now;
  if (!cbDrag && (Math.abs(CB.boost) > 1 || Math.abs(CB.pitch) > 1)) {
    // at the ending it spins upright, like a top
    if (CB.ending) CB.V = CB.V.rotateAxisAngle(0, 1, 0, CB.boost * dt);
    else cbTurnView(CB.boost * dt, CB.pitch * dt);
    // it glides in play time and at the ending; once a trial starts it settles at once
    const calm = !CB.ending && !cbLive();
    CB.boost *= Math.pow(calm ? 1e-7 : 0.2, dt);
    CB.pitch *= Math.pow(calm ? 1e-7 : 0.12, dt);
  }
  cbCube.style.transform = CB.V.toString();
  const t = CB.frozen != null ? CB.frozen : GAME.playing() && CB.t0 ? (Date.now() - CB.t0) / 1000 : 0,
    s = CB.frozen != null ? Math.min(t, 599.99).toFixed(2) : Math.min(t, 599.9).toFixed(1);
  if (s !== CB.shown) $('#cbTime').textContent = CB.shown = s;
}
function cbConfetti(n) {
  const r = cbCube.getBoundingClientRect(),
    w = cbWorld.getBoundingClientRect(),
    cx = r.left - w.left + r.width / 2,
    cy = r.top - w.top + r.height / 2;
  for (let i = 0; i < (n || 40); i++) {
    const b = document.createElement('i');
    b.className = 'cbBit';
    b.style.background = CB_COLS[i % 6];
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

// ================= the cube =================
const RC = { cubies: [], busy: false, plan: null, pi: 0, scr: [], spread: 0 };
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
  // While no layer is turning the pieces' inner sides can't be seen, so they are put away and a plain black
  // core fills the gaps between the pieces (.whole). rcSh: the sheen over each side once it is solved.
  const six = cls => RC_FACES.split('').map(f => `<div class="${cls}" style="--fr:${RC_FROT[f] || 'rotateY(0deg)'}"></div>`).join('');
  cbCube.innerHTML = h + six('rcCore') + six('rcSh');
  cbCube.classList.add('whole');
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
// the pieces are about to move: show their inner sides; put them away again once all is still
function rcApart() {
  cbCube.classList.remove('whole');
  clearTimeout(RC.still);
  RC.still = setTimeout(rcStill, 600);
}
function rcStill() {
  if (RC.spread) RC.still = setTimeout(rcStill, 600);
  else cbCube.classList.add('whole');
}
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
    rcApart();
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
  rcRenderAll();
}
const rcEnd = m => (m <= 0 || !RC.plan ? 0 : RC.plan.marks[Math.min(16, m) - 1]);
// play the solve up to milestone m
async function rcRunTo(m, fast) {
  if (RC.busy) {
    RC.want = Math.max(RC.want || 0, m);
    return;
  }
  RC.busy = true;
  const gen = CB.gen;
  try {
    const end = rcEnd(m),
      n = end - RC.pi;
    if (n <= 0) {
      tone(988, 0, 0.15, 'triangle', 0.08);
      return;
    }
    const dur = fast ? 60 : Math.max(45, Math.min(170, 1800 / n));
    while (RC.pi < end && gen === CB.gen) {
      const [ax, l, s, q] = rcMoveSpec(RC.plan.moves[RC.pi]);
      await rcTurn(ax, l, s, q, dur * (q === 2 ? 1.4 : 1));
      if (gen !== CB.gen) return;
      RC.pi++;
    }
    if (gen === CB.gen) tone(1319, 0, 0.12, 'sine', 0.07, 1760);
  } finally {
    if (gen === CB.gen) {
      RC.busy = false;
      const w = RC.want;
      RC.want = 0;
      if (w) rcRunTo(w, fast);
    }
  }
}
function cbReward() {
  CB.open = performance.now() + 2700;
  const gen = CB.gen;
  whenCardsClear(() => gen === CB.gen && rcRunTo(rcMile(), false));
}
function cubeReset() {
  CB.timers.forEach(clearTimeout);
  CB.gen++;
  Object.assign(CB, { timers: [], ending: false, boost: 0, pitch: 0, t0: 0, frozen: null, open: 0, V: cbHomeView() });
  cbDrag = null;
  cbWorld.classList.remove('solved', 'show', 'dark');
  cbFx.innerHTML = '';
  cbCatRest();
  Object.assign(RC, { busy: false, want: 0, spread: 0 });
  rcBuild();
  RC.scr = rcScramble(25);
  rcFresh();
}
// make the cube match his progress (switching channels mid-game, ending previews)
function cubeSync() {
  if (CB.ending) return;
  cbSize();
  if (GAME.playing() && !CB.t0) CB.t0 = Date.now();
  if (RC.busy || !RC.plan) return;
  const end = rcEnd(rcMile());
  if (end < RC.pi) rcFresh();
  while (RC.pi < end) {
    rcModelTurn(...rcMoveSpec(RC.plan.moves[RC.pi]));
    RC.pi++;
  }
  rcRenderAll();
}

// ---------- endings: lamp off, the cube glows and throws beams round the room ----------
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
function cubeFinish(perfect, mode) {
  CB.ending = true;
  cbDrag = null;
  CB.timers.forEach(clearTimeout);
  CB.timers = [];
  cbCatRest();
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
    CB.V = cbHomeView();
    await rcRunTo(16, true);
    if (gen !== CB.gen) return 0;
    cbWorld.classList.add('solved', 'show');
    CB.boost = 900;
    cbCat.classList.add('up', 'glad');
    cbMeow(true);
    cbFanfare();
    ding(0.3);
    if (mode === 'burst') {
      cbAt(1000, () => {
        RC.spread = 0.55;
        rcApart();
        RC.cubies.forEach(c => {
          c.el.style.transition = 'transform .7s cubic-bezier(.3,1.4,.5,1)';
          c.el.style.transform = rcTf(c);
        });
        sweep(300, 900, 0.5, 'sine', 0.08);
        cbConfetti(30);
      });
      cbAt(1600, () => {
        CB.boost = -200;
      });
      cbAt(3000, () => {
        RC.spread = 0;
        rcApart();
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

// ---------- looking at the cube: drag anywhere to turn it, let go and it glides to a stop ----------
let cbDrag = null;
cbWorld.addEventListener('pointerdown', e => {
  if (cbDrag || e.target.closest('.cbTap') || !cbLive()) return;
  ac();
  cbDrag = {
    x: e.clientX,
    y: e.clientY,
    lx: e.clientX,
    ly: e.clientY,
    lt: performance.now(),
    vx: 0,
    vy: 0,
    id: e.pointerId,
    face: e.target.closest('.rcF'),
  };
  CB.boost = CB.pitch = 0;
  try {
    cbWorld.setPointerCapture(e.pointerId);
  } catch (err) {}
});
cbWorld.addEventListener('pointermove', e => {
  const d = cbDrag;
  if (!d || e.pointerId !== d.id) return;
  if (!cbLive()) {
    cbDrag = null; // a trial has started
    return;
  }
  if (!d.moved) {
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return;
    d.moved = true;
    logTap('cube turned to look');
  }
  const now = performance.now(),
    // a drag as long as the cube is wide is a third of a turn, on any screen
    k = 120 / Math.max(60, CB.L.cube[2] * CB.k),
    mx = (e.clientX - d.lx) * k,
    my = (e.clientY - d.ly) * k,
    dt = Math.max(8, now - d.lt) / 1000;
  d.vx = d.vx * 0.6 + (mx / dt) * 0.4;
  d.vy = d.vy * 0.6 + (-my / dt) * 0.4;
  Object.assign(d, { lx: e.clientX, ly: e.clientY, lt: now });
  cbTurnView(mx, -my);
  cbLook(e.clientX, e.clientY);
});
const cbUp = e => {
  const d = cbDrag;
  if (!d || e.pointerId !== d.id) return;
  cbDrag = null;
  if (!cbLive()) return;
  if (!d.moved) {
    if (d.face) cbPopPiece(d.face);
    return;
  }
  if (performance.now() - d.lt > 90) return; // he stopped before letting go: it stays just so
  const lim = v => Math.max(-900, Math.min(900, v));
  CB.boost = lim(d.vx);
  CB.pitch = lim(d.vy);
};
cbWorld.addEventListener('pointerup', cbUp);
cbWorld.addEventListener('pointercancel', cbUp);

// ---------- other things to do in play time ----------
const CB_NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
// a tap on the cube: that piece pops out, plays its note and springs back where it was
function cbPopPiece(face) {
  const c = face.parentNode.rc,
    f = CB_NOTES[(c.home[0] + 1) * 3 + ((c.home[1] + 1 + RC_FACES.indexOf(face.dataset.f)) % 3)];
  tone(f, 0, 0.35, 'triangle', 0.15);
  tone(f * 2, 0, 0.2, 'sine', 0.05);
  logTap('cube sticker');
  if (RC.busy) return;
  const gen = CB.gen;
  c.el.style.transition = 'transform .13s ease-out';
  c.el.style.transform = rcTf({ pos: c.pos.map(v => v * 1.5), M: c.M });
  const back = () => {
    if (gen !== CB.gen) return;
    if (RC.busy) return void setTimeout(back, 120);
    c.el.style.transition = 'transform .4s cubic-bezier(.3,1.9,.5,1)';
    c.el.style.transform = rcTf(c);
  };
  setTimeout(back, 150);
}
// the clock sets off a show-off routine: slices there and back, so the puzzle ends exactly as it was
async function cbShowOff() {
  if (RC.busy) return;
  RC.busy = true;
  const gen = CB.gen,
    was = RC.cubies.map(c => ({ pos: c.pos.slice(), M: c.M.map(v => v.slice()) })),
    go = () => gen === CB.gen && !RC.want && cbLive(),
    twist = [
      [0, 1, 1, 1],
      [0, -1, -1, 1],
      [1, 1, 1, 1],
      [1, -1, -1, 1],
    ],
    undo = l => l.map(([a, b, s, q]) => [a, b, -s, q]).reverse();
  CB.boost = 520;
  [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.16, 0.2, 'square', 0.05));
  const ok = await cbTurns([...CB_SHOW, ...twist, ...undo(twist), ...undo(CB_SHOW)], 125, go);
  if (gen !== CB.gen) return;
  RC.cubies.forEach((c, i) => Object.assign(c, was[i]));
  rcRenderAll();
  RC.busy = false;
  if (ok) {
    cbConfetti(24);
    [1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.07, 0.3, 'triangle', 0.1));
  }
  const w = RC.want;
  RC.want = 0;
  if (w) rcRunTo(w, false);
}
$('#cbTimer').addEventListener('pointerdown', () => {
  if (!cbLive()) return;
  ac();
  retrigger($('#cbTimer'), 'press', 300);
  tone(1760, 0, 0.08, 'square', 0.05);
  tone(2350, 0.1, 0.1, 'square', 0.05);
  logTap('clock');
  cbShowOff();
});
$('#cbLamp').addEventListener('pointerdown', () => {
  if (!cbLive()) return;
  ac();
  cbWorld.classList.toggle('dark');
  tone(cbWorld.classList.contains('dark') ? 300 : 600, 0, 0.06, 'square', 0.06);
  noiseBurst(0.03, 0.08);
  logTap('lamp');
});
addEventListener('resize', () => {
  if (theme === 'cube') cbSize();
});

// ---------- the cat: dozing with its chin on the desk until he taps it ----------
function cbMeow(a) {
  sweep(a ? 620 : 520, a ? 1050 : 820, 0.16, 'triangle', 0.16, 0, 9, 25);
  sweep(a ? 1050 : 820, a ? 480 : 430, 0.3, 'triangle', 0.16, 0.16, 9, 25);
}
// its near arm runs from the shoulder to a paw at (x, y), both in the cat's own place in the scene
function cbArm(x, y) {
  const d = `M698 374Q${(698 + x) / 2 + (y - 374) * 0.12} ${(374 + y) / 2 + 24} ${x} ${y}`;
  $('#cbArm').setAttribute('d', d);
  const turn = Math.max(-70, Math.min(12, (y - 420) * 0.5));
  $('#cbPaw').setAttribute('transform', `translate(${x} ${y}) rotate(${turn})`);
}
// eyes on the finger, or on the cube
function cbLook(px, py) {
  const r = $('#cbHead').getBoundingClientRect(),
    dx = px - r.left - r.width / 2,
    dy = py - r.top - r.height / 2,
    d = Math.hypot(dx, dy) || 1;
  $('#cbPupils').setAttribute('transform', `translate(${((dx / d) * 11).toFixed(1)} ${((dy / d) * 8).toFixed(1)})`);
}
function cbCatRest() {
  clearTimeout(CB.catT);
  cancelAnimationFrame(CB.swat);
  cbCat.classList.remove('up', 'glad', 'meow');
  cbArm(712, 424);
}
cbCat.addEventListener('pointerdown', () => {
  if (!cbLive() || cbCat.classList.contains('up')) return;
  ac();
  logTap('cat');
  const gen = CB.gen,
    r = cbCube.getBoundingClientRect();
  cbCat.classList.add('up', 'meow');
  cbLook(r.left + r.width / 2, r.top + r.height / 2);
  cbMeow(true);
  cbAt(420, () => cbCat.classList.remove('meow'));
  // reach out, bat the cube, and take the paw back
  const [cx, cy, s] = CB.L.cube,
    tx = cx - CB.L.cat[0] + s * 0.86,
    ty = cy + 4,
    t0 = performance.now() + 430;
  let hit = false;
  // how far along the reach: a little wind-up, a quick strike, then back
  const reach = t =>
    t < 0.3 ? -0.18 * Math.sin((t / 0.3) * Math.PI) : t < 0.44 ? (t - 0.3) / 0.14 : Math.max(0, Math.min(1, 2 - t * 2));
  const step = now => {
    if (gen !== CB.gen || !cbCat.classList.contains('up')) return;
    if (!cbLive()) return cbCatRest();
    const t = Math.max(0, (now - t0) / 1000),
      k = reach(t),
      e = k > 0 ? k * k * (3 - 2 * k) : k;
    cbArm(712 + (tx - 712) * e, 424 + (ty - 424) * e);
    if (t > 0.42 && !hit) {
      hit = true;
      noiseBurst(0.12, 0.18);
      sweep(500, 1400, 0.4, 'sine', 0.12);
      CB.boost = -1100;
      CB.pitch = 160;
      cbConfetti(14);
    }
    if (t < 1.05) CB.swat = requestAnimationFrame(step);
  };
  CB.swat = requestAnimationFrame(step);
  CB.catT = setTimeout(cbCatRest, 2400);
});

window.__cube = { CB, RC, run: rcRunTo, sync: cubeSync, state: rcState, solved: () => rcIsSolved(rcState()) }; // for tests

registerChannel('cube', {
  name: 'Cube',
  thumb: `<rect width="160" height="100" fill="#2b3a86"/><circle cx="104" cy="14" r="7" fill="#fff3c4"/><g fill="#fff"><circle cx="60" cy="12" r="1"/><circle cx="84" cy="8" r="1"/><circle cx="14" cy="34" r="1"/></g><path d="M112 34L114 12 127 22ZM152 34L150 12 137 22Z" fill="#5d6884"/><ellipse cx="132" cy="42" rx="25" ry="21" fill="#5d6884"/><ellipse cx="122" cy="40" rx="6" ry="6.5" fill="#ffe07a"/><ellipse cx="142" cy="40" rx="6" ry="6.5" fill="#ffe07a"/><ellipse cx="120.5" cy="41" rx="3" ry="4.5" fill="#22283a"/><ellipse cx="140.5" cy="41" rx="3" ry="4.5" fill="#22283a"/><ellipse cx="132" cy="54" rx="11" ry="7" fill="#eef2f8"/><path d="M129.5 49h5l-2.5 3z" fill="#ff7eb6"/><rect y="64" width="160" height="36" fill="#c98f62"/><rect y="64" width="160" height="3" fill="#e0ab7c"/><ellipse cx="119" cy="67" rx="7" ry="5" fill="#eef2f8"/><ellipse cx="146" cy="67" rx="7" ry="5" fill="#eef2f8"/><rect x="8" y="46" width="44" height="28" rx="6" fill="#ff6b5b"/><rect x="12" y="51" width="36" height="14" rx="3" fill="#10161f"/><path d="M17 58h26" stroke="#8fff9f" stroke-width="4" stroke-dasharray="5 2"/><path d="M8 8L30 -2 44 20 26 32Z" fill="#ffb020"/><ellipse cx="80" cy="83" rx="24" ry="6" fill="#3a4463"/><ellipse cx="80" cy="83" rx="17" ry="4" fill="none" stroke="#6ff0ff" stroke-width="1.6"/><path d="M80 25L99.5 35V60L80 70 60.5 60V35Z" fill="#14161d"/><path d="M80 27l6 3-6 3-6-3z" fill="#3a86ff"/><path d="M74 30l6 3-6 3-6-3z" fill="#3a86ff"/><path d="M68 33l6 3-6 3-6-3z" fill="#f4f4f4"/><path d="M86 30l6 3-6 3-6-3z" fill="#e63946"/><path d="M80 33l6 3-6 3-6-3z" fill="#ffd23f"/><path d="M74 36l6 3-6 3-6-3z" fill="#f4f4f4"/><path d="M92 33l6 3-6 3-6-3z" fill="#ffd23f"/><path d="M86 36l6 3-6 3-6-3z" fill="#f4f4f4"/><path d="M80 39l6 3-6 3-6-3z" fill="#3a86ff"/><path d="M62 37l5.2 2.6v5.8l-5.2-2.6z" fill="#3a86ff"/><path d="M62 44l5.2 2.6v5.8l-5.2-2.6z" fill="#ff8c42"/><path d="M62 51l5.2 2.6v5.8l-5.2-2.6z" fill="#3a86ff"/><path d="M68 40l5.2 2.6v5.8l-5.2-2.6z" fill="#2fbf71"/><path d="M68 47l5.2 2.6v5.8l-5.2-2.6z" fill="#ff8c42"/><path d="M68 54l5.2 2.6v5.8l-5.2-2.6z" fill="#2fbf71"/><path d="M74 43l5.2 2.6v5.8l-5.2-2.6z" fill="#ff8c42"/><path d="M74 50l5.2 2.6v5.8l-5.2-2.6z" fill="#3a86ff"/><path d="M74 57l5.2 2.6v5.8l-5.2-2.6z" fill="#2fbf71"/><path d="M80.8 45.6l5.2-2.6v5.8l-5.2 2.6z" fill="#ffd23f"/><path d="M80.8 52.6l5.2-2.6v5.8l-5.2 2.6z" fill="#f4f4f4"/><path d="M80.8 59.6l5.2-2.6v5.8l-5.2 2.6z" fill="#ffd23f"/><path d="M86.8 42.6l5.2-2.6v5.8l-5.2 2.6z" fill="#e63946"/><path d="M86.8 49.6l5.2-2.6v5.8l-5.2 2.6z" fill="#ffd23f"/><path d="M86.8 56.6l5.2-2.6v5.8l-5.2 2.6z" fill="#f4f4f4"/><path d="M92.8 39.6l5.2-2.6v5.8l-5.2 2.6z" fill="#ffd23f"/><path d="M92.8 46.6l5.2-2.6v5.8l-5.2 2.6z" fill="#ffd23f"/><path d="M92.8 53.6l5.2-2.6v5.8l-5.2 2.6z" fill="#e63946"/>`,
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
  reward() {
    cbReward();
  },
  pickEnding(perfect) {
    if (!perfect) return '';
    return Math.random() < 0.15 ? 'burst' : 'plain';
  },
  finish(perfect, mode) {
    return cubeFinish(perfect, mode);
  },
});
