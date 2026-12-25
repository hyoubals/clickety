// ================= robot channel (hangar build + fruit slice) =================
// Build: 5 parts x 3 stages = 15 steps (crane drop -> bolt + paint -> lights on).
// Progress is a fraction of the goal, so any goal size works:
//   steps shown = round(15 * good / goal)
// Small goals add several steps per answer; big goals sometimes add none, and then
// the answer gets a "tune-up" (wrench sparks on the part being built) instead.
// The robot always powers on exactly when the goal is reached.
const rbEl = $('#robot'),
  rbWorld = $('#robotWorld'),
  rbFx = $('#rbFx');
const RB_PARTS = ['rbLegs', 'rbTorso', 'rbArmL', 'rbArmR', 'rbHead'],
  RB_STEPS = RB_PARTS.length * 3;
const RB = { shown: 0, timers: [], items: [], raf: 0, ending: false };
const rbAt = (ms, fn) => RB.timers.push(setTimeout(fn, ms));
const rbPart = i => $('#' + RB_PARTS[Math.min(RB_PARTS.length - 1, Math.floor(i / 3))]);
const rbTarget = good => Math.round(RB_STEPS * Math.min(1, good / GAME.goal(8)));
function clank(t0) {
  tone(180, t0 || 0, 0.12, 'square', 0.12, 120);
  tone(820, (t0 || 0) + 0.01, 0.08, 'triangle', 0.08);
  noiseBurst(0.06, 0.14, t0 || 0);
}
function rbSparks(el, n) {
  const r = el.getBoundingClientRect(),
    w = rbWorld.getBoundingClientRect(),
    cx = r.left - w.left + r.width / 2,
    cy = r.top - w.top + r.height / 2;
  for (let i = 0; i < (n || 10); i++) {
    const s = document.createElement('i');
    s.className = 'rbSpark';
    const a = Math.random() * 6.28,
      d = 30 + Math.random() * 60;
    s.style.left = cx + (Math.random() - 0.5) * r.width * 0.5 + 'px';
    s.style.top = cy + (Math.random() - 0.5) * r.height * 0.4 + 'px';
    s.style.setProperty('--dx', Math.cos(a) * d + 'px');
    s.style.setProperty('--dy', Math.sin(a) * d + 'px');
    rbFx.appendChild(s);
    setTimeout(() => s.remove(), 600);
  }
}
function rbStep(i, animate) {
  const p = rbPart(i),
    stage = i % 3;
  if (stage === 0) {
    p.classList.add('on');
    p.setAttribute('filter', 'url(#rbPrimer)');
    if (animate) {
      retrigger(p, 'arrive', 1400);
      sweep(300, 180, 0.7, 'sawtooth', 0.03);
      setTimeout(() => {
        clank();
        retrigger(rbWorld, 'shake', 300);
      }, 700);
    }
  }
  if (stage === 1) {
    p.removeAttribute('filter');
    if (animate) {
      rbSparks(p, 14);
      [0, 0.12, 0.24].forEach(t => clank(t));
    }
  }
  if (stage === 2) {
    p.classList.add('lit');
    if (animate) {
      sweep(400, 1400, 0.25, 'sine', 0.08);
      tone(1568, 0.22, 0.2, 'sine', 0.06);
    }
  }
  if (i === RB_STEPS - 1) rbPower(animate);
}
function rbPower(animate) {
  rbEl.classList.add('powered');
  if (animate) {
    setTimeout(() => {
      sweep(120, 900, 0.8, 'sawtooth', 0.05);
      [784, 988, 1175].forEach((f, k) => tone(f, 0.5 + k * 0.1, 0.25, 'square', 0.05));
      retrigger(rbEl, 'bop', 600);
    }, 400);
  }
}
function rbSet(n) {
  RB_PARTS.forEach(id => {
    const p = $('#' + id);
    p.classList.remove('on', 'lit', 'arrive');
    p.removeAttribute('filter');
  });
  rbEl.classList.remove('powered');
  for (let i = 0; i < n; i++) rbStep(i, false);
  RB.shown = n;
}
function rbCurrentPart() {
  return rbPart(Math.max(0, RB.shown - 1));
}
function robotReward() {
  setTimeout(rgWarm, 900);
  rbPlayWatch();
  const from = RB.shown,
    to = rbTarget(GAME.good());
  RB.shown = to;
  whenCardsClear(() => {
    if (to > from) {
      for (let i = from; i < to; i++) rbAt((i - from) * 520, () => rbStep(i, true));
    } else {
      const p = rbCurrentPart();
      if (p.classList.contains('on')) {
        rbSparks(p, 8);
        clank();
        clank(0.15);
      }
      tone(988, 0.3, 0.15, 'square', 0.05);
    }
    rbAt(Math.max(0, to - from - 1) * 520 + 300, () => retrigger(rbEl, 'bop', 600));
  });
}

// ---------- fruit ----------
const FRUITS = {
  watermelon: ['#2e9e4f', '#ff4d6d', '#1d1d1d'],
  orange: ['#ff9f1c', '#ffc04d', '#fff4d6'],
  apple: ['#e63946', '#fff4d6', '#6b3e1f'],
  kiwi: ['#8a5a2b', '#8fd14f', '#1d1d1d'],
};
function fruitSVG(kind, half) {
  const [rind, flesh, seed] = FRUITS[kind];
  if (!half) {
    if (kind === 'watermelon')
      return `<ellipse cx="50" cy="50" rx="46" ry="40" fill="${rind}"/><path d="M20 22q8 28 0 56M38 12q8 38 0 76M58 12q8 38 0 76M78 20q8 30 0 60" stroke="#1f7a3a" stroke-width="5" fill="none"/><ellipse cx="34" cy="30" rx="10" ry="5" fill="#fff" opacity=".35"/>`;
    if (kind === 'orange')
      return `<circle cx="50" cy="52" r="40" fill="${rind}"/><path d="M50 12q10-10 20-4q-10 8-20 4z" fill="#43b05c"/><circle cx="36" cy="38" r="8" fill="#fff" opacity=".35"/>`;
    if (kind === 'apple')
      return `<path d="M50 26C30 10 8 24 10 50C12 78 32 94 50 86C68 94 88 78 90 50C92 24 70 10 50 26Z" fill="${rind}"/><path d="M50 26V8" stroke="#6b3e1f" stroke-width="5" stroke-linecap="round"/><path d="M52 14q14-8 22 2q-12 6-22-2z" fill="#43b05c"/><ellipse cx="32" cy="40" rx="7" ry="11" fill="#fff" opacity=".3"/>`;
    return `<ellipse cx="50" cy="50" rx="44" ry="36" fill="${rind}"/><g fill="#6b4320">${Array.from({ length: 14 }, (_, i) => `<circle cx="${20 + ((i * 29) % 62)}" cy="${26 + ((i * 17) % 48)}" r="2"/>`).join('')}</g>`;
  }
  const seeds =
    kind === 'orange'
      ? `<path d="M50 50L22 26M50 50L14 50M50 50L22 74M50 50V14M50 50V86" stroke="${seed}" stroke-width="2.5"/>`
      : kind === 'kiwi'
        ? `<ellipse cx="44" cy="50" rx="8" ry="16" fill="#f4f1d0"/>${Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI - Math.PI / 2;
            return `<ellipse cx="${46 - Math.cos(a) * 18}" cy="${50 + Math.sin(a) * 24}" rx="2" ry="3" fill="${seed}"/>`;
          }).join('')}`
        : Array.from(
            { length: 5 },
            (_, i) => `<ellipse cx="${34 + (i % 2) * 8}" cy="${28 + i * 11}" rx="2.6" ry="4" fill="${seed}"/>`
          ).join('');
  return `<g ${half === 'R' ? 'transform="translate(100 0) scale(-1 1)"' : ''}><path d="M50 6A44 44 0 0 0 50 94Z" fill="${rind}"/><path d="M50 13A37 37 0 0 0 50 87Z" fill="${flesh}"/>${seeds}<rect x="48" y="6" width="4" height="88" fill="rgba(0,0,0,.08)"/></g>`;
}
function rbItem(svg, size, x, y, vx, vy, vr, g) {
  const el = document.createElement('div');
  el.className = 'rbItem';
  el.style.width = el.style.height = size + 'px';
  el.innerHTML = `<svg viewBox="0 0 100 100">${svg}</svg>`;
  rbFx.appendChild(el);
  const it = { el, size, x, y, vx, vy, r: 0, vr: vr || 0, g: g === undefined ? 1 : g };
  RB.items.push(it);
  rbRun();
  return it;
}
function rbRun() {
  if (RB.raf) return;
  let last = performance.now();
  const step = now => {
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    const H = rbWorld.clientHeight,
      G2 = H * 2.2;
    RB.items = RB.items.filter(it => {
      if (it.hold) {
        it.el.style.transform = `translate(${it.x - it.size / 2}px,${it.y - it.size / 2 + Math.sin(performance.now() / 260) * it.size * 0.02}px) rotate(${it.r}deg)`;
        return true;
      }
      it.vy += G2 * it.g * dt;
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      it.r += it.vr * dt;
      it.el.style.transform = `translate(${it.x - it.size / 2}px,${it.y - it.size / 2}px) rotate(${it.r}deg)`;
      if (it.y > H + it.size) {
        it.el.remove();
        return false;
      }
      return true;
    });
    RB.raf = RB.items.length ? requestAnimationFrame(step) : 0;
  };
  RB.raf = requestAnimationFrame(step);
}
// ---------- poses: real shoulders and elbows, animated in JS ----------
// Angles in degrees, clockwise positive; 0 = arm hanging down.
const RBJ = {
  shR: $('#rbArmR .shR'),
  elR: $('#rbArmR .elR'),
  shL: $('#rbArmL .shL'),
  elL: $('#rbArmL .elL'),
  head: $('#rbHead .headG'),
};
const POSE = {
  rest: { s: 0, e: 0, ls: 0, le: 0, lean: 0, head: 0 },
  hero: { s: -100, e: -25, ls: 30, le: -55, lean: -2, head: -6 }, // sword up and out at ignition
  guard: { s: -60, e: -80, ls: 20, le: -110, lean: 0, head: 0 }, // elbow out, blade up across the body
  wind: { s: -150, e: -100, ls: 40, le: -70, lean: -4, head: -8 }, // blade cocked back over the shoulder
  strike: { s: -80, e: -10, ls: 10, le: -95, lean: 5, head: 4 }, // arm extended, blade level
  follow: { s: -45, e: 5, ls: 0, le: -80, lean: 3, head: 6 }, // carry through, down and out
};
const RBP = { ...POSE.rest };
let rbTw = 0;
function rbApply() {
  RBJ.shR.setAttribute('transform', `rotate(${RBP.s} 234 130)`);
  RBJ.elR.setAttribute('transform', `rotate(${RBP.e} 233 207)`);
  RBJ.shL.setAttribute('transform', `rotate(${RBP.ls} 66 130)`);
  RBJ.elL.setAttribute('transform', `rotate(${RBP.le} 67 207)`);
  RBJ.head.setAttribute('transform', `rotate(${RBP.head} 150 116)`);
  rbEl.style.transform = RBP.lean ? `rotate(${RBP.lean}deg)` : '';
}
const EASE = {
  out: k => 1 - (1 - k) ** 3,
  in: k => k * k * k,
  back: k => {
    const c = 1.7;
    return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2;
  },
  inout: k => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
};
function rbPose(target, ms, ease) {
  cancelAnimationFrame(rbTw);
  const from = { ...RBP },
    to = { ...RBP, ...(typeof target === 'string' ? POSE[target] : target) },
    f = EASE[ease || 'out'],
    t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / ms),
      e = f(k);
    for (const key in to) RBP[key] = from[key] + (to[key] - from[key]) * e;
    rbApply();
    if (k < 1) rbTw = requestAnimationFrame(step);
  };
  rbTw = requestAnimationFrame(step);
}
const RAD = Math.PI / 180;
// A point on the sword arm, `along` units from the elbow (viewBox coords).
function rbArmPt(p, along) {
  const s = p.s * RAD,
    t = (p.s + p.e) * RAD,
    ex = 234 - 77 * Math.sin(s),
    ey = 130 + 77 * Math.cos(s);
  return { x: ex - along * Math.sin(t), y: ey + along * Math.cos(t) };
}
function rbToPx(pt) {
  const k = rbEl.offsetWidth / 300;
  return { x: rbEl.offsetLeft + pt.x * k, y: rbEl.offsetTop + pt.y * k };
}
function rbSlicePoint() {
  const p = rbToPx(rbArmPt(POSE.strike, 210)),
    W = rbWorld.clientWidth,
    H = rbWorld.clientHeight;
  return { x: Math.min(W * 0.9, p.x), y: Math.max(H * 0.15, p.y) };
}
function rbTrail(fromP, toP, big) {
  const c = rbToPx({ x: 234, y: 130 }),
    b = rbToPx(rbArmPt(toP, 240)),
    a0 = rbToPx(rbArmPt(fromP, 240)),
    R = Math.hypot(b.x - c.x, b.y - c.y);
  const aa = Math.atan2(a0.y - c.y, a0.x - c.x),
    ab = Math.atan2(b.y - c.y, b.x - c.x);
  let d = ((ab - aa) * 180) / Math.PI;
  while (d < 0) d += 360;
  const a = { x: c.x + R * Math.cos(aa), y: c.y + R * Math.sin(aa) },
    path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', `M${a.x} ${a.y}A${R} ${R} 0 ${d > 180 ? 1 : 0} 1 ${b.x} ${b.y}`);
  path.setAttribute('pathLength', '100');
  path.setAttribute('class', 'rbArc');
  path.setAttribute('stroke-width', Math.max(7, R * (big ? 0.12 : 0.07)));
  $('#rbTrail').appendChild(path);
  setTimeout(() => path.remove(), 500);
}
function launchFruit(kind, size) {
  const W = rbWorld.clientWidth,
    H = rbWorld.clientHeight,
    sp = rbSlicePoint(),
    x0 = W * 0.97,
    y0 = H * 0.98,
    G2 = H * 2.2;
  const vy = -Math.sqrt(2 * G2 * (y0 - sp.y)),
    T = -vy / G2,
    vx = (sp.x - x0) / T;
  sweep(160, 420, 0.25, 'square', 0.06);
  noiseBurst(0.12, 0.12);
  rbPose({ head: -10 }, 400, 'out');
  return { it: rbItem(fruitSVG(kind), size, x0, y0, vx, vy, (Math.random() - 0.5) * 200), T, kind };
}
function sliceFruit(f, pieces) {
  const it = f.it;
  if (!it.el.isConnected) return;
  const sp = { x: it.x, y: it.y },
    kind = f.kind,
    size = it.size;
  it.el.remove();
  RB.items = RB.items.filter(x => x !== it);
  noiseBurst(0.18, 0.2);
  sweep(2400, 500, 0.18, 'sawtooth', 0.05);
  tone(1760, 0.02, 0.35, 'sine', 0.1);
  tone(2637, 0.04, 0.25, 'sine', 0.05);
  const spread = size * 3;
  rbItem(fruitSVG(kind, 'L'), size, sp.x - size * 0.15, sp.y, -spread * 0.6, -spread * 0.9, -220, 0.9);
  rbItem(fruitSVG(kind, 'R'), size, sp.x + size * 0.15, sp.y, spread * 0.6, -spread * 0.8, 220, 0.9);
  for (let i = 0; i < (pieces || 0); i++) {
    const a = Math.random() * Math.PI - Math.PI;
    rbItem(
      fruitSVG(kind, i % 2 ? 'L' : 'R'),
      size * 0.35,
      sp.x,
      sp.y,
      Math.cos(a) * spread * (0.6 + Math.random()),
      Math.sin(a) * spread * 1.2,
      (Math.random() - 0.5) * 720,
      0.8
    );
  }
  const [, flesh] = FRUITS[kind];
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * 6.28;
    rbItem(
      `<circle cx="50" cy="50" r="40" fill="${flesh}"/>`,
      size * 0.12,
      sp.x,
      sp.y,
      Math.cos(a) * spread,
      Math.sin(a) * spread - spread * 0.5,
      0,
      0.7
    );
  }
}
// Wind up, strike as the fruit reaches its peak, carry through, back to guard.
function rbSlash(f, big) {
  const hit = f.T * 1000,
    wind = big ? { ...POSE.wind, s: -160, e: -115, lean: -7 } : POSE.wind,
    windMs = big ? 560 : 300;
  RB.timers.push(
    setTimeout(
      () => {
        rbPose(wind, windMs, 'out');
        sweep(big ? 140 : 280, big ? 1500 : 900, windMs / 1000 + 0.1, 'sawtooth', 0.035);
      },
      Math.max(0, hit - 110 - windMs - (big ? 180 : 90))
    )
  );
  RB.timers.push(setTimeout(() => rbPose('strike', 110, 'in'), hit - 110));
  RB.timers.push(
    setTimeout(() => {
      rbTrail({ s: -110, e: -50 }, POSE.follow, big);
      sliceFruit(f, big ? 10 : 0);
      if (big) retrigger(rbWorld, 'shake', 300);
      rbPose('follow', 160, 'out');
    }, hit)
  );
  RB.timers.push(setTimeout(() => rbPose('guard', 480, 'back'), hit + 280));
}

function noiseBuf(a) {
  if (!a._nb) {
    const b = a.createBuffer(1, a.sampleRate, a.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    a._nb = b;
  }
  return a._nb;
}
// ---------- the winning theme (original): electric guitars, bass and drums, 148 bpm in E ----------
// Four bars and a last chord that lands just as the plate comes up. Two rhythm guitars, one on each side, chug
// and hit power chords; a lead guitar sings on top and a second one joins it in thirds from bar three. The
// guitars are plucked strings (Karplus-Strong) driven hard through a make-believe amplifier.
const RG_BEAT = 6.5 / 16;
// rhythm: [beat, root note, beats, muted chug?]
const RG_RIFF = [];
[
  [0, 40, 'X...mmm.X.mmX.mm'],
  [4, 0, 'C...cccc' + 'D...dddd'],
  [8, 40, 'X...mmmmX.mmX.mm'],
  [12, 0, 'C...ccccD...D.D.'],
].forEach(([at, , bar], b) =>
  [...bar].forEach((c, n) => {
    if (c === '.') return;
    const hit = c === c.toUpperCase(),
      root = { C: 36, D: 38, X: [40, 40, 43, 45][Math.floor(n / 4)], M: 40 }[c.toUpperCase()];
    let len = 1;
    while (n + len < 16 && bar[n + len] === '.') len++;
    RG_RIFF.push([at + n / 4, root, hit ? len / 4 : 0.2, !hit]);
  })
);
// lead: [beat, note, beats, slide up from this many notes below]
const RG_LEAD = [
  [0, 76, 1.5, 2],
  [1.5, 78, 0.5],
  [2, 79, 1],
  [3, 81, 1],
  [4, 83, 1.5, 2],
  [5.5, 81, 0.5],
  [6, 78, 1],
  [7, 74, 0.5],
  [7.5, 78, 0.5],
  [8, 76, 0.75],
  [8.75, 71, 0.25],
  [9, 76, 0.5],
  [9.5, 79, 0.5],
  [10, 83, 1, 2],
  [11, 86, 1],
  [12, 88, 1.5, 2],
  [13.5, 86, 0.5],
  [14, 81, 0.25],
  [14.25, 83, 0.25],
  [14.5, 86, 0.25],
  [14.75, 88, 0.25],
  [15, 86, 0.5],
  [15.5, 87, 0.5],
];
const RG_SCALE = [0, 2, 3, 5, 7, 8, 10]; // E minor, for the second guitar a third below
function rgThird(n) {
  const k = n - 40,
    d = RG_SCALE.indexOf(k % 12);
  return d < 0 ? n - 4 : 40 + 12 * Math.floor(k / 12) + (d < 2 ? RG_SCALE[d + 5] - 12 : RG_SCALE[d - 2]);
}
// one plucked string as a sound buffer; soft: how fast its brightness dies, keep: how long it rings
const RG_STR = new Map();
const RG = { want: null, warm: false };
function rgString(a, note, secs, soft, keep, take) {
  const key = [a.sampleRate, note, secs, soft, keep, take].join();
  if (RG_STR.has(key)) return RG_STR.get(key);
  if (RG.want) {
    RG.want.push([note, secs, soft, keep, take]);
    return { b: a.createBuffer(1, 1, a.sampleRate), rate: 1 };
  }
  const sr = a.sampleRate,
    f = midi(note),
    N = Math.max(8, Math.floor(sr / f - soft)),
    len = Math.floor(sr * secs),
    b = a.createBuffer(1, len, sr),
    d = b.getChannelData(0),
    x = new Float32Array(N),
    pick = Math.max(1, Math.round(N * 0.13));
  for (let i = 0; i < N; i++) x[i] = Math.random() * 2 - 1;
  for (let i = 0; i < N; i++) d[i] = 0.5 * (x[i] - x[(i + N - pick) % N]);
  for (let i = N; i < len; i++) d[i] = keep * ((1 - soft) * d[i - N] + soft * d[i - N > 0 ? i - N - 1 : 0]);
  const out = { b, rate: f / (sr / (N + soft)) };
  RG_STR.set(key, out);
  return out;
}
// Making the strings takes a slow tablet a moment, so they are made one at a time early in the game: a dry run
// through the theme lists the ones it needs.
function rgWarm() {
  const a = ac();
  if (RG.warm || !a || !S.sfx || MUTED || !window.OfflineAudioContext) return;
  RG.warm = true;
  const dry = new OfflineAudioContext(2, 1, a.sampleRate);
  RG.want = [];
  rockTheme(dry, dry.destination, 0);
  const todo = RG.want;
  RG.want = null;
  const next = () => {
    if (!todo.length) return;
    rgString(a, ...todo.shift());
    setTimeout(next, 50);
  };
  next();
  reverb();
}
function rgCurve(k) {
  const c = new Float32Array(2048);
  for (let i = 0; i < 2048; i++) c[i] = Math.tanh(k * (i / 1023.5 - 1) + 0.12) - Math.tanh(0.12);
  return c;
}
function rockTheme(a, dest, T) {
  const at = b => T + b * RG_BEAT,
    filt = (type, f, q, gain) => {
      const n = a.createBiquadFilter();
      n.type = type;
      n.frequency.value = f;
      if (q) n.Q.value = q;
      if (gain) n.gain.value = gain;
      return n;
    },
    vol = v => {
      const n = a.createGain();
      n.gain.value = v;
      return n;
    },
    chain = (...n) => {
      n.reduce((p, q) => (p.connect(q), q));
      return n[0];
    },
    pan = v => {
      if (!a.createStereoPanner) return vol(1);
      const p = a.createStereoPanner();
      p.pan.value = v;
      return p;
    },
    // guitar in, pre-amp, clipping, speaker cabinet
    amp = (drive, level, side, top) => {
      const sh = a.createWaveShaper();
      sh.curve = rgCurve(drive);
      sh.oversample = '2x';
      return chain(
        filt('highpass', 130),
        filt('peaking', 750, 0.8, 7),
        sh,
        filt('highpass', 85),
        filt('peaking', 1900, 0.8, 3),
        filt('lowpass', top, 0.6),
        filt('lowpass', top * 1.15, 0.5),
        vol(level),
        pan(side),
        dest
      );
    };
  const pluck = (to, note, t, d, v, soft, keep, take, slide, vib) => {
    const s = rgString(a, note, Math.max(0.3, Math.ceil((d + 0.1) * 5) / 5), soft, keep, take),
      src = a.createBufferSource(),
      g = a.createGain();
    src.buffer = s.b;
    if (slide) {
      src.playbackRate.setValueAtTime(s.rate * Math.pow(2, -slide / 12), t);
      src.playbackRate.setValueAtTime(s.rate * Math.pow(2, -slide / 12), t + 0.03);
      src.playbackRate.linearRampToValueAtTime(s.rate, t + 0.13);
    } else src.playbackRate.setValueAtTime(s.rate, t);
    if (vib) {
      const o = a.createOscillator(),
        og = a.createGain();
      o.frequency.value = 5.6;
      og.gain.setValueAtTime(0, t + 0.16);
      og.gain.linearRampToValueAtTime(s.rate * 0.011, t + 0.42);
      o.connect(og);
      og.connect(src.playbackRate);
      o.start(t);
      o.stop(t + d + 0.05);
    }
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + Math.max(0.01, d - 0.02));
    g.gain.linearRampToValueAtTime(0.0001, t + d);
    src.connect(g);
    g.connect(to);
    src.start(t);
    src.stop(t + d + 0.03);
  };
  // rhythm guitars: the same part played twice, the right one a hair later
  [-0.75, 0.75].forEach((side, k) => {
    const to = amp(10, 0.185, side, 3500),
      late = k * 0.011;
    RG_RIFF.forEach(([b, root, len, mute]) => {
      const t = at(b) + late;
      if (mute) [0, 7].forEach(n => pluck(to, root + n, t, 0.13, 0.75, 0.5, 0.95, k));
      else [0, 7, 12].forEach((n, i) => pluck(to, root + n, t + i * 0.006, len * RG_BEAT * 0.94, 0.62, 0.35, 0.998, k));
    });
    [40, 47, 52, 59].forEach((n, i) => pluck(to, n, at(16) + late + i * 0.014, 2.15, 0.6, 0.3, 0.9992, k));
  });
  // lead, and the second lead a third below from bar three
  const lead = amp(16, 0.25, 0.08, 4300),
    second = amp(14, 0.14, -0.3, 4000),
    echo = a.createDelay(1),
    send = vol(0.3),
    fb = vol(0.3);
  echo.delayTime.value = RG_BEAT * 0.75;
  RG_LEAD.forEach(([b, n, len, slide]) => {
    const d = len * RG_BEAT * 0.97,
      vib = len >= 1;
    pluck(lead, n, at(b), d, 0.9, 0.12, 0.9995, 5, slide, vib);
    pluck(echo, n, at(b), d, 0.14, 0.4, 0.998, 5, slide, vib);
    if (b >= 8) pluck(second, rgThird(n), at(b) + 0.008, d, 0.85, 0.14, 0.9995, 6, slide, vib);
  });
  chain(echo, send, dest);
  chain(echo, fb, echo);
  pluck(lead, 88, at(16), 2.1, 0.9, 0.08, 0.9998, 5, 1, true);
  pluck(second, 80, at(16) + 0.01, 2.1, 0.85, 0.1, 0.9997, 6, 1, true);

  // bass
  const bass = chain(filt('lowpass', 900, 0.8), vol(0.17), dest),
    low = (note, t, d) =>
      ['sawtooth', 'triangle'].forEach((type, i) => {
        const o = a.createOscillator(),
          g = a.createGain();
        o.type = type;
        o.frequency.value = midi(note);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(i ? 1 : 0.55, t + 0.008);
        g.gain.setTargetAtTime(0.0001, t + d * 0.8, 0.03);
        o.connect(g);
        g.connect(bass);
        o.start(t);
        o.stop(t + d + 0.15);
      });
  for (let i = 0; i < 32; i++) {
    const b = i / 2,
      r = RG_RIFF.filter(n => n[0] <= b && !n[3]).pop()[1];
    low(r, at(b), RG_BEAT * 0.45);
  }
  low(40, at(16), 1.7);

  // drums
  const drum = (type, f0, f1, t, d, v) => {
      const o = a.createOscillator(),
        g = a.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.6);
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + d + 0.02);
    },
    hiss = (type, f, t, d, v, q) => {
      const src = a.createBufferSource(),
        g = a.createGain();
      src.buffer = noiseBuf(a);
      src.loop = true;
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      chain(src, filt(type, f, q || 0.7), g, dest);
      src.start(t, Math.random() * 0.5);
      src.stop(t + d + 0.02);
    },
    kick = b => {
      drum('sine', 160, 48, at(b), 0.24, 0.62);
      drum('triangle', 900, 120, at(b), 0.03, 0.22);
    },
    snare = b => {
      hiss('highpass', 1500, at(b), 0.17, 0.3);
      hiss('bandpass', 900, at(b), 0.1, 0.24, 1);
      drum('triangle', 230, 165, at(b), 0.13, 0.36);
    },
    crash = b => {
      hiss('highpass', 5200, at(b), 1.5, 0.17);
      hiss('bandpass', 7800, at(b), 0.9, 0.12, 0.6);
    };
  for (let b = 0; b < 16; b += 4) {
    [0, 0.75, 2, 2.5].forEach(k => kick(b + k));
    if (b >= 8) [1.5, 3.5].forEach(k => b + k < 15 && kick(b + k));
    [1, 3].forEach(k => b + k < 15 && snare(b + k));
    for (let h = 0; h < 8; h++) hiss('highpass', 7500, at(b + h / 2), h % 2 ? 0.035 : 0.055, h % 2 ? 0.07 : 0.1);
  }
  [0, 8, 16].forEach(crash);
  // round the toms into the last chord
  [15, 15.25, 15.5, 15.75].forEach((b, i) => {
    drum('sine', 250 - i * 38, 120 - i * 16, at(b), 0.24, 0.5);
    hiss('bandpass', 1200, at(b), 0.05, 0.14, 1);
  });
  kick(16);
  snare(16);
}
function fanfare(wait) {
  const a = ac();
  if (!a || !S.sfx || MUTED) return;
  const bus = a.createGain(),
    comp = a.createDynamicsCompressor(),
    out = a.createGain(),
    rv = reverb();
  const level = 0.5; // close to the other channels' winning music, and easy on the ears
  bus.gain.value = 0.62;
  out.gain.value = level;
  comp.threshold.value = -16;
  comp.ratio.value = 4;
  bus.connect(comp);
  comp.connect(out);
  out.connect(a.destination);
  if (rv) {
    const send = a.createGain();
    send.gain.value = 0.16;
    out.connect(send);
    send.connect(rv);
  }
  const T = a.currentTime + 0.05 + (wait || 0);
  rockTheme(a, bus, T);
  // let the last chord ring, then fade before the robot speaks; stop at once if the game is reset
  const end = T + 7.85;
  out.gain.setValueAtTime(level, end);
  out.gain.linearRampToValueAtTime(0.0001, end + 0.6);
  RB.song = () => {
    out.gain.cancelScheduledValues(0);
    out.gain.setTargetAtTime(0, a.currentTime, 0.05);
  };
}

// ---------- factory drum and bass for the trials (original), 172 bpm ----------
function distCurve(k) {
  const n = 1024,
    c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    c[i] = ((3 + k) * x * 20 * RAD) / (Math.PI + k * Math.abs(x));
  }
  return c;
}
function playFactoryDnB() {
  const bus = musicBus(0.13);
  if (!bus) return () => {};
  const a = bus.a,
    out = bus.out,
    s16 = 60 / 172 / 4;
  // reese bass: detuned saws + sub, grit, wobbling filter
  const bf = a.createBiquadFilter(),
    sh = a.createWaveShaper(),
    bg = a.createGain(),
    lfo = a.createOscillator(),
    lg = a.createGain();
  bf.type = 'lowpass';
  bf.frequency.value = 480;
  bf.Q.value = 5;
  sh.curve = distCurve(28);
  bg.gain.value = 0.0001;
  lfo.frequency.value = 172 / 60 / 2;
  lg.gain.value = 300;
  lfo.connect(lg);
  lg.connect(bf.frequency);
  const o1 = a.createOscillator(),
    o2 = a.createOscillator(),
    sub = a.createOscillator(),
    sg = a.createGain();
  o1.type = o2.type = 'sawtooth';
  o2.detune.value = 22;
  sg.gain.value = 0.55;
  o1.connect(sh);
  o2.connect(sh);
  sh.connect(bf);
  bf.connect(bg);
  sub.connect(sg);
  sg.connect(bg);
  bg.connect(out);
  [o1, o2, sub, lfo].forEach(o => o.start());
  const hit = (t, dur, type, f0, f1, vol) => {
    const src = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    src.buffer = noiseBuf(a);
    src.loop = true;
    f.type = type;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(out);
    src.start(t);
    src.stop(t + dur + 0.02);
  };
  const kick = t => {
    const o = a.createOscillator(),
      g = a.createGain();
    o.frequency.setValueAtTime(170, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    g.gain.setValueAtTime(1.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + 0.32);
    hit(t, 0.015, 'highpass', 3000, 0, 0.5);
  };
  const snare = (t, v) => {
    hit(t, 0.17, 'bandpass', 1900, 1400, 1.1 * v);
    hit(t, 0.13, 'highpass', 1200, 0, 0.9 * v);
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(210, t);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    g.gain.setValueAtTime(0.45 * v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + 0.12);
  };
  const hat = (t, v, open) => hit(t, open ? 0.16 : 0.035, 'highpass', 8000, 0, v);
  const clankAt = t => {
    [
      [523, 0.18],
      [1312, 0.12],
      [2087, 0.08],
      [3150, 0.05],
    ].forEach(([f, v]) => {
      const o = a.createOscillator(),
        g = a.createGain();
      o.type = 'square';
      o.frequency.value = f * (0.97 + Math.random() * 0.06);
      g.gain.setValueAtTime(v * 0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.3);
    });
    hit(t, 0.08, 'bandpass', 2500, 0, 0.35);
  };
  const hiss = t => {
    const src = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    src.buffer = noiseBuf(a);
    src.loop = true;
    f.type = 'highpass';
    f.frequency.value = 3500;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    src.connect(f);
    f.connect(g);
    g.connect(out);
    src.start(t);
    src.stop(t + 1.2);
  };
  const K = [0, 10, 16, 26],
    SN = [4, 12, 20, 28],
    GH = [7, 15, 18, 23, 31],
    OPEN = [14, 30];
  const BASS = [
      [0, 6],
      [8, 2],
      [10, 6],
      [16, 6],
      [24, 2],
      [26, 5],
    ],
    ROOTS = [40, 40, 36, 38]; // E E C D, two bars each
  let t0 = a.currentTime + 0.12,
    step = 0,
    alive = true;
  const iv = setInterval(() => {
    if (!alive) return;
    while (t0 + step * s16 < a.currentTime + 0.2) {
      const t = t0 + step * s16,
        i = step % 32,
        phrase = Math.floor(step / 32),
        intro = step < 64,
        root = ROOTS[phrase % 4];
      if (i === 0) {
        o1.frequency.setValueAtTime(midi(root), t);
        o2.frequency.setValueAtTime(midi(root), t);
        sub.frequency.setValueAtTime(midi(root - 12), t);
        if (phrase % 4 === 0) hiss(t);
      }
      BASS.forEach(([st, len]) => {
        if (st === i) {
          bg.gain.setValueAtTime(0.0001, t);
          bg.gain.exponentialRampToValueAtTime(0.2, t + 0.01);
          bg.gain.setValueAtTime(0.18, t + len * s16 * 0.85);
          bg.gain.exponentialRampToValueAtTime(0.0001, t + len * s16);
        }
      });
      if (i % 2 === 0) hat(t, i % 4 === 2 ? 0.22 : 0.12);
      if (OPEN.includes(i)) hat(t, 0.18, true);
      if (!intro) {
        if (K.includes(i)) kick(t);
        if (SN.includes(i)) snare(t, 1);
        if (GH.includes(i)) snare(t, 0.22);
        if (i === 22 && phrase % 2 === 1) clankAt(t);
      }
      step++;
    }
  }, 25);
  return () => {
    alive = false;
    clearInterval(iv);
    bus.stop();
    setTimeout(() => {
      [o1, o2, sub, lfo].forEach(o => {
        try {
          o.stop();
        } catch (e) {}
      });
    }, 1000);
  };
}

// ---------- giant watermelon: time stops, six-cut flurry, sheathe, delayed split ----------
const FLURRY = [
  { s: -150, e: -105, lean: -6 },
  { s: -55, e: 10, lean: 6 },
  { s: -172, e: -35, lean: -4 },
  { s: -35, e: -55, lean: 7 },
  { s: -125, e: -125, lean: -5 },
  { s: -70, e: -5, lean: 8 },
];
const CUT_ANG = [-20, 70, 25, 115, -60, 160];
function rbCutLine(cx, cy, len, ang, k) {
  const a = ang * RAD,
    dx = Math.cos(a) * len,
    dy = Math.sin(a) * len,
    ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  [
    ['x1', cx - dx],
    ['y1', cy - dy],
    ['x2', cx + dx],
    ['y2', cy + dy],
    ['pathLength', 100],
    ['class', 'rbCut'],
    ['stroke-width', Math.max(4, len * 0.05)],
  ].forEach(([n, v]) => ln.setAttribute(n, v));
  $('#rbTrail').appendChild(ln);
  RB.cuts = RB.cuts || [];
  RB.cuts.push(ln);
  noiseBurst(0.07, 0.16);
  sweep(3200 + k * 260, 900, 0.12, 'sawtooth', 0.04);
  tone(1760 + k * 140, 0.01, 0.25, 'sine', 0.07);
}
function wedgeSVG(a0, a1) {
  const P = (a, r) => `${(50 + r * Math.cos(a * RAD)).toFixed(1)} ${(50 + r * Math.sin(a * RAD)).toFixed(1)}`;
  const mid = (a0 + a1) / 2,
    seeds = [0.45, 0.68]
      .map(
        r =>
          `<ellipse cx="${(50 + 38 * r * Math.cos(mid * RAD)).toFixed(1)}" cy="${(50 + 38 * r * Math.sin(mid * RAD)).toFixed(1)}" rx="2" ry="3.2" fill="#1d1d1d" transform="rotate(${mid + 90} ${(50 + 38 * r * Math.cos(mid * RAD)).toFixed(1)} ${(50 + 38 * r * Math.sin(mid * RAD)).toFixed(1)})"/>`
      )
      .join('');
  return `<path d="M50 50L${P(a0, 46)}A46 46 0 0 1 ${P(a1, 46)}Z" fill="#2e9e4f"/><path d="M50 50L${P(a0, 40)}A40 40 0 0 1 ${P(a1, 40)}Z" fill="#c9f2b0"/><path d="M50 50L${P(a0, 37)}A37 37 0 0 1 ${P(a1, 37)}Z" fill="#ff4d6d"/>${seeds}`;
}
function rbGiantFlurry() {
  const size = Math.min(rbWorld.clientWidth, rbWorld.clientHeight) * 0.36;
  let f;
  rbAt(2650, () => {
    f = launchFruit('watermelon', size);
    RB.timers.push(
      setTimeout(() => {
        f.it.hold = true;
        f.it.vx = f.it.vy = 0;
        sweep(900, 300, 0.5, 'sine', 0.05);
      }, f.T * 1000)
    );
  });
  rbAt(3000, () => {
    rbWorld.classList.add('cine');
    rbPose({ ...POSE.wind, s: -160, e: -120, lean: -9, head: -10 }, 420, 'out');
    sweep(120, 900, 0.7, 'sawtooth', 0.035);
  });
  FLURRY.forEach((p, i) =>
    rbAt(3600 + i * 125, () => {
      rbPose({ ...p, head: -6 }, 85, 'in');
      setTimeout(() => {
        if (f) rbCutLine(f.it.x, f.it.y, size * 0.78, CUT_ANG[i], i);
      }, 75);
    })
  );
  rbAt(4370, () => {
    rbPose({ ...POSE.follow, lean: 4, head: -4 }, 220, 'out');
  });
  rbAt(4550, () => {
    rbEl.classList.remove('armed', 'giant');
    tone(2400, 0, 0.05, 'square', 0.06);
    tone(1200, 0.06, 0.08, 'square', 0.05);
    (RB.cuts || []).forEach(c => c.classList.add('fade'));
  });
  rbAt(5150, () => {
    if (!f) return;
    const it = f.it,
      cx = it.x,
      cy = it.y;
    it.el.remove();
    RB.items = RB.items.filter(x => x !== it);
    (RB.cuts || []).forEach(c => c.remove());
    RB.cuts = [];
    retrigger(rbWorld, 'shake', 300);
    retrigger(rbWorld, 'flash', 500);
    noiseBurst(0.5, 0.25);
    sweep(200, 60, 0.6, 'sine', 0.3);
    for (let k = 0; k < 8; k++) {
      const a0 = k * 45,
        mid = (a0 + 22.5) * RAD,
        sp = size * (1.1 + Math.random() * 0.4);
      const piece = rbItem(
        wedgeSVG(a0, a0 + 45),
        size,
        cx,
        cy,
        Math.cos(mid) * sp,
        Math.sin(mid) * sp - size * 1.2,
        (Math.random() - 0.5) * 160,
        0.55
      );
      piece.r = 0;
    }
    const [, flesh] = FRUITS.watermelon;
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * 6.28,
        sp = size * (1.5 + Math.random() * 1.5);
      rbItem(
        `<circle cx="50" cy="50" r="40" fill="${flesh}"/>`,
        size * 0.07,
        cx,
        cy,
        Math.cos(a) * sp,
        Math.sin(a) * sp - size,
        0,
        0.6
      );
    }
  });
}

// what he has made: a plate of slices, standing in a row, rinds down
const RB_SLICE =
  '<path d="M-23 0A27 27 0 0 0 23 0L17 4Q0 14-17 4Z" fill="#1f7a3a"/><path d="M-24-2A28 28 0 0 0 24-2L0-46Z" fill="#2e9e4f"/><path d="M-21-5A27 24 0 0 0 21-5L0-45Z" fill="#d6f5bd"/><path d="M-18.5-8A24 21 0 0 0 18.5-8L0-44Z" fill="#ff4d6d"/><path d="M0-44L18.5-8Q14-1 7 .5Z" fill="#ee3a5b"/><g fill="#1d1d1d"><ellipse cx="-7" cy="-10" rx="1.7" ry="2.9"/><ellipse cx="6" cy="-9" rx="1.7" ry="2.9"/><ellipse cx="0" cy="-20" rx="1.7" ry="2.9"/><ellipse cx="-3" cy="-30" rx="1.4" ry="2.4"/></g>';
const RB_PLATE =
  '<ellipse cx="100" cy="92" rx="98" ry="17" fill="rgba(0,0,0,.28)"/><ellipse cx="100" cy="84" rx="97" ry="20" fill="#c9d3e2"/><ellipse cx="100" cy="80" rx="97" ry="20" fill="#fff"/><ellipse cx="100" cy="80" rx="72" ry="13" fill="#e3eaf4"/>' +
  [[62, 60, -8], [100, 57, 2], [138, 60, 9], [36, 72, -13], [79, 74, -4], [122, 74, 5], [164, 72, 13]]
    .map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${RB_SLICE}</g>`)
    .join('');
$('#rbBowl .rbPlate').innerHTML = RB_PLATE;

// ---------- endings ----------
function robotFinish(perfect, mode) {
  RB.ending = true;
  rbPlayStop();
  RB.timers.forEach(clearTimeout);
  RB.timers = [];
  if (!perfect) {
    retrigger(rbEl, 'bop', 600);
    rbPose({ head: -14, ls: -25, le: -40, s: 25, e: 40 }, 250, 'out');
    setTimeout(() => rbPose('rest', 500, 'back'), 650);
    [659, 523, 784].forEach((f, i) => tone(f, i * 0.12, 0.15, 'square', 0.06));
    return 900;
  }
  app.classList.add('biting');
  rbSet(RB_STEPS);
  fanfare(0.3); // set up now, before anything moves; it starts as the lights flicker
  rbAt(300, () => {
    retrigger(rbWorld, 'flicker', 950);
    retrigger(rbEl, 'bop', 600);
    rbPose({ head: -8 }, 500, 'out');
  });
  rbAt(1300, () => {
    rbEl.classList.add('armed');
    if (mode === 'giant') rbEl.classList.add('giant');
    rbPose('hero', 520, 'back');
    sweep(90, 180, 1.2, 'sawtooth', 0.04, 0, 7, 25);
  });
  rbAt(2300, () => rbPose('guard', 520, 'inout'));
  if (mode === 'giant') rbGiantFlurry();
  else {
    shuffle(Object.keys(FRUITS))
      .slice(0, 3)
      .forEach((k, i) =>
        rbAt(3000 + i * 1150, () => {
          const f = launchFruit(k, Math.min(rbWorld.clientWidth, rbWorld.clientHeight) * 0.15);
          rbSlash(f, false);
        })
      );
  }
  $('#rbBowl').classList.toggle('sliced', mode === 'giant');
  rbAt(6800, () => {
    $('#rbBowl').classList.add('up');
    [659, 831, 988, 1319, 1661].forEach((f, i) => tone(f, i * 0.08, 0.4, 'triangle', 0.12)); // in the theme's key
  });
  if (mode === 'giant') {
    rbAt(7300, () => {
      rbEl.classList.add('happy');
      rbPose({ ...POSE.rest, head: 16, lean: 4, ls: -30, le: -100 }, 600, 'inout');
      setTimeout(() => rbPose('rest', 600, 'inout'), 1100);
      setTimeout(() => rbWorld.classList.remove('cine'), 300);
    });
    return 8800;
  }
  rbAt(7300, () => {
    rbPose('rest', 650, 'inout');
    setTimeout(() => rbEl.classList.remove('armed', 'giant'), 500);
    rbEl.classList.add('happy');
    retrigger(rbEl, 'bop', 600);
    [988, 1319].forEach((f, i) => tone(f, i * 0.12, 0.12, 'square', 0.06));
  });
  return 8800;
}
function robotReset() {
  rbPlayStop();
  if (RB.song) RB.song();
  RB.song = null;
  RB.timers.forEach(clearTimeout);
  RB.timers = [];
  RB.ending = false;
  cancelAnimationFrame(rbTw);
  RB.items.forEach(it => it.el.remove());
  RB.items = [];
  $('#rbTrail').innerHTML = '';
  rbFx.querySelectorAll('.rbSpark').forEach(e => e.remove());
  rbEl.classList.remove('armed', 'giant', 'happy', 'bop');
  rbWorld.classList.remove('cine', 'flash');
  RB.cuts = [];
  rbDoorReset();
  Object.assign(RBP, POSE.rest);
  rbApply();
  $('#rbBowl').classList.remove('up', 'sliced');
  rbSet(0);
}
function robotSync() {
  rbSet(GAME.playing() ? rbTarget(GAME.good()) : 0);
}

// ---------- garage door: a surprise behind it, once per break ----------
const RB_SCENES = [
  {
    name: 'robot friend',
    svg: `<rect width="200" height="160" fill="#3b2f4a"/><rect y="124" width="200" height="36" fill="#2b2238"/><g class="hop"><rect x="86" y="120" width="10" height="16" rx="3" fill="#c94f7c"/><rect x="104" y="120" width="10" height="16" rx="3" fill="#c94f7c"/><rect x="80" y="80" width="40" height="44" rx="8" fill="#ff7aa8"/><circle cx="100" cy="100" r="7" fill="#ffd23f"/><rect x="62" y="86" width="20" height="10" rx="5" fill="#ff7aa8"/><g class="wave"><rect x="118" y="64" width="10" height="28" rx="5" fill="#ff7aa8"/></g><rect x="76" y="48" width="48" height="36" rx="10" fill="#ffd1e1"/><rect x="84" y="58" width="32" height="14" rx="6" fill="#2b2238"/><circle cx="94" cy="65" r="4" fill="#4cf2ff"/><circle cx="106" cy="65" r="4" fill="#4cf2ff"/><path d="M93 76q7 5 14 0" stroke="#c94f7c" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M100 48V38" stroke="#9aa3b5" stroke-width="3"/><circle class="tw" cx="100" cy="35" r="5" fill="#ffd23f"/></g><path class="heart" d="M100 24c-4-6-12-2-8 4l8 8 8-8c4-6-4-10-8-4z" fill="#ff4d6d"/>`,
    snd() {
      [988, 1319, 1175, 1568].forEach((f, i) => tone(f, i * 0.13, 0.1, 'square', 0.05));
      setTimeout(() => [1568, 2093].forEach((f, i) => tone(f, i * 0.1, 0.12, 'square', 0.04)), 900);
    },
  },
  {
    name: 'broom closet',
    svg: `<rect width="200" height="160" fill="#7a5532"/><path d="M25 0V140M50 0V140M75 0V140M100 0V140M125 0V140M150 0V140M175 0V140" stroke="#6a4728" stroke-width="2"/><rect x="14" y="40" width="72" height="6" fill="#5a3a1e"/><rect x="20" y="20" width="12" height="20" rx="3" fill="#4cc9f0"/><rect x="38" y="25" width="10" height="15" rx="3" fill="#ffd23f"/><rect x="54" y="18" width="14" height="22" rx="3" fill="#7bd389"/><rect y="140" width="200" height="20" fill="#4a3220"/><path d="M20 112h40l-4 30H24z" fill="#9aa3b5"/><path d="M20 112q20-18 40 0" stroke="#666" stroke-width="2" fill="none"/><rect x="176" y="40" width="5" height="96" fill="#9aa3b5"/><path d="M168 132h21l4 10h-29z" fill="#cfd6e4"/><ellipse class="dust" cx="140" cy="138" rx="34" ry="9" fill="#d8c3a5"/><g class="topple"><rect x="84" y="28" width="6" height="92" fill="#c98a4b"/><rect x="76" y="114" width="22" height="6" fill="#e63946"/><path d="M75 120h24l6 20H69z" fill="#ffd23f"/></g>`,
    snd() {
      setTimeout(() => {
        noiseBurst(0.35, 0.2);
        [300, 260, 210].forEach((f, i) => tone(f, i * 0.07, 0.12, 'square', 0.06));
      }, 1500);
    },
  },
  {
    name: 'penguins',
    svg: `<defs><linearGradient id="rbSky" x2="0" y2="1"><stop offset="0" stop-color="#bfe7ff"/><stop offset="1" stop-color="#eef9ff"/></linearGradient></defs><rect width="200" height="160" fill="url(#rbSky)"/><circle cx="40" cy="34" r="14" fill="#fff6c8"/><path d="M0 96L30 70L52 88L86 60L120 92L150 72L200 98V160H0Z" fill="#dff1fb"/><rect y="112" width="200" height="48" fill="#fff"/><path d="M0 116q50 8 100 0t100 0" stroke="#cfe6f5" stroke-width="3" fill="none"/><g class="waddle" style="animation-delay:0s"><g transform="translate(205 108)"><g class="rock"><ellipse cx="10" cy="18" rx="10" ry="13" fill="#1d1d2e"/><ellipse cx="10" cy="20" rx="6.5" ry="9.5" fill="#fff"/><circle cx="7" cy="9" r="1.7" fill="#fff"/><circle cx="13" cy="9" r="1.7" fill="#fff"/><circle cx="7.3" cy="9.2" r=".9" fill="#000"/><circle cx="13.3" cy="9.2" r=".9" fill="#000"/><path d="M8 12l2 3 2-3z" fill="#ff8c42"/><path d="M0 18q-3 5 1 8M20 18q3 5-1 8" stroke="#1d1d2e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4 31h5M11 31h5" stroke="#ff8c42" stroke-width="2.5" stroke-linecap="round"/></g></g></g><g class="waddle" style="animation-delay:0.35s"><g transform="translate(232 112)"><g class="rock"><ellipse cx="10" cy="18" rx="10" ry="13" fill="#1d1d2e"/><ellipse cx="10" cy="20" rx="6.5" ry="9.5" fill="#fff"/><circle cx="7" cy="9" r="1.7" fill="#fff"/><circle cx="13" cy="9" r="1.7" fill="#fff"/><circle cx="7.3" cy="9.2" r=".9" fill="#000"/><circle cx="13.3" cy="9.2" r=".9" fill="#000"/><path d="M8 12l2 3 2-3z" fill="#ff8c42"/><path d="M0 18q-3 5 1 8M20 18q3 5-1 8" stroke="#1d1d2e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4 31h5M11 31h5" stroke="#ff8c42" stroke-width="2.5" stroke-linecap="round"/></g></g></g><g class="waddle" style="animation-delay:0.7s"><g transform="translate(259 106)"><g class="rock"><ellipse cx="10" cy="18" rx="10" ry="13" fill="#1d1d2e"/><ellipse cx="10" cy="20" rx="6.5" ry="9.5" fill="#fff"/><circle cx="7" cy="9" r="1.7" fill="#fff"/><circle cx="13" cy="9" r="1.7" fill="#fff"/><circle cx="7.3" cy="9.2" r=".9" fill="#000"/><circle cx="13.3" cy="9.2" r=".9" fill="#000"/><path d="M8 12l2 3 2-3z" fill="#ff8c42"/><path d="M0 18q-3 5 1 8M20 18q3 5-1 8" stroke="#1d1d2e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4 31h5M11 31h5" stroke="#ff8c42" stroke-width="2.5" stroke-linecap="round"/></g></g></g><g class="slide"><g transform="translate(215 118)"><ellipse cx="10" cy="18" rx="10" ry="13" fill="#1d1d2e"/><ellipse cx="10" cy="20" rx="6.5" ry="9.5" fill="#fff"/><circle cx="7" cy="9" r="1.7" fill="#fff"/><circle cx="13" cy="9" r="1.7" fill="#fff"/><path d="M8 12l2 3 2-3z" fill="#ff8c42"/></g></g><circle class="flake" cx="0" cy="0" r="1.2" fill="#fff" style="animation-duration:3s;animation-delay:-0.0s"/><circle class="flake" cx="37" cy="0" r="1.7999999999999998" fill="#fff" style="animation-duration:4s;animation-delay:-0.7s"/><circle class="flake" cx="74" cy="0" r="2.4" fill="#fff" style="animation-duration:5s;animation-delay:-1.4s"/><circle class="flake" cx="111" cy="0" r="1.2" fill="#fff" style="animation-duration:6s;animation-delay:-2.1s"/><circle class="flake" cx="148" cy="0" r="1.7999999999999998" fill="#fff" style="animation-duration:3s;animation-delay:-2.8s"/><circle class="flake" cx="185" cy="0" r="2.4" fill="#fff" style="animation-duration:4s;animation-delay:-3.5s"/><circle class="flake" cx="22" cy="0" r="1.2" fill="#fff" style="animation-duration:5s;animation-delay:-0.2s"/><circle class="flake" cx="59" cy="0" r="1.7999999999999998" fill="#fff" style="animation-duration:6s;animation-delay:-0.9s"/><circle class="flake" cx="96" cy="0" r="2.4" fill="#fff" style="animation-duration:3s;animation-delay:-1.6s"/><circle class="flake" cx="133" cy="0" r="1.2" fill="#fff" style="animation-duration:4s;animation-delay:-2.3s"/><circle class="flake" cx="170" cy="0" r="1.7999999999999998" fill="#fff" style="animation-duration:5s;animation-delay:-3.0s"/><circle class="flake" cx="7" cy="0" r="2.4" fill="#fff" style="animation-duration:6s;animation-delay:-3.7s"/><circle class="flake" cx="44" cy="0" r="1.2" fill="#fff" style="animation-duration:3s;animation-delay:-0.4s"/><circle class="flake" cx="81" cy="0" r="1.7999999999999998" fill="#fff" style="animation-duration:4s;animation-delay:-1.1s"/><circle class="flake" cx="118" cy="0" r="2.4" fill="#fff" style="animation-duration:5s;animation-delay:-1.8s"/><circle class="flake" cx="155" cy="0" r="1.2" fill="#fff" style="animation-duration:6s;animation-delay:-2.5s"/><circle class="flake" cx="192" cy="0" r="1.7999999999999998" fill="#fff" style="animation-duration:3s;animation-delay:-3.2s"/><circle class="flake" cx="29" cy="0" r="2.4" fill="#fff" style="animation-duration:4s;animation-delay:-3.9s"/><circle class="flake" cx="66" cy="0" r="1.2" fill="#fff" style="animation-duration:5s;animation-delay:-0.6s"/><circle class="flake" cx="103" cy="0" r="1.7999999999999998" fill="#fff" style="animation-duration:6s;animation-delay:-1.3s"/><circle class="flake" cx="140" cy="0" r="2.4" fill="#fff" style="animation-duration:3s;animation-delay:-2.0s"/><circle class="flake" cx="177" cy="0" r="1.2" fill="#fff" style="animation-duration:4s;animation-delay:-2.7s"/>`,
    snd() {
      noiseBurst(1.6, 0.03);
      [0, 0.6, 1.3, 2.1].forEach((t, i) => {
        tone(640 - i * 30, t + 0.4, 0.12, 'square', 0.04, 520);
        tone(600 - i * 30, t + 0.55, 0.12, 'square', 0.035, 480);
      });
      setTimeout(() => sweep(900, 500, 0.8, 'sine', 0.05), 1300);
    },
  },
  {
    name: 'disco',
    svg: `<rect width="200" height="160" fill="#1a0f2e"/><rect class="tw" x="0" y="120" width="25" height="20" fill="#ff4fd8" opacity=".85" style="animation-delay:-0.0s"/><rect class="tw" x="0" y="140" width="25" height="20" fill="#7bff8a" opacity=".85" style="animation-delay:-0.3s"/><rect class="tw" x="25" y="120" width="25" height="20" fill="#4cf2ff" opacity=".85" style="animation-delay:-0.7s"/><rect class="tw" x="25" y="140" width="25" height="20" fill="#b17cf0" opacity=".85" style="animation-delay:-0.0s"/><rect class="tw" x="50" y="120" width="25" height="20" fill="#ffd23f" opacity=".85" style="animation-delay:-0.4s"/><rect class="tw" x="50" y="140" width="25" height="20" fill="#ff4fd8" opacity=".85" style="animation-delay:-0.7s"/><rect class="tw" x="75" y="120" width="25" height="20" fill="#7bff8a" opacity=".85" style="animation-delay:-0.1s"/><rect class="tw" x="75" y="140" width="25" height="20" fill="#4cf2ff" opacity=".85" style="animation-delay:-0.4s"/><rect class="tw" x="100" y="120" width="25" height="20" fill="#b17cf0" opacity=".85" style="animation-delay:-0.8s"/><rect class="tw" x="100" y="140" width="25" height="20" fill="#ffd23f" opacity=".85" style="animation-delay:-0.1s"/><rect class="tw" x="125" y="120" width="25" height="20" fill="#ff4fd8" opacity=".85" style="animation-delay:-0.5s"/><rect class="tw" x="125" y="140" width="25" height="20" fill="#7bff8a" opacity=".85" style="animation-delay:-0.8s"/><rect class="tw" x="150" y="120" width="25" height="20" fill="#4cf2ff" opacity=".85" style="animation-delay:-0.2s"/><rect class="tw" x="150" y="140" width="25" height="20" fill="#b17cf0" opacity=".85" style="animation-delay:-0.5s"/><rect class="tw" x="175" y="120" width="25" height="20" fill="#ffd23f" opacity=".85" style="animation-delay:-0.9s"/><rect class="tw" x="175" y="140" width="25" height="20" fill="#ff4fd8" opacity=".85" style="animation-delay:-0.2s"/><g opacity=".55" style="mix-blend-mode:screen"><path class="beam" d="M100 30L60 160H80Z" fill="#ff4fd8"/><path class="beam" style="animation-delay:-.4s" d="M100 30L130 160H150Z" fill="#4cf2ff"/><path class="beam" style="animation-delay:-.8s" d="M100 30L95 160H115Z" fill="#ffd23f"/></g><path d="M100 0V14" stroke="#9aa3b5" stroke-width="2"/><circle cx="100" cy="30" r="16" fill="#cfd6e4"/><g class="spin"><path d="M84 30h32M100 14v32M88 19l24 22M112 19l-24 22" stroke="#9aa3b5" stroke-width="1.5"/><circle cx="94" cy="24" r="2" fill="#fff"/><circle cx="108" cy="36" r="1.6" fill="#fff"/></g>`,
    snd() {
      const n = [45, 45, 52, 45, 48, 45, 52, 55];
      n.forEach((m, i) => {
        tone(midi(m + 12), i * 0.18, 0.14, 'square', 0.05);
        if (i % 2) noiseBurst(0.03, 0.08, i * 0.18);
      });
      setTimeout(() => [76, 79, 83].forEach((m, i) => tone(midi(m), i * 0.09, 0.2, 'triangle', 0.06)), 1450);
    },
  },
  {
    name: 'space',
    svg: `<rect width="200" height="160" fill="#0b1030"/><circle class="tw" cx="0" cy="0" r="0.8" fill="#fff" style="animation-delay:-0.00s"/><circle class="tw" cx="53" cy="29" r="1.3" fill="#fff" style="animation-delay:-0.37s"/><circle class="tw" cx="106" cy="58" r="1.8" fill="#fff" style="animation-delay:-0.74s"/><circle class="tw" cx="159" cy="87" r="0.8" fill="#fff" style="animation-delay:-1.11s"/><circle class="tw" cx="12" cy="116" r="1.3" fill="#fff" style="animation-delay:-0.28s"/><circle class="tw" cx="65" cy="145" r="1.8" fill="#fff" style="animation-delay:-0.65s"/><circle class="tw" cx="118" cy="24" r="0.8" fill="#fff" style="animation-delay:-1.02s"/><circle class="tw" cx="171" cy="53" r="1.3" fill="#fff" style="animation-delay:-0.19s"/><circle class="tw" cx="24" cy="82" r="1.8" fill="#fff" style="animation-delay:-0.56s"/><circle class="tw" cx="77" cy="111" r="0.8" fill="#fff" style="animation-delay:-0.93s"/><circle class="tw" cx="130" cy="140" r="1.3" fill="#fff" style="animation-delay:-0.10s"/><circle class="tw" cx="183" cy="19" r="1.8" fill="#fff" style="animation-delay:-0.47s"/><circle class="tw" cx="36" cy="48" r="0.8" fill="#fff" style="animation-delay:-0.84s"/><circle class="tw" cx="89" cy="77" r="1.3" fill="#fff" style="animation-delay:-0.01s"/><circle class="tw" cx="142" cy="106" r="1.8" fill="#fff" style="animation-delay:-0.38s"/><circle class="tw" cx="195" cy="135" r="0.8" fill="#fff" style="animation-delay:-0.75s"/><circle class="tw" cx="48" cy="14" r="1.3" fill="#fff" style="animation-delay:-1.12s"/><circle class="tw" cx="101" cy="43" r="1.8" fill="#fff" style="animation-delay:-0.29s"/><circle class="tw" cx="154" cy="72" r="0.8" fill="#fff" style="animation-delay:-0.66s"/><circle class="tw" cx="7" cy="101" r="1.3" fill="#fff" style="animation-delay:-1.03s"/><circle class="tw" cx="60" cy="130" r="1.8" fill="#fff" style="animation-delay:-0.20s"/><circle class="tw" cx="113" cy="9" r="0.8" fill="#fff" style="animation-delay:-0.57s"/><circle class="tw" cx="166" cy="38" r="1.3" fill="#fff" style="animation-delay:-0.94s"/><circle class="tw" cx="19" cy="67" r="1.8" fill="#fff" style="animation-delay:-0.11s"/><circle class="tw" cx="72" cy="96" r="0.8" fill="#fff" style="animation-delay:-0.48s"/><circle class="tw" cx="125" cy="125" r="1.3" fill="#fff" style="animation-delay:-0.85s"/><circle class="tw" cx="178" cy="4" r="1.8" fill="#fff" style="animation-delay:-0.02s"/><circle class="tw" cx="31" cy="33" r="0.8" fill="#fff" style="animation-delay:-0.39s"/><circle class="tw" cx="84" cy="62" r="1.3" fill="#fff" style="animation-delay:-0.76s"/><circle class="tw" cx="137" cy="91" r="1.8" fill="#fff" style="animation-delay:-1.13s"/><circle cx="40" cy="120" r="26" fill="#b17cf0"/><path d="M22 108q20 6 36 0" stroke="#d6b8ff" stroke-width="3" fill="none" opacity=".7"/><ellipse cx="40" cy="120" rx="44" ry="9" fill="none" stroke="#ffd23f" stroke-width="3" transform="rotate(-15 40 120)"/><g class="ufo"><g transform="translate(30 50)"><ellipse cx="0" cy="0" rx="26" ry="8" fill="#9aa3b5"/><path d="M-12 -3q12-16 24 0z" fill="#4cf2ff" opacity=".85"/><circle cx="-14" cy="2" r="2" fill="#ffd23f" class="tw"/><circle cx="0" cy="4" r="2" fill="#ff4d6d" class="tw" style="animation-delay:-.4s"/><circle cx="14" cy="2" r="2" fill="#7bff8a" class="tw" style="animation-delay:-.8s"/></g></g>`,
    snd() {
      const a = ac();
      if (!a || !S.sfx) return;
      const o = a.createOscillator(),
        g = a.createGain(),
        l = a.createOscillator(),
        lg = a.createGain(),
        t = a.currentTime + 0.3;
      o.type = 'sine';
      o.frequency.setValueAtTime(500, t);
      o.frequency.linearRampToValueAtTime(1100, t + 1.5);
      o.frequency.linearRampToValueAtTime(700, t + 3);
      l.frequency.value = 6;
      lg.gain.value = 25;
      l.connect(lg);
      lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.3);
      g.gain.setValueAtTime(0.06, t + 2.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      o.connect(g);
      g.connect(a.destination);
      o.start(t);
      o.stop(t + 3.3);
      l.start(t);
      l.stop(t + 3.3);
    },
  },
];
const rbDoor = $('#rbDoor');
const rbDoorKey = () => GAME.trialNumber();
const rbDoorReady = () => !RB.ending && !RB.doorBusy && RB.doorAt !== rbDoorKey();
function rbDoorLight() {
  rbDoor.classList.toggle('ready', rbDoorReady());
}
function rattle() {
  for (let i = 0; i < 10; i++) noiseBurst(0.03, 0.07, i * 0.08);
  sweep(180, 140, 0.9, 'sawtooth', 0.025);
}
rbDoor.addEventListener('pointerdown', () => {
  ac();
  if (!rbDoorReady()) {
    retrigger(rbDoor, 'nope', 320);
    tone(160, 0, 0.12, 'square', 0.05);
    return;
  }
  RB.doorAt = rbDoorKey();
  RB.doorBusy = true;
  let k;
  do {
    k = Math.floor(Math.random() * RB_SCENES.length);
  } while (k === RB.lastScene && RB_SCENES.length > 1);
  RB.lastScene = k;
  const sc = RB_SCENES[k];
  $('#rbBehind').innerHTML =
    `<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice">${sc.svg}</svg>`;
  rbDoor.classList.add('open');
  rattle();
  setTimeout(() => sc.snd(), 700);
  logTap('garage door: ' + sc.name);
  rbDoorLight();
  RB.doorT = [
    setTimeout(() => {
      rbDoor.classList.remove('open');
      rattle();
    }, 5600),
    setTimeout(() => {
      RB.doorBusy = false;
      $('#rbBehind').innerHTML = '';
      rbDoorLight();
    }, 6700),
  ];
});
function rbDoorReset() {
  (RB.doorT || []).forEach(clearTimeout);
  RB.doorBusy = false;
  RB.doorAt = null;
  rbDoor.classList.remove('open');
  $('#rbBehind').innerHTML = '';
}
setInterval(() => {
  if (theme === 'robot') rbDoorLight();
}, 400);

// ---------- robot colourways (paint station by the garage) ----------
const RB_COLORS = {
  blue: ['#3a86ff', '#2f6fd6', '#ffd23f', '#ffb020'],
  pink: ['#ff7aa8', '#e0558a', '#c9a7ff', '#a67ee8'],
  green: ['#2ec27e', '#1f9a62', '#ff9f3a', '#e9803a'],
};
function rbColor(name, animate) {
  if (!RB_COLORS[name]) name = 'blue';
  const c = RB_COLORS[name],
    w = $('#robotWorld');
  ['--rbA', '--rbB', '--rbC', '--rbD'].forEach((v, i) => w.style.setProperty(v, c[i]));
  $$('#rbPaint button').forEach(b => b.classList.toggle('on', b.dataset.c === name));
  try {
    localStorage.setItem('rbColor', name);
  } catch (e) {}
  if (!animate) return;
  w.classList.add('painting');
  setTimeout(() => w.classList.remove('painting'), 700);
  noiseBurst(0.45, 0.08);
  sweep(900, 1500, 0.35, 'sine', 0.04);
  [784, 988, 1319].forEach((f, i) => tone(f, 0.2 + i * 0.08, 0.12, 'square', 0.04));
  rbSparks(rbEl, 14);
  retrigger(rbEl, 'bop', 600);
  rbPose({ head: -14, ls: -20, le: -30 }, 160, 'out');
  setTimeout(() => rbPose('rest', 420, 'back'), 360);
}
$('#rbPaint').addEventListener('pointerdown', e => {
  const b = e.target.closest('button');
  if (!b || RB.ending) return;
  ac();
  rbColor(b.dataset.c, true);
  logTap('robot colour: ' + b.dataset.c);
});
rbColor(
  (() => {
    try {
      return localStorage.getItem('rbColor');
    } catch (e) {
      return null;
    }
  })() || 'blue',
  false
);
// the garage peeks open a little now and then between trials (a hint that it can be tapped)
let rbPeekAt = performance.now() + 5000;
setInterval(() => {
  const now = performance.now();
  if (theme !== 'robot' || now < rbPeekAt) return;
  rbPeekAt = now + 6500 + Math.random() * 4000;
  if (!rbDoorReady() || rbDoor.classList.contains('open') || app.classList.contains('cardsUp')) return;
  const bh = $('#rbBehind');
  if (!bh.innerHTML)
    bh.innerHTML =
      '<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMax slice"><rect width="200" height="160" fill="#0d1018"/><g class="rbPeekEyes" fill="#ffe66b"><circle cx="88" cy="150" r="4"/><circle cx="112" cy="150" r="4"/></g></svg>';
  rbDoor.classList.add('peek');
  for (let i = 0; i < 3; i++) noiseBurst(0.02, 0.025, i * 0.06);
  setTimeout(() => {
    rbDoor.classList.remove('peek');
    setTimeout(() => {
      if (!RB.doorBusy && !rbDoor.classList.contains('open')) bh.innerHTML = '';
    }, 500);
  }, 1300);
}, 500);

// ================= play time in the hangar =================
// Between trials every finished part of the robot does its own trick: the boots are jets, the fists fly,
// the chest is a boombox, the head spins. A tap anywhere else drops a bouncy ball, and the drone delivers
// a crate of them. It all stops the moment the next trial starts.
const RBP2 = { on: false, balls: [], raf: 0, last: 0, watch: 0, busy: 0, timers: [], n: 0 };
const rbLive = () => theme === 'robot' && GAME.playTime() && !RB.ending;
const rbLater = (ms, fn) => RBP2.timers.push(setTimeout(fn, ms));
// called with every correct answer: opens with play time, closes when the next trial starts
function rbPlayWatch() {
  const t0 = performance.now();
  clearInterval(RBP2.watch);
  RBP2.watch = setInterval(() => {
    const live = rbLive();
    if (live) RBP2.on = true;
    else if (RBP2.on) rbPlayStop();
    else if (performance.now() - t0 > 20000) clearInterval(RBP2.watch);
  }, 80);
}
function rbPlayStop() {
  clearInterval(RBP2.watch);
  cancelAnimationFrame(RBP2.raf);
  RBP2.timers.forEach(clearTimeout);
  Object.assign(RBP2, { on: false, balls: [], raf: 0, busy: 0, timers: [] });
  $('#rbToys').innerHTML = '';
  rbWorld.classList.remove('disco');
  rbEl.classList.remove('jets', 'fistL', 'fistR', 'happy', 'bop');
  $('#rbHead').classList.remove('whirl');
  rbEl.getAnimations().forEach(a => a.cancel());
  if (!RB.ending) rbPose('rest', 250, 'inout');
}
// ---------- bouncy things ----------
const RB_BALLS = [
  c => `<circle cx="30" cy="30" r="28" fill="${c}"/><path d="M4 22Q30 40 56 22M4 38Q30 56 56 38" stroke="#fff" stroke-width="6" fill="none"/><ellipse cx="20" cy="15" rx="8" ry="5" fill="#fff" opacity=".7"/>`,
  c => `<circle cx="30" cy="30" r="28" fill="${c}"/><path d="M30 10l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="#fff"/><ellipse cx="19" cy="13" rx="7" ry="4" fill="#fff" opacity=".6"/>`,
  c => `<path d="M30 2L54 16V44L30 58L6 44V16Z" fill="#cfd6e4"/><path d="M30 2L54 16V44L30 58Z" fill="#a9b3c6"/><circle cx="30" cy="30" r="12" fill="#3a4258"/><circle cx="30" cy="30" r="12" fill="none" stroke="${c}" stroke-width="4"/>`,
];
const RB_BCOL = ['#ff6b8b', '#ffd23f', '#43c96a', '#4cc9f0', '#b17cf0', '#ff9f3a'];
function rbBall(x, y, vx, vy) {
  const el = document.createElement('div'),
    W = rbWorld.clientWidth,
    s = Math.max(34, Math.min(66, W * 0.05)) * (0.8 + Math.random() * 0.5),
    k = RBP2.n++;
  if (RBP2.balls.length >= 16) RBP2.balls.shift().el.remove();
  el.className = 'rbBall';
  el.style.width = el.style.height = s + 'px';
  el.innerHTML = `<svg viewBox="0 0 60 60">${RB_BALLS[k % 3](RB_BCOL[k % 6])}</svg>`;
  $('#rbToys').appendChild(el);
  RBP2.balls.push({ el, x, y, vx, vy, s, a: 0, f: [523, 587, 659, 784, 880, 1047][k % 6], fl: 0.84 + Math.random() * 0.11, b: 0 });
  if (!RBP2.raf) {
    RBP2.last = performance.now();
    RBP2.raf = requestAnimationFrame(rbBallFrame);
  }
}
function rbBallFrame(now) {
  const dt = Math.min(0.04, (now - RBP2.last) / 1000),
    W = rbWorld.clientWidth,
    H = rbWorld.clientHeight;
  RBP2.last = now;
  let moving = false;
  RBP2.balls.forEach(b => {
    b.vy += H * 2.6 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const fl = H * b.fl - b.s / 2;
    if (b.y > fl) {
      b.y = fl;
      if (b.vy > H * 0.12) tone(b.f, 0, 0.07, 'triangle', Math.min(0.13, (b.vy / H) * 0.09));
      b.vy = b.vy > H * 0.1 ? -b.vy * 0.76 : 0;
      b.vx *= 0.96;
    }
    if (b.x < b.s / 2 || b.x > W - b.s / 2) {
      b.x = Math.max(b.s / 2, Math.min(W - b.s / 2, b.x));
      b.vx *= -0.85;
    }
    if (!b.vy) b.vx *= 1 - 1.4 * dt;
    b.a += (b.vx / b.s) * 115 * dt;
    if (Math.abs(b.vx) > 4 || b.vy) moving = true;
    b.el.style.transform = `translate(${(b.x - b.s / 2).toFixed(1)}px,${(b.y - b.s / 2).toFixed(1)}px) rotate(${b.a.toFixed(0)}deg)`;
  });
  RBP2.raf = moving ? requestAnimationFrame(rbBallFrame) : 0;
}
function rbKick(power) {
  const H = rbWorld.clientHeight;
  RBP2.balls.forEach(b => {
    b.vy = -H * (0.9 + Math.random() * 0.7) * power;
    b.vx += (Math.random() - 0.5) * H * 1.4;
  });
  if (RBP2.balls.length && !RBP2.raf) {
    RBP2.last = performance.now();
    RBP2.raf = requestAnimationFrame(rbBallFrame);
  }
}
// ---------- the robot's tricks, one for each part ----------
const rbSay = txt => {
  const r = $('#rbHead').getBoundingClientRect(),
    b = r.width ? r : rbEl.getBoundingClientRect();
  popText(rbWorld, 'rbSay', txt, b.right + 24, b.top + 8);
};
const RB_TRICK = {
  // the boots are jets: up he goes, and the landing bounces every ball on the floor
  rbLegs() {
    RBP2.busy = performance.now() + 1500;
    rbEl.classList.add('jets');
    noiseBurst(0.8, 0.14);
    sweep(90, 420, 0.7, 'sawtooth', 0.05);
    rbPose({ s: -22, ls: 22, e: -14, le: 14, head: -6 }, 300, 'out');
    rbEl.animate(
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(2%) scaleY(.96)', offset: 0.1 },
        { transform: 'translateY(-24%)', offset: 0.45, easing: 'ease-in-out' },
        { transform: 'translateY(-20%)', offset: 0.65, easing: 'ease-in' },
        { transform: 'translateY(0)', offset: 0.92 },
        { transform: 'translateY(0)' },
      ],
      { duration: 1300, easing: 'ease-out' }
    );
    rbLater(1190, () => {
      rbEl.classList.remove('jets');
      tone(70, 0, 0.35, 'sine', 0.4, 38);
      clank();
      retrigger(rbWorld, 'shake', 300);
      rbKick(1);
      rbPose('rest', 400, 'back');
    });
  },
  // the chest is a boombox: coloured lights and a dance
  rbTorso() {
    RBP2.busy = performance.now() + 3300;
    rbWorld.classList.add('disco');
    const bass = [45, 45, 57, 45, 48, 48, 60, 52, 45, 45, 57, 45, 52, 55, 57, 64];
    bass.forEach((m, i) => {
      tone(midi(m), i * 0.19, 0.16, 'square', 0.07);
      if (i % 2) noiseBurst(0.04, 0.1, i * 0.19);
      else tone(110, i * 0.19, 0.12, 'sine', 0.3, 45);
      if (i % 4 === 2) tone(midi([69, 72, 76, 81][i >> 2]), i * 0.19, 0.3, 'triangle', 0.09);
    });
    const moves = [
      { s: -120, e: -30, ls: 20, le: -70, lean: -4, head: 10 },
      { s: -20, e: 70, ls: 120, le: 30, lean: 4, head: -10 },
      { s: -150, e: 20, ls: 150, le: -20, lean: 0, head: 0 },
      { s: -60, e: -70, ls: 60, le: 70, lean: 0, head: 12 },
    ];
    for (let i = 0; i < 8; i++)
      rbLater(i * 380, () => {
        rbPose(moves[i % 4], 260, 'back');
        retrigger(rbEl, 'bop', 360);
        if (i % 2 === 0) rbKick(0.45);
      });
    rbLater(3080, () => {
      rbPose('rest', 400, 'back');
      rbWorld.classList.remove('disco');
    });
  },
  rbArmL() {
    rbFist('L');
  },
  rbArmR() {
    rbFist('R');
  },
  // the head goes all the way round, and has something to say
  rbHead() {
    RBP2.busy = performance.now() + 1100;
    retrigger($('#rbHead'), 'whirl', 900);
    retrigger(rbEl, 'happy', 1700);
    const w = pick(['BEEP BOOP!', 'BZZT!', 'HA HA HA!', 'WOW!', 'I AM ROBOT!']);
    [0, 1, 2, 3, 4, 5].forEach(i => tone([660, 880, 740, 990, 830, 1320][i], i * 0.11, 0.09, 'square', 0.06));
    rbLater(450, () => rbSay(w));
  },
};
// rocket fists: the left one goes up through the roof, the right one bonks the garage door
function rbFist(side) {
  RBP2.busy = performance.now() + 1500;
  const R = side === 'R',
    aim = R ? { s: -86, e: -4, lean: 4, head: 4 } : { ls: 168, le: 4, lean: -3, head: -8 };
  rbPose(aim, 260, 'back');
  sweep(200, 500, 0.24, 'sine', 0.08);
  rbLater(330, () => {
    const W = rbWorld.clientWidth,
      H = rbWorld.clientHeight,
      f = $(R ? '#rbArmR .fist' : '#rbArmL .fist').getBoundingClientRect(),
      w = rbWorld.getBoundingClientRect(),
      x = f.left + f.width / 2 - w.left,
      y = f.top + f.height / 2 - w.top,
      s = rbEl.offsetWidth * 0.14,
      tx = R ? Math.max(40, Math.min(W * 0.72, W - s * 2) - x) : 0,
      ty = R ? H * 0.36 - y : -y - s * 3,
      el = document.createElement('div');
    el.className = 'rbFist';
    el.style.width = s + 'px';
    el.innerHTML = `<svg viewBox="0 0 60 110" style="transform:rotate(${R ? 90 : 0}deg)"><path class="rbFl" d="M14 58Q30 116 46 58Z" fill="#ff9f3a"/><path class="rbFl" d="M21 58Q30 92 39 58Z" fill="#fff6c2"/><rect x="6" y="4" width="48" height="50" rx="15" fill="#eef2f7"/><path d="M18 6v18M30 5v20M42 6v18" stroke="#b9c2d0" stroke-width="4" stroke-linecap="round"/><rect x="10" y="48" width="40" height="12" rx="4" fill="#5a6380"/></svg>`;
    $('#rbToys').appendChild(el);
    rbEl.classList.add('fist' + side);
    noiseBurst(0.4, 0.14);
    sweep(300, 900, 0.35, 'sawtooth', 0.05);
    const at = (dx, dy) => `translate(${x + dx - s / 2}px,${y + dy - s / 2}px)`;
    el.animate(
      [
        { transform: at(0, 0), easing: 'cubic-bezier(.4,0,.9,.6)' },
        { transform: at(tx, ty), offset: 0.42, easing: 'ease-out' },
        { transform: at(tx, ty), offset: 0.5, easing: 'cubic-bezier(.4,0,.4,1)' },
        { transform: at(0, 0) },
      ],
      { duration: 1050 }
    ).onfinish = () => {
      el.remove();
      rbEl.classList.remove('fist' + side);
      clank();
      if (RBP2.on) rbPose('rest', 400, 'back');
    };
    rbLater(440, () => {
      if (R) {
        tone(140, 0, 0.3, 'square', 0.12, 90);
        noiseBurst(0.2, 0.2);
        retrigger(rbDoor, 'nope', 320);
        popText(rbWorld, 'rbSay', 'BONK!', w.left + x + tx, w.top + y + ty - 30);
        rbKick(0.4);
      } else {
        clank();
        for (let i = 0; i < 3; i++) rbBall(x + (i - 1) * 40, -30 - i * 40, (Math.random() - 0.3) * W * 0.4, 0);
      }
    });
  });
}
// true if a tap on the robot was used for a trick
function rbTrick(e) {
  if (!rbLive()) return false;
  const p = e.target.closest('.rb-part');
  if (!p || !p.classList.contains('on')) return false;
  RBP2.on = true;
  if (performance.now() < RBP2.busy) return true;
  logTap('robot ' + { rbLegs: 'boots', rbTorso: 'boombox', rbArmL: 'left fist', rbArmR: 'right fist', rbHead: 'head' }[p.id]);
  RB_TRICK[p.id]();
  return true;
}
rbWorld.addEventListener('pointerdown', e => {
  if (!rbLive()) return;
  if (e.target.closest('button,.rbDoor,#robot,#rbBeacon,#rbDrone')) return;
  ac();
  RBP2.on = true;
  const w = rbWorld.getBoundingClientRect();
  sweep(300, 620, 0.1, 'sine', 0.12);
  rbBall(e.clientX - w.left, e.clientY - w.top, (Math.random() - 0.5) * w.width * 0.5, -w.height * 0.5);
  logTap('bouncy ball');
});
// the drone brings a crate; it bursts open on the floor
function rbCrate() {
  if (!rbLive() || $('#rbToys .rbCrate')) return;
  RBP2.on = true;
  const d = $('#rbDrone').getBoundingClientRect(),
    w = rbWorld.getBoundingClientRect(),
    s = Math.max(56, w.width * 0.08),
    x = d.left + d.width / 2 - w.left,
    y = d.bottom - w.top,
    fl = w.height * 0.86 - s,
    el = document.createElement('div');
  el.className = 'rbCrate';
  el.style.width = s + 'px';
  el.innerHTML =
    '<svg viewBox="0 0 80 80"><rect x="2" y="2" width="76" height="76" rx="6" fill="#c98444"/><path d="M2 24H78M2 54H78" stroke="#9c6129" stroke-width="3"/><path d="M8 8L72 72M72 8L8 72" stroke="#a8682f" stroke-width="9"/><rect x="5" y="5" width="70" height="70" rx="4" fill="none" stroke="#8f5524" stroke-width="7"/></svg>';
  $('#rbToys').appendChild(el);
  sweep(900, 200, 0.55, 'sine', 0.1);
  el.animate([{ transform: `translate(${x - s / 2}px,${y}px)` }, { transform: `translate(${x - s / 2}px,${fl}px) rotate(8deg)` }], {
    duration: 620,
    easing: 'ease-in',
    fill: 'forwards',
  }).onfinish = () => {
    el.remove();
    if (!RBP2.on) return;
    noiseBurst(0.25, 0.25);
    tone(90, 0, 0.2, 'sine', 0.3, 50);
    [659, 784, 1047].forEach((f, i) => tone(f, 0.05 + i * 0.07, 0.2, 'triangle', 0.1));
    for (let i = 0; i < 6; i++) rbBall(x, fl + s * 0.4, (Math.random() - 0.5) * w.width * 0.9, -w.height * (0.8 + Math.random() * 0.7));
    retrigger(rbWorld, 'shake', 300);
  };
}

// ---------- taps ----------
rbEl.addEventListener('pointerdown', e => {
  if (RB.ending) return;
  ac();
  if (rbTrick(e)) return;
  retrigger(rbEl, 'bop', 600);
  rbPose({ head: -14, ls: -20, le: -30 }, 160, 'out');
  setTimeout(() => rbPose('rest', 420, 'back'), 360);
  tone(880, 0, 0.08, 'square', 0.06);
  tone(660, 0.1, 0.08, 'square', 0.06);
  tone(1175, 0.2, 0.1, 'square', 0.05);
  logTap('robot');
});
$('#rbBeacon').addEventListener('pointerdown', () => {
  ac();
  retrigger($('#rbBeacon'), 'on', 1600);
  [0, 0.4, 0.8].forEach(t => {
    sweep(600, 1100, 0.2, 'square', 0.04, t);
    sweep(1100, 600, 0.2, 'square', 0.04, t + 0.2);
  });
  logTap('alarm light');
});
$('#rbDrone').addEventListener('pointerdown', () => {
  ac();
  retrigger($('#rbDrone'), 'flip', 750);
  rbCrate();
  sweep(500, 1500, 0.3, 'square', 0.04);
  tone(1568, 0.3, 0.1, 'square', 0.04);
  logTap('drone');
});

registerChannel('robot', {
  name: 'Robot',
  thumb: `<rect width="160" height="100" fill="#3a4258"/><rect x="120" y="16" width="36" height="56" fill="#434b64"/><path d="M120 24h36M120 32h36M120 40h36M120 48h36M120 56h36M120 64h36" stroke="#4b5470" stroke-width="4"/><rect x="118" y="10" width="40" height="6" fill="#ffd23f"/><path d="M122 10l-4 6M130 10l-4 6M138 10l-4 6M146 10l-4 6M154 10l-4 6" stroke="#1d2230" stroke-width="2.5"/><circle cx="160" cy="20" r="2.5" fill="#43e06a"/><rect y="70" width="160" height="30" fill="#2c3243"/><path d="M0 74h160" stroke="#ffd23f" stroke-width="5" stroke-dasharray="10 10"/><rect x="62" y="44" width="36" height="34" rx="6" fill="#eef2f7"/><path d="M68 48h24l-3 18H71z" fill="#e63946"/><circle cx="80" cy="57" r="5" fill="#ffd23f"/><rect x="46" y="44" width="16" height="30" rx="6" fill="#3a86ff"/><rect x="98" y="44" width="16" height="30" rx="6" fill="#3a86ff"/><rect x="66" y="76" width="12" height="20" rx="4" fill="#2b3a67"/><rect x="82" y="76" width="12" height="20" rx="4" fill="#2b3a67"/><path d="M80 22L68 10h4l8 8 8-8h4z" fill="#ffd23f"/><rect x="66" y="18" width="28" height="24" rx="8" fill="#eef2f7"/><rect x="70" y="24" width="20" height="9" rx="4" fill="#12304a"/><circle cx="76" cy="28.5" r="2.5" fill="#4cf2ff"/><circle cx="84" cy="28.5" r="2.5" fill="#4cf2ff"/><rect x="108" y="6" width="5" height="46" rx="2.5" fill="#9ff7ff" transform="rotate(20 110 52)"/>`,
  label: 'Robot cam 4',
  lead: 'Listen carefully and build the robot!',
  get win() {
    return `Robot power! ${$('#rbBowl').classList.contains('sliced') ? 'Sliced watermelon' : 'Fruit salad'}!`;
  },
  soso: 'Great robot building!',
  again: 'Build again',
  endings: [
    ['plain', 'Power up + fruit slice'],
    ['giant', 'Giant watermelon'],
  ],
  reset() {
    robotReset();
  },
  sync() {
    robotSync();
  },
  idle() {
    robotSync();
  },
  reward() {
    robotReward();
  },
  music() {
    return playFactoryDnB();
  },
  pickEnding(perfect) {
    if (!perfect) return '';
    return Math.random() < 0.15 ? 'giant' : 'plain';
  },
  finish(perfect, mode) {
    return robotFinish(perfect, mode);
  },
});
