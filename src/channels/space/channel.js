// ================= space channel: fix the satellite =================
// An over-the-shoulder close shot: the astronaut works on an access panel that fills the screen.
// Every first-try correct answer (good/n of the way, ten steps) she reaches in with her drill and a hatch
// swings open, uncovering a new control (button, switch, knob, lever...) to play with between trials.
// A perfect game ends with her thrusters pushing back: the camera pulls out to show the whole satellite.
const sbW = $('#spaceWorld'),
  sbQ = s => sbW.querySelector(s),
  sbQA = s => [...sbW.querySelectorAll(s)],
  SBNS = 'http://www.w3.org/2000/svg';
const SB = {
  done: 0,
  to: 0,
  busy: 0,
  tok: 0,
  gen: 0,
  ending: false,
  final: false,
  timers: [],
  built: false,
  chaseT: 0,
  play: false, // the close-up between trials is showing
  rewarding: 0,
};
const sbTarget = () => Math.round(10 * GAME.progress());
const sbSpd = () => (SB.final ? 2.6 : SB.to - SB.done > 1 ? 1.9 : 1);
const sbAt = (ms, fn) => SB.timers.push(setTimeout(fn, ms));
const sbWait = ms => new Promise(r => SB.timers.push(setTimeout(r, ms / sbSpd())));
function sbGuard(tok) {
  return async p => {
    const v = await p;
    if (tok !== SB.tok) throw 'sbstop';
    return v;
  };
}

// ---------- sounds (all quiet when muted) ----------
function sbOsc(type, f, t, d, vol, f2, lp) {
  if (MUTED) return;
  const a = ac();
  if (!a || !S.sfx) return;
  const o = a.createOscillator(),
    g = a.createGain(),
    s = a.currentTime + (t || 0);
  o.type = type;
  o.frequency.setValueAtTime(f, s);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d);
  g.gain.setValueAtTime(0.0001, s);
  g.gain.exponentialRampToValueAtTime(vol, s + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  let n = o;
  if (lp) {
    const fl = a.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = lp;
    o.connect(fl);
    n = fl;
  }
  n.connect(g);
  g.connect(a.destination);
  o.start(s);
  o.stop(s + d + 0.05);
}
function sbNoise(d, vol, t, bp, q) {
  if (MUTED) return;
  const a = ac();
  if (!a || !S.sfx) return;
  const b = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate),
    x = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(),
    f = a.createBiquadFilter(),
    g = a.createGain(),
    st = a.currentTime + (t || 0);
  f.type = 'bandpass';
  f.frequency.value = bp || 1200;
  f.Q.value = q || 1;
  g.gain.setValueAtTime(vol, st);
  g.gain.exponentialRampToValueAtTime(0.0001, st + d);
  s.buffer = b;
  s.connect(f);
  f.connect(g);
  g.connect(a.destination);
  s.start(st);
}
const sbClick = () => {
  sbNoise(0.03, 0.25, 0, 3000, 2);
  sbOsc('square', 1800, 0, 0.02, 0.03);
};
function sbHum(f1, f2, d) {
  if (MUTED) return;
  const a = ac();
  if (!a || !S.sfx) return;
  const o = a.createOscillator(),
    o2 = a.createOscillator(),
    lp = a.createBiquadFilter(),
    g = a.createGain(),
    t = a.currentTime;
  o.type = 'sawtooth';
  o2.type = 'sine';
  o.frequency.setValueAtTime(f1, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + d);
  o2.frequency.setValueAtTime(f1 * 2, t);
  o2.frequency.exponentialRampToValueAtTime(f2 * 2, t + d);
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(400, t);
  lp.frequency.linearRampToValueAtTime(1400, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09, t + 0.08);
  g.gain.setValueAtTime(0.09, t + d - 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.25);
  o.connect(lp);
  o2.connect(lp);
  lp.connect(g);
  g.connect(a.destination);
  o.start(t);
  o2.start(t);
  o.stop(t + d + 0.3);
  o2.stop(t + d + 0.3);
}
const sbThunk = () => {
  sbOsc('sine', 140, 0, 0.18, 0.25, 60);
  sbNoise(0.05, 0.2, 0, 600, 1);
};
function sbWhoosh(d) {
  if (MUTED) return;
  const a = ac();
  if (!a || !S.sfx) return;
  const b = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate),
    x = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(),
    f = a.createBiquadFilter(),
    g = a.createGain(),
    t = a.currentTime;
  s.buffer = b;
  f.type = 'lowpass';
  f.frequency.setValueAtTime(300, t);
  f.frequency.linearRampToValueAtTime(1400, t + d * 0.3);
  f.frequency.linearRampToValueAtTime(250, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.3, t + 0.2);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f);
  f.connect(g);
  g.connect(a.destination);
  s.start(t);
}
function sbChase() {
  sbQA('.sb-stat').forEach((s, i) =>
    setTimeout(() => {
      s.style.fill = ['#ff6b8b', '#ffd23f', '#43e06a', '#4cc9f0', '#b17cf0'][i % 5];
      setTimeout(() => (s.style.fill = ''), 300);
    }, i * 60)
  );
}

// ---------- the panel: ten slots, each a bolted hatch over a control ----------
const SBSLOT = [...Array(10)].map((_, i) => ({ x: 470 + (i % 5) * 114, y: i < 5 ? 158 : 352 }));
const SBHATCH = `<g class="sb-hatch"><rect x="-48" y="-86" width="96" height="172" rx="12" fill="#6b7592"/><rect x="-48" y="-86" width="96" height="172" rx="12" fill="none" stroke="#8a93ad" stroke-width="4"/>
  <path d="M-48 52h96v22h-96z" fill="#ffd23f"/><path d="M-40 52l-8 14M-24 52l-12 22M-8 52l-12 22M8 52l-12 22M24 52l-12 22M40 52l-12 22" stroke="#1d2230" stroke-width="5"/>
  <g transform="translate(-34 -72)"><g class="sb-boltIn"><circle r="9.5" fill="#dfe5ef" stroke="#8a93ad" stroke-width="2"/><path d="M-5 0h10M0 -5v10" stroke="#4b5470" stroke-width="2.8" stroke-linecap="round"/></g></g><g transform="translate(34 36)"><g class="sb-boltIn"><circle r="9.5" fill="#dfe5ef" stroke="#8a93ad" stroke-width="2"/><path d="M-5 0h10M0 -5v10" stroke="#4b5470" stroke-width="2.8" stroke-linecap="round"/></g></g>
  <rect x="-14" y="-22" width="28" height="22" rx="5" fill="#4b5470"/><path d="M-8 -22v-8a8 8 0 0 1 16 0v8" stroke="#4b5470" stroke-width="5" fill="none"/></g>`;
// ---------- things that fly out of the board: drawn over everything, never in the way of a finger ----------
const SBC = ['#ff6b8b', '#ffd23f', '#43e06a', '#4cc9f0', '#b17cf0'],
  SBPENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568],
  SBSTAR = 'M0 -20L6 -7L20 -6L9 3L13 18L0 10L-13 18L-9 3L-20 -6L-6 -7Z';
const sbStar = c => `<path d="${SBSTAR}" fill="${c}"/>`;
const SBALIEN = `<path d="M-6 -20L-11 -32M6 -20L11 -32" stroke="#2fae5b" stroke-width="3"/><circle cx="-11" cy="-33" r="4" fill="#ffd23f"/><circle cx="11" cy="-33" r="4" fill="#ffd23f"/>
  <ellipse rx="22" ry="21" fill="#43e06a"/><circle cx="-8" cy="-4" r="7" fill="#fff"/><circle cx="8" cy="-4" r="7" fill="#fff"/><circle cx="-7" cy="-3" r="3.4" fill="#1d2230"/><circle cx="9" cy="-3" r="3.4" fill="#1d2230"/><path d="M-9 8Q0 17 9 8Z" fill="#1d2230"/>`;
const SBROCKET = `<path d="M-8 18Q0 46 8 18Z" fill="#ffb347"/><path d="M-4 18Q0 34 4 18Z" fill="#fff6c2"/><path d="M-10 6L-20 20H-8ZM10 6L20 20H8Z" fill="#e63946"/>
  <path d="M0 -30Q14 -14 11 18H-11Q-14 -14 0 -30Z" fill="#f6f8fc"/><path d="M0 -30Q8 -21 10.5 -12H-10.5Q-8 -21 0 -30Z" fill="#e63946"/><circle cy="-1" r="6" fill="#4cc9f0" stroke="#9aa3b5" stroke-width="2.5"/>`;
const SBNOTE = c =>
  `<ellipse cx="-5" cy="12" rx="9" ry="7" fill="${c}"/><path d="M3 12V-18Q8 -8 16 -6" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
// the keypad's six pictures: small on the keys, big when they pop out
const SBPICS = [
  sbStar('#ffb400'),
  `<circle r="13" fill="#ff9f3a"/><path d="M-12 -4Q0 1 12 -5" stroke="#ffcf87" stroke-width="4" fill="none"/><ellipse rx="22" ry="6" fill="none" stroke="#8a5cf0" stroke-width="4" transform="rotate(-18)"/>`,
  `<path d="M6 -18A18 18 0 1 0 16 10A15 15 0 0 1 6 -18Z" fill="#7f8fd0"/>`,
  SBROCKET,
  `<path d="M-22 -16L4 0L-2 10ZM-20 0L2 6L-2 12Z" fill="#8ec5ff"/><circle cx="8" cy="8" r="11" fill="#2f86e8"/><circle cx="5" cy="5" r="3" fill="#fff" opacity=".7"/>`,
  SBALIEN,
];
const SBTWINKLE = [523, 523, 784, 784, 880, 880, 784, 698, 698, 659, 659, 587, 587, 523];
// a point on the panel, in screen (SVG) units
const sbPt = (x, y) => {
  const c = SBV.cam;
  return [(x - c.wx) * c.k + c.sx, (y - c.wy) * c.k + c.sy];
};
const sbAtSlot = (el, dy) => {
  const p = SBSLOT[+el.dataset.i];
  return sbPt(p.x, p.y + (dy || 0));
};
// keys: [dx, dy, scale, turn, opacity, offset] from (x, y); scales follow the camera so pops match the board
function sbPop(art, x, y, ms, keys, easing) {
  const fx = sbQ('#sbFx');
  if (fx.childElementCount > 70) return;
  const g = document.createElementNS(SBNS, 'g'),
    k = SBV.cam.k;
  g.innerHTML = art;
  fx.appendChild(g);
  g.animate(
    keys.map(([dx, dy, s, r, o, offset]) => ({
      transform: `translate(${x + dx * k}px,${y + dy * k}px) scale(${s * k}) rotate(${r || 0}deg)`,
      opacity: o === undefined ? 1 : o,
      ...(offset === undefined ? {} : { offset }),
    })),
    { duration: ms, easing: easing || 'ease-out', fill: 'both' }
  ).onfinish = () => g.remove();
}
function sbBurst(x, y, n, far) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5,
      d = far * (0.6 + Math.random() * 0.5),
      dx = Math.cos(a) * d,
      dy = Math.sin(a) * d,
      s = 0.6 + Math.random() * 0.7;
    sbPop(sbStar(SBC[i % 5]), x, y, 750 + Math.random() * 350, [
      [0, 0, 0.3],
      [dx, dy, s, 160, 1, 0.55],
      [dx * 1.15, dy * 1.15 + 50, s * 0.5, 300, 0],
    ]);
  }
}
function sbPuffs(x, y, n, up) {
  for (let i = 0; i < n; i++) {
    const dx = (Math.random() - 0.5) * 130;
    sbPop(`<circle r="16" fill="#fff" opacity=".85"/>`, x, y, 800 + Math.random() * 500, [
      [0, 0, 0.4],
      [dx, up * (0.5 + Math.random() * 0.6), 1.8 + Math.random(), 0, 0],
    ]);
  }
}
const sbShake = ms => {
  if (!reduce) SBV.shake = performance.now() + ms;
};
function sbFlash(c) {
  sbQA('.sb-stat').forEach(s => (s.style.fill = c));
  clearTimeout(SB.flashT);
  SB.flashT = setTimeout(() => sbQA('.sb-stat').forEach(s => (s.style.fill = '')), 260);
}
function sbNight(on) {
  sbW.classList.toggle('sb-dark', !!on);
}
const sbSpring = (node, to, ms) => {
  node.style.transition = ms ? `transform ${ms}ms cubic-bezier(.34,1.56,.64,1)` : 'none';
  node.style.transform = to;
};
// turning controls (knob, crank): how far the finger has gone round since the last move, in degrees
function sbTurn(c, p) {
  if (Math.hypot(p.x, p.y) < 9) return 0;
  const a = (Math.atan2(p.y, p.x) * 180) / Math.PI,
    d = c.a0 === null ? 0 : ((a - c.a0 + 540) % 360) - 180;
  c.a0 = a;
  c.moved += Math.abs(d);
  return d;
}

// Each control: its art (centre 0,0) and what a finger does. down/move/up get the finger's place on the control;
// every control works with a plain tap, and the ones that look like they turn or slide can be dragged too.
// They are uncovered in this order. The last one opens as a perfect game ends, so the best come first.
const SBCTL = [
  {
    name: 'red button', // stars burst out; hold it to charge up a bigger burst
    art: `<circle r="46" fill="#1d2230"/><circle class="sb-ring" r="42" fill="none" stroke="#ffd23f" stroke-width="7" stroke-dasharray="0 264" transform="rotate(-90)"/><circle r="35" fill="#8f1a25"/><g class="sb-cap"><circle r="33" cy="-5" fill="#e63946"/><ellipse cx="-10" cy="-18" rx="11" ry="6" fill="#fff" opacity=".5"/></g><text y="74" text-anchor="middle" font-size="17" font-weight="800" fill="#cfd6e4">PUSH</text>`,
    down(el, c) {
      sbSpring(el.querySelector('.sb-cap'), 'translateY(5px) scale(.9)', 60);
      c.lv = 0;
      c.st = (c.st + 1) % 5;
      sbOsc('square', SBPENTA[c.st] / 2, 0, 0.12, 0.06, SBPENTA[c.st]);
      sbThunk();
      sbBurst(...sbAtSlot(el), 7, 120);
      clearInterval(c.iv);
      c.iv = setInterval(() => {
        if (c.lv >= 8) return;
        c.lv++;
        el.querySelector('.sb-ring').setAttribute('stroke-dasharray', `${c.lv * 33} 264`);
        sbOsc('triangle', 260 * Math.pow(1.122, c.lv), 0, 0.14, 0.07);
      }, 170);
    },
    up(el, c) {
      clearInterval(c.iv);
      sbSpring(el.querySelector('.sb-cap'), 'none', 320);
      el.querySelector('.sb-ring').setAttribute('stroke-dasharray', '0 264');
      if (c.lv < 2) return;
      sbBurst(...sbAtSlot(el), 8 + c.lv * 3, 130 + c.lv * 45);
      sbThunk();
      [0, 2, 4, 6].forEach((n, i) => sbOsc('triangle', SBPENTA[n], i * 0.05, 0.4, 0.08));
      if (c.lv > 5) sbShake(300);
    },
  },
  {
    name: 'launch button', // flip the cover, press: a rocket blasts off across the whole screen
    art: `<circle r="42" fill="#1d2230"/><g class="sb-rb"><circle r="34" fill="#ff6b8b"/><g transform="translate(0 1) scale(.85)">${SBROCKET}</g></g>
   <g class="sb-cover" style="transform-box:view-box;transform-origin:0 -46px"><rect x="-46" y="-46" width="92" height="92" rx="14" fill="#ff3b4f" opacity=".45"/><rect x="-46" y="-46" width="92" height="92" rx="14" fill="none" stroke="#ff8a96" stroke-width="4"/><rect x="-14" y="36" width="28" height="12" rx="5" fill="#ff8a96"/></g><text y="74" text-anchor="middle" font-size="16" font-weight="800" fill="#cfd6e4">LAUNCH</text>`,
    down(el, c) {
      const cv = el.querySelector('.sb-cover');
      clearTimeout(c.t);
      c.t = setTimeout(() => {
        c.st = 0;
        sbSpring(cv, 'none', 300);
      }, 4500);
      if (!c.st) {
        c.st = 1;
        sbSpring(cv, 'scaleY(-.25)', 300);
        sbClick();
        sbOsc('square', 600, 0, 0.08, 0.04, 900);
        return;
      }
      el.querySelector('.sb-rb').animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(.82)' }, { transform: 'scale(1)' }],
        { duration: 350 }
      );
      const [x, y] = sbAtSlot(el);
      sbPop(SBROCKET, x, y, 1700, [
        [0, 0, 1],
        [-6, 6, 2.4, -3, 1, 0.16],
        [6, 0, 2.6, 3, 1, 0.3],
        [40, -900, 3.4, 8, 1],
      ], 'ease-in');
      sbPuffs(x, y, 7, 70);
      sbAt(420, () => sbPuffs(x, y, 7, 90));
      sbShake(900);
      sbHum(60, 260, 1.2);
      sbNoise(1.3, 0.16, 0, 500, 0.6);
      [523, 659, 784, 1047, 1319].forEach((f, i) => sbOsc('triangle', f, 0.45 + i * 0.08, 0.5, 0.07));
      sbChase();
    },
  },
  {
    name: 'crank', // a music box: turning it plays the tune, and at the end somebody jumps out
    art: `<circle r="46" fill="#1d2230"/><g class="sb-wh" style="transform-box:view-box;transform-origin:0 0"><circle r="42" fill="#9aa3b5"/><circle r="33" fill="#5a6380"/><path d="M0-33V33M-33 0H33M-23-23L23 23M23-23L-23 23" stroke="#9aa3b5" stroke-width="6"/><circle r="10" fill="#cfd6e4"/><circle cy="-31" r="14" fill="#ff7eb6"/><ellipse cx="-4" cy="-36" rx="4" ry="2.5" fill="#fff" opacity=".7"/></g><g transform="translate(0 70)">${SBNOTE('#8a93ad').replace('<ellipse', '<g transform="scale(.6)"><ellipse')}</g></g>`,
    down(el, c, p) {
      c.a0 = null;
      c.moved = 0;
      c.ang = c.ang || 0;
      sbTurn(c, p);
      sbClick();
    },
    move(el, c, p) {
      const d = sbTurn(c, p);
      c.ang += d;
      c.go = (c.go || 0) + Math.abs(d);
      sbSpring(el.querySelector('.sb-wh'), `rotate(${c.ang}deg)`, 0);
      while (c.go >= 55) {
        c.go -= 55;
        c.note(el, c);
      }
    },
    up(el, c) {
      if (c.moved > 12) return;
      c.ang += 360;
      const w = el.querySelector('.sb-wh');
      w.style.transition = 'transform .8s cubic-bezier(.3,.6,.4,1)';
      w.style.transform = `rotate(${c.ang}deg)`;
      [0, 200, 400, 600].forEach(ms => sbAt(ms, () => c.note(el, c)));
    },
    note(el, c) {
      const f = SBTWINKLE[c.st],
        [x, y] = sbAtSlot(el, -40);
      sbNoise(0.03, 0.12, 0, 2200, 4);
      sbOsc('triangle', f, 0, 0.45, 0.13);
      sbOsc('sine', f * 2, 0, 0.3, 0.04);
      sbPop(SBNOTE(SBC[c.st % 5]), x, y, 900, [
        [0, 0, 0.5],
        [(c.st % 2 ? 1 : -1) * 40, -90, 1.3, 10, 1, 0.6],
        [(c.st % 2 ? 1 : -1) * 50, -150, 1.2, -10, 0],
      ]);
      if (++c.st < SBTWINKLE.length) return;
      c.st = 0;
      const [ax, ay] = sbAtSlot(el);
      sbAt(260, () => {
        sbOsc('sine', 300, 0, 0.3, 0.12, 1200);
        [784, 988, 1175, 1568].forEach((n, i) => sbOsc('triangle', n, 0.25 + i * 0.08, 0.4, 0.08));
        sbBurst(ax, ay, 12, 170);
        sbPop(SBALIEN, ax, ay, 2300, [
          [0, 0, 0.3],
          [0, 60, 5.4, 0, 1, 0.14],
          [0, 90, 4.6, -10, 1, 0.24],
          [0, 80, 4.8, 10, 1, 0.4],
          [0, 80, 4.8, -10, 1, 0.56],
          [0, 80, 4.8, 8, 1, 0.72],
          [0, 0, 0.2, 0, 0.6],
        ]);
      });
    },
  },
  {
    name: 'knob', // turn it round: lights, a rising scale, and the whole panel changes colour
    art: `${[...Array(8)].map((_, i) => `<circle class="sb-kl" cx="${Math.sin((i * Math.PI) / 4) * 43}" cy="${-Math.cos((i * Math.PI) / 4) * 43}" r="6.5" fill="#3a4258"/>`).join('')}<g class="sb-kn" style="transform-box:view-box;transform-origin:0 0"><circle r="33" fill="#c9a227"/><circle r="29" fill="#ffd23f"/><rect x="-4" y="-29" width="8" height="20" rx="4" fill="#1d2230"/></g>`,
    hue: ['#6b7592', '#3a86d8', '#22a7a0', '#3aa856', '#d39a1c', '#e0702f', '#d9486b', '#8a5cd0'],
    down(el, c, p) {
      c.a0 = null;
      c.moved = 0;
      c.ang = c.ang || 0;
      sbTurn(c, p);
      sbClick();
    },
    move(el, c, p) {
      c.ang += sbTurn(c, p);
      sbSpring(el.querySelector('.sb-kn'), `rotate(${c.ang}deg)`, 0);
      c.set(el, c);
    },
    up(el, c) {
      c.ang = (Math.round(c.ang / 45) + (c.moved > 8 ? 0 : 1)) * 45;
      sbSpring(el.querySelector('.sb-kn'), `rotate(${c.ang}deg)`, 200);
      c.set(el, c);
    },
    set(el, c) {
      const n = ((Math.round(c.ang / 45) % 8) + 8) % 8;
      if (n === c.st) return;
      c.st = n;
      el.querySelectorAll('.sb-kl').forEach((l, i) => l.setAttribute('fill', i <= n ? c.hue[i || 7] : '#3a4258'));
      sbQ('#sbFrame').style.fill = c.hue[n];
      sbFlash(c.hue[n]);
      sbNoise(0.02, 0.2, 0, 4000, 3);
      sbOsc('triangle', SBPENTA[n], 0, 0.22, 0.09);
    },
  },
  {
    name: 'keypad', // six pictures: press one and a big one floats out
    art: SBPICS.map(
      (p, i) =>
        `<g class="sb-key" transform="translate(${(i % 2) * 46 - 23} ${Math.floor(i / 2) * 54 - 54})"><rect x="-21" y="-20" width="42" height="46" rx="9" fill="#9aa3b5"/><g class="sb-kt"><rect x="-21" y="-24" width="42" height="44" rx="9" fill="#eef2f7"/><g transform="translate(0 -2) scale(.72)">${p}</g></g></g>`
    ).join(''),
    down(el, c, p, e) {
      const i = Math.max(0, Math.min(2, Math.round(p.y / 54) + 1)) * 2 + (p.x > 0 ? 1 : 0),
        kt = el.querySelectorAll('.sb-kt')[i],
        [x, y] = sbPt(SBSLOT[+el.dataset.i].x + (i % 2) * 46 - 23, SBSLOT[+el.dataset.i].y + Math.floor(i / 2) * 54 - 54),
        dx = -120 - Math.random() * 300, // into the middle: the keypad is at the edge
        dy = 60 - p.y;
      kt.animate([{ transform: 'translateY(5px)' }, { transform: 'none' }], { duration: 260 });
      sbClick();
      sbOsc('sine', SBPENTA[i], 0, 0.25, 0.08);
      sbOsc('sine', SBPENTA[i] * 1.5, 0.06, 0.25, 0.06);
      sbPop(SBPICS[i], x, y, 1500, [
        [0, 0, 0.6],
        [dx * 0.5, dy * 0.6, 3.6, -12, 1, 0.25],
        [dx * 0.9, dy, 3.3, 10, 1, 0.65],
        [dx, dy - 90, 2.4, -8, 0],
      ]);
    },
  },
  {
    name: 'switch', // lights out: the board glows in the dark
    art: `<rect x="-34" y="-54" width="68" height="106" rx="16" fill="#1d2230"/><rect x="-12" y="-16" width="24" height="32" rx="9" fill="#0d1018"/><g class="sb-stick" style="transform-box:view-box;transform-origin:0 0;transform:rotate(-28deg)"><rect x="-6" y="-44" width="12" height="46" rx="6" fill="#cfd6e4"/><circle cy="-44" r="14" fill="#ffd23f"/><ellipse cx="-4" cy="-49" rx="4" ry="2.5" fill="#fff" opacity=".7"/></g><circle class="sb-led" cy="70" r="11" fill="#3a4258"/>`,
    down(el, c) {
      c.set(el, c, c.st ^ 1);
      sbClick();
      sbThunk();
      sbOsc('sine', c.st ? 880 : 440, 0.03, 0.35, 0.07, c.st ? 330 : 880);
    },
    set(el, c, on) {
      c.st = on;
      sbSpring(el.querySelector('.sb-stick'), `rotate(${on ? 28 : -28}deg)`, 140);
      el.querySelector('.sb-led').setAttribute('fill', on ? '#43e06a' : '#3a4258');
      sbNight(on);
    },
  },
  {
    name: 'lever', // pull it down for warp speed; it springs back by itself
    art: `<rect x="-14" y="-72" width="28" height="134" rx="14" fill="#1d2230"/><g class="sb-hd"><rect x="-5" y="-54" width="10" height="34" fill="#9aa3b5"/><circle cy="-54" r="22" fill="#e63946"/><ellipse cx="-7" cy="-62" rx="7" ry="4" fill="#fff" opacity=".5"/></g><circle class="sb-led" cy="76" r="9" fill="#3a4258"/>`,
    down(el, c, p) {
      c.y0 = p.y;
      c.moved = 0;
      c.fired = 0;
      sbClick();
    },
    move(el, c, p) {
      c.moved = Math.max(c.moved, Math.abs(p.y - c.y0));
      if (c.moved < 8) return;
      const y = Math.max(0, Math.min(92, p.y + 54));
      sbSpring(el.querySelector('.sb-hd'), `translateY(${y}px)`, 0);
      if (y > 78 && !c.fired) c.fire(el, c);
      if (y < 40) c.fired = 0;
    },
    up(el, c) {
      const hd = el.querySelector('.sb-hd');
      if (c.moved < 8) {
        c.fire(el, c);
        hd.animate(
          [
            { transform: 'none' },
            { transform: 'translateY(92px)', offset: 0.25 },
            { transform: 'translateY(92px)', offset: 0.5 },
            { transform: 'translateY(-8px)', offset: 0.85 },
            { transform: 'none' },
          ],
          { duration: 800, easing: 'ease-out' }
        );
      } else sbSpring(hd, 'none', 420);
    },
    fire(el, c) {
      c.fired = 1;
      const led = el.querySelector('.sb-led'),
        [x, y] = sbPt(695, 243);
      led.setAttribute('fill', '#ff9f3a');
      clearTimeout(c.t);
      c.t = setTimeout(() => led.setAttribute('fill', '#3a4258'), 1100);
      sbThunk();
      sbHum(70, 420, 0.9);
      sbNoise(0.9, 0.12, 0, 1500, 0.6);
      sbShake(700);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * 360 + Math.random() * 10,
          r = (a * Math.PI) / 180,
          at = d => [Math.cos(r) * d, Math.sin(r) * d];
        sbAt(Math.random() * 450, () =>
          sbPop(`<rect x="-30" y="-3" width="60" height="6" rx="3" fill="${i % 3 ? '#fff' : SBC[i % 5]}"/>`, x, y, 560, [
            [...at(60), 0.2, a, 0],
            [...at(260), 1.2, a, 1, 0.4],
            [...at(900), 3, a, 0.9],
          ], 'ease-in')
        );
      }
    },
  },
  {
    name: 'note buttons',
    art: ['#3a86ff', '#ffd23f', '#43e06a']
      .map(
        (c, i) =>
          `<g transform="translate(0 ${i * 56 - 56})"><circle r="27" fill="#1d2230"/><g class="sb-nb"><circle r="23" fill="${c}"/><g transform="translate(0 2) scale(.72)">${SBNOTE('#1d2230')}</g><ellipse cx="-8" cy="-13" rx="7" ry="4" fill="#fff" opacity=".5"/></g></g>`
      )
      .join(''),
    down(el, c, p) {
      const i = Math.max(0, Math.min(2, Math.round(p.y / 56) + 1)),
        col = ['#3a86ff', '#ffd23f', '#43e06a'][i],
        f = [784, 659, 523][i],
        [x, y] = sbAtSlot(el, i * 56 - 56),
        dx = (Math.random() - 0.5) * 200;
      el.querySelectorAll('.sb-nb')[i].animate([{ transform: 'scale(.8)' }, { transform: 'none' }], { duration: 300 });
      sbOsc('triangle', f, 0, 0.5, 0.14);
      sbOsc('sine', f * 2, 0, 0.35, 0.04);
      sbFlash(col);
      sbPop(SBNOTE(col), x, y, 1300, [
        [0, 0, 0.6],
        [dx * 0.5, -90, 2.4, 14, 1, 0.4],
        [dx, -260, 2, -14, 0],
      ]);
    },
  },
  {
    name: 'slider', // like the strongman game: push it to the top and ring the bell
    art: `<rect x="-20" y="-72" width="12" height="136" rx="6" fill="#0d1018"/>${[...Array(5)].map((_, i) => `<rect class="sb-bar" x="14" y="${46 - i * 25}" width="${16 + i * 4}" height="16" rx="4" fill="#3a4258"/>`).join('')}<g transform="translate(-14 -72) scale(.6)">${sbStar('#5a6380').replace('<path', '<path class="sb-bell"')}</g><g class="sb-kb"><rect x="-42" y="40" width="56" height="28" rx="9" fill="#eef2f7"/><rect x="-42" y="52" width="56" height="4" fill="#9aa3b5"/></g>`,
    down(el, c, p) {
      c.y0 = p.y;
      c.moved = 0;
      sbClick();
    },
    move(el, c, p) {
      c.moved = Math.max(c.moved, Math.abs(p.y - c.y0));
      if (c.moved < 8) return;
      const y = Math.max(-100, Math.min(0, p.y - 54));
      sbSpring(el.querySelector('.sb-kb'), `translateY(${y}px)`, 0);
      c.set(el, c, Math.round(-y / 25));
    },
    up(el, c) {
      if (c.moved < 8) c.set(el, c, (c.st + 1) % 5);
      sbSpring(el.querySelector('.sb-kb'), `translateY(${-c.st * 25}px)`, 260);
    },
    set(el, c, n) {
      if (n === c.st) return;
      const rose = n > c.st;
      c.st = n;
      el.querySelectorAll('.sb-bar').forEach((b, i) =>
        b.setAttribute('fill', n && i <= n ? ['#43e06a', '#9be15d', '#ffd23f', '#ff9f3a', '#ff6b5b'][i] : '#3a4258')
      );
      sbOsc('sine', SBPENTA[n], 0, 0.22, 0.1);
      const bell = el.querySelector('.sb-bell');
      bell.setAttribute('fill', n === 4 ? '#ffd23f' : '#5a6380');
      if (n !== 4 || !rose) return;
      const [x, y] = sbAtSlot(el, -72);
      [2093, 3136, 4186].forEach(f => sbOsc('sine', f, 0, 0.9, 0.05));
      sbPop(sbStar('#ffd23f'), x, y, 1300, [
        [0, 0, 0.6],
        [-60, -120, 4, 180, 1, 0.4],
        [-120, 200, 3, 420, 0],
      ]);
      sbBurst(x, y, 10, 130);
      sbChase();
    },
  },
  {
    name: 'gauge', // pump it up: five presses (or hold) and it lets off steam
    art: `<path d="M-46 10A46 46 0 0 1 46 10Z" fill="#eef2f7"/><path d="M-39 10A39 39 0 0 1 -13 -27" stroke="#43e06a" stroke-width="9" fill="none"/><path d="M-13 -27A39 39 0 0 1 20 -24" stroke="#ffd23f" stroke-width="9" fill="none"/><path d="M20 -24A39 39 0 0 1 39 10" stroke="#ff6b5b" stroke-width="9" fill="none"/>
   <g class="sb-nd" style="transform-box:view-box;transform-origin:0 10px;transform:rotate(-70deg)"><path d="M-4 10L0 -33L4 10Z" fill="#e63946"/></g><circle cy="10" r="7" fill="#1d2230"/><g class="sb-pump"><rect x="-38" y="34" width="76" height="36" rx="12" fill="#ff9f3a"/><text y="58" text-anchor="middle" font-size="17" font-weight="800" fill="#1d2230">PUMP</text></g>`,
    down(el, c) {
      c.pump(el, c);
      clearInterval(c.iv);
      c.iv = setInterval(() => c.pump(el, c), 320);
    },
    up(el, c) {
      clearInterval(c.iv);
    },
    pump(el, c) {
      const nd = el.querySelector('.sb-nd');
      el.querySelector('.sb-pump').animate([{ transform: 'translateY(6px)' }, { transform: 'none' }], {
        duration: 240,
      });
      c.st++;
      sbNoise(0.12, 0.18, 0, 500 + c.st * 250, 2);
      sbOsc('sine', 200 * Math.pow(1.25, c.st), 0, 0.2, 0.1, 260 * Math.pow(1.25, c.st));
      sbSpring(nd, `rotate(${-70 + Math.min(5, c.st) * 28}deg)`, 220);
      if (c.st < 5) return;
      c.st = 0;
      const [x, y] = sbAtSlot(el, -20);
      sbAt(200, () => {
        sbNoise(1, 0.25, 0, 3200, 0.8);
        sbOsc('sine', 1400, 0, 0.9, 0.07, 2100);
        sbPuffs(x, y, 14, -200);
        sbShake(350);
        sbSpring(nd, 'rotate(-70deg)', 700);
      });
    },
  },
];

// ---------- the scene: stars, foil crinkles, solar wings, the slots ----------
function sbBuild() {
  if (!SB.built) {
    SB.built = true;
    sbQ('#sbStars').innerHTML = [...Array(110)]
      .map(
        (_, i) =>
          `<circle cx="${(i * 163) % 1000}" cy="${((i * 97) % 690) - 70}" r="${(i % 5) / 3 + 0.6}" fill="#fff" opacity="${0.4 + (i % 4) * 0.15}"/>`
      )
      .join('');
    let f = '',
      seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      C = ['#c9a227', '#d8b33a', '#b8921f', '#e3c04c', '#cfa92c', '#a8851a'];
    const X = 12,
      Y = 13,
      cw = 1350 / X,
      ch = 1500 / Y,
      P = [];
    for (let j = 0; j <= Y; j++) {
      P[j] = [];
      for (let i = 0; i <= X; i++) {
        const ed = i == 0 || j == 0 || i == X || j == Y;
        P[j][i] = [
          150 + i * cw + (ed ? 0 : (rnd() - 0.5) * cw * 0.5),
          -300 + j * ch + (ed ? 0 : (rnd() - 0.5) * ch * 0.5),
        ];
      }
    }
    for (let j = 0; j < Y; j++)
      for (let i = 0; i < X; i++) {
        const a = P[j][i],
          b = P[j][i + 1],
          c = P[j + 1][i + 1],
          d = P[j + 1][i];
        f += `<path d="M${a}L${b}L${c}Z" fill="${C[Math.floor(rnd() * 6)]}"/><path d="M${a}L${c}L${d}Z" fill="${C[Math.floor(rnd() * 6)]}"/>`;
      }
    sbQ('#sbFoil').innerHTML = f;
    const wing = (x0, x1) => {
      let g = `<rect x="${x0}" y="150" width="${x1 - x0}" height="600" rx="24" fill="#2b4fae"/>`;
      for (let x = x0 + 160; x < x1; x += 160)
        g += `<path d="M${x} 150v600" stroke="#8ec5ff" stroke-width="10"/>`;
      return (
        g +
        `<path d="M${x0} 450H${x1}" stroke="#8ec5ff" stroke-width="10"/><rect x="${x0}" y="150" width="${x1 - x0}" height="600" rx="24" fill="none" stroke="#cfd6e4" stroke-width="22"/>`
      );
    };
    sbQ('#sbWings').innerHTML =
      wing(-1900, -60) +
      '<path d="M-60 450H150M1500 450H1700" stroke="#9aa3b5" stroke-width="40"/>' +
      wing(1700, 3540);
    sbQ('#sbAstroWrap').addEventListener('pointerdown', sbTapAstro);
    sbQ('#sbAstroWrap2').addEventListener('pointerdown', sbTapAstro);
  }
  // fresh controls for every game (switches off, knobs back to zero)
  sbQ('#sbStats').innerHTML = [...Array(10)]
    .map((_, i) => `<circle class="sb-stat" cx="${470 + i * 50.7}" cy="55" r="7" fill="#5a6380"/>`)
    .join('');
  sbQ('#sbSlots').innerHTML = SBSLOT.map(
    (p, i) =>
      `<g class="sb-slot" id="sbSlot${i}" transform="translate(${p.x} ${p.y})"><rect x="-50" y="-88" width="100" height="176" rx="14" fill="#232838"/><g class="sb-ctl sb-locked" data-i="${i}" role="button" aria-label="${SBCTL[i].name}"><rect x="-54" y="-92" width="108" height="184" fill="#fff" opacity="0"/><g class="sb-ctlBody">${SBCTL[i].art}</g></g>${SBHATCH}<rect class="sb-target" x="-52" y="-90" width="104" height="180" rx="15" fill="none" stroke="#ffd23f" stroke-width="5" stroke-dasharray="14 10"/></g>`
  ).join('');
  SBCTL.forEach(c => {
    clearTimeout(c.t);
    clearInterval(c.iv);
    Object.assign(c, { st: 0, ang: 0, go: 0, pid: null, used: 0 });
  });
  sbQ('#sbFrame').style.fill = '';
  sbNight(0);
  sbQA('.sb-ctl').forEach(sbWire);
}
// The board is live from the moment a correct answer lands until the next trial starts, and still during trials.
const sbLive = () => !SB.ending && (SB.rewarding || GAME.playTime());
function sbWire(el) {
  const c = SBCTL[+el.dataset.i];
  const at = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(el.getScreenCTM().inverse());
  el.addEventListener('pointerdown', e => {
    ac();
    if (!sbLive()) return;
    if (c.pid !== null && c.up) return; // one finger at a time on a control that holds or drags
    if (c.up) {
      c.pid = e.pointerId;
      try {
        el.setPointerCapture(e.pointerId);
      } catch (_) {}
    }
    c.down(el, c, at(e), e);
    logTap(c.name);
    sbUsed(c);
  });
  if (c.move)
    el.addEventListener('pointermove', e => {
      if (e.pointerId === c.pid) c.move(el, c, at(e));
    });
  const up = e => {
    if (e.pointerId !== c.pid) return;
    c.pid = null;
    c.up(el, c);
  };
  if (c.up) ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, up));
}
// The status light over the board goes gold for each control tried. Try every open one and a saucer drops by.
function sbUsed(c) {
  if (c.used) return;
  c.used = 1;
  const open = SBCTL.slice(0, SB.done);
  sbStats();
  if (open.length < 3 || !open.every(o => o.used)) return;
  sbAt(700, () => {
    SBCTL.forEach(o => (o.used = 0));
    sbStats();
    sbChase();
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => sbOsc('triangle', f, i * 0.09, 0.5, 0.08));
    [0, 0.18, 0.36, 0.54].forEach(t => sbOsc('sine', 1200, 0.5 + t, 0.15, 0.04, 1700));
    const [x, y] = sbPt(695, 243);
    sbPop(sbQ('#sbUfo').innerHTML, x, y, 3000, [
      [-800, -60, 2.6, -8],
      [-180, 20, 2.8, 8, 1, 0.3],
      [0, -20, 3, -8, 1, 0.5],
      [180, 20, 2.8, 8, 1, 0.68],
      [800, -120, 2.6, -8],
    ], 'ease-in-out');
    [0, 1, 2].forEach(i => sbAt(500 + i * 550, () => sbBurst(x - 180 + i * 180, y, 12, 170)));
  });
}
const sbStats = () =>
  sbQA('.sb-stat').forEach((s, i) => s.classList.toggle('sb-used', i < SB.done && !!SBCTL[i].used));

// ---------- play view: between trials the board comes closer, as big as the screen allows beside the Go button ----------
function sbPlayView() {
  const m = sbQ('#sbScene').getScreenCTM().inverse(),
    B = sbW.getBoundingClientRect(),
    go = $('#goNext').getBoundingClientRect(),
    pad = Math.min(B.width, B.height) * 0.02,
    fit = (l, t, r, b) => ({ l, t, r, b, k: Math.min((r - l) / 606, (b - t) / 462) });
  let A = fit(B.left + pad, B.top + pad, B.right - pad, B.bottom - pad);
  if (go.width) {
    const above = fit(A.l, A.t, A.r, go.top - pad),
      beside = fit(go.right + pad, A.t, A.r, A.b);
    A = above.k >= beside.k ? above : beside;
  }
  const w = 606 * A.k,
    h = 462 * A.k,
    tall = B.height > B.width,
    cx = A.r - w / 2,
    cy = tall ? Math.min((A.t + A.b) / 2, A.t + h / 2 + B.height * 0.1) : (A.t + A.b) / 2;
  const u = (x, y) => new DOMPoint(x, y).matrixTransform(m),
    p = u(cx, cy),
    L = u(B.left, B.top),
    k = A.k * m.a,
    left = p.x - 303 * k,
    cam = { k, wx: 695, wy: 243, sx: p.x, sy: p.y };
  // she moves over to make room: to the left of the board, or under it on a phone held upright
  const pose = tall
    ? { x: L.x + 230, y: p.y + 231 * k + 440, s: 1, r: 0 }
    : { x: Math.min(SBHOME.x, left - 178), y: SBHOME.y, s: 1, r: 0 };
  return { cam, pose };
}
function sbSetPlay(on) {
  SB.play = on;
  if (on) {
    const v = sbPlayView();
    sbCamTo(v.cam, 420);
    sbGo(v.pose, 420);
    // the newest control waves hello
    const el = sbQA('.sb-ctl')[SB.done - 1];
    if (el)
      el.animate(
        [1, 1.14, 0.95, 1.1, 1].map(s => ({ transform: `scale(${s})` })),
        { duration: 700, delay: 420 }
      );
    return;
  }
  sbCamTo({ ...SBCLOSE }, 300);
  sbGo({ ...SBHOME }, 300);
  sbLetGo();
  if (!SB.busy) SB.timers.forEach(clearTimeout); // pops still on their way
}
// a trial is starting: fingers off, lights on, nothing left moving
function sbLetGo() {
  SBCTL.forEach((c, i) => {
    clearInterval(c.iv);
    if (c.pid !== null && c.pid !== undefined) {
      c.pid = null;
      const el = sbQA('.sb-ctl')[i];
      if (el) c.up(el, c);
    }
    if (c.name === 'switch' && c.st) c.set(sbQA('.sb-ctl')[i], c, 0);
  });
  SBV.shake = 0;
  sbQ('#sbFx').innerHTML = '';
}
function sbTapAstro() {
  ac();
  if (SB.busy || SB.ending) return;
  logTap('astronaut');
  ['#sbAstro', '#sbAstroF'].forEach(id =>
    sbQ(id).animate(
      [
        { transform: 'none' },
        { transform: 'translate(0,-22px) rotate(-2deg)' },
        { transform: 'translate(0,6px)' },
        { transform: 'none' },
      ],
      { duration: 650, easing: 'ease-out' }
    )
  );
  sbQA('.sb-bkLed').forEach((l, i) =>
    l.animate([{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }], {
      duration: 200,
      iterations: 3,
      delay: i * 70,
    })
  );
  [784, 988, 1175].forEach((f, i) => sbOsc('sine', f, i * 0.07, 0.18, 0.06));
  sbNoise(0.25, 0.05, 0, 900, 1);
}

// ---------- camera, astronaut and her reaching arm (one animation loop, only while this channel shows) ----------
const SBCLOSE = { k: 1, wx: 500, wy: 275, sx: 500, sy: 275 },
  SBWIDE = { k: 0.165, wx: 820, wy: 220, sx: 590, sy: 240 };
const SBHOME = { x: 200, y: 520, s: 1, r: 0 },
  SBSH = { x: 122, y: -6 },
  SBANCH = { x: -70, y: 230 },
  SBHOOK = { x: 404, y: 486 };
const SBV = {
  cam: { ...SBCLOSE },
  ctw: null,
  pose: { ...SBHOME },
  tw: null,
  reach: { m: 0, tx: 0, ty: 0, cx: 0, cy: 0 },
  rtw: null,
  wobT: -1e9,
  shake: 0,
};
const sbEase = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  sbEase3 = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function sbGo(to, ms) {
  return new Promise(res => {
    SBV.tw = { from: { ...SBV.pose }, to, t0: performance.now(), ms, res };
  });
}
function sbCamTo(to, ms) {
  return new Promise(res => {
    SBV.ctw = { from: { ...SBV.cam }, to, t0: performance.now(), ms, res };
  });
}
function sbAimAt(x, y, ms) {
  const R = SBV.reach,
    to = { tx: x + 62, ty: y + 138, cx: x, cy: y };
  if (!ms) {
    Object.assign(R, to);
    return Promise.resolve();
  }
  return new Promise(res => {
    SBV.ttw = { from: { tx: R.tx, ty: R.ty, cx: R.cx, cy: R.cy }, to, t0: performance.now(), ms, res };
  });
}
function sbReachTo(m, ms) {
  return new Promise(res => {
    SBV.rtw = { f: SBV.reach.m, t: m, t0: performance.now(), ms, res };
  });
}
function sbSetCam() {
  const c = SBV.cam;
  const j = SBV.shake ? Math.sin(performance.now() / 17) * 6 : 0,
    tr = `translate(${c.sx + j} ${c.sy - j * 0.6}) scale(${c.k}) translate(${-c.wx} ${-c.wy})`;
  sbQ('#sbWorld').setAttribute('transform', tr);
  sbQ('#sbNight').setAttribute('transform', tr);
}
function sbFrame(now) {
  const V = SBV,
    pose = V.pose,
    cam = V.cam;
  if (V.tw) {
    const k = Math.min(1, (now - V.tw.t0) / V.tw.ms),
      e = sbEase(k);
    for (const key of ['x', 'y', 's', 'r']) pose[key] = V.tw.from[key] + (V.tw.to[key] - V.tw.from[key]) * e;
    if (k >= 1) {
      const r = V.tw.res;
      V.tw = null;
      r();
    }
  }
  if (V.ctw) {
    const k = Math.min(1, (now - V.ctw.t0) / V.ctw.ms),
      e = sbEase3(k),
      F = V.ctw.from,
      T = V.ctw.to;
    cam.k = Math.exp(Math.log(F.k) + (Math.log(T.k) - Math.log(F.k)) * e);
    for (const key of ['wx', 'wy', 'sx', 'sy']) cam[key] = F[key] + (T[key] - F[key]) * e;
    sbSetCam();
    if (k >= 1) {
      const r = V.ctw.res;
      V.ctw = null;
      r();
    }
  }
  if (V.shake) {
    if (now > V.shake) V.shake = 0;
    sbSetCam();
  }
  const play = GAME.playTime() && !SB.ending && SB.done > 0;
  if (play !== SB.play && !(play && SB.busy)) sbSetPlay(play);
  if (V.ttw) {
    const k = Math.min(1, (now - V.ttw.t0) / V.ttw.ms),
      e = sbEase(k);
    for (const key of ['tx', 'ty', 'cx', 'cy'])
      V.reach[key] = V.ttw.from[key] + (V.ttw.to[key] - V.ttw.from[key]) * e;
    if (k >= 1) {
      const r = V.ttw.res;
      V.ttw = null;
      r();
    }
  }
  if (V.rtw) {
    const k = Math.min(1, (now - V.rtw.t0) / V.rtw.ms);
    V.reach.m = V.rtw.f + (V.rtw.t - V.rtw.f) * sbEase(k);
    if (k >= 1) {
      const r = V.rtw.res;
      V.rtw = null;
      r();
    }
  }
  const bob = reduce ? 0 : Math.sin(now / 650) * 7 * pose.s,
    rot = pose.r + (reduce ? 0 : Math.sin(now / 900));
  const TR = `translate(${pose.x} ${pose.y + bob}) rotate(${rot}) scale(${pose.s})`;
  sbQ('#sbAstroWrap').setAttribute('transform', TR);
  sbQ('#sbAstroWrap2').setAttribute('transform', TR);
  const c = Math.cos((rot * Math.PI) / 180),
    sn = Math.sin((rot * Math.PI) / 180),
    ax = pose.x + (SBANCH.x * c - SBANCH.y * sn) * pose.s,
    ay = pose.y + bob + (SBANCH.x * sn + SBANCH.y * c) * pose.s;
  sbArm(now, c, sn, bob);
  const [hx, hy] = sbPt(SBHOOK.x, SBHOOK.y);
  sbQ('#sbTether').setAttribute(
    'd',
    `M${ax} ${ay}Q${(ax + hx) / 2 - 40} ${Math.max(ay, hy) + 70} ${hx} ${hy}`
  );
}
(function sbLoop(now) {
  requestAnimationFrame(sbLoop);
  if (theme === 'space' && now) sbFrame(now);
})();
// her right arm: a two-bone reach drawn in screen space, narrowing as it reaches into the scene
function sbArm(now, c, sn, bob) {
  const V = SBV,
    pose = V.pose,
    R = V.reach;
  sbQ('#sbArm').style.opacity = R.m > 0.004 ? '' : 0;
  if (R.m <= 0.004) return;
  const k = pose.s,
    Sx = pose.x + (SBSH.x * c - SBSH.y * sn) * k,
    Sy = pose.y + bob + (SBSH.x * sn + SBSH.y * c) * k;
  const rx = Sx + 60 * k,
    ry = Sy + 600 * k,
    e = sbEase(R.m),
    Hx0 = rx + (R.tx - rx) * e,
    Hy0 = ry + (R.ty - ry) * e;
  const dx = Hx0 - Sx,
    dy = Hy0 - Sy,
    d = Math.hypot(dx, dy) || 1,
    L = d * 0.56,
    dm = Math.min(d, 2 * L * 0.995),
    ux = dx / d,
    uy = dy / d,
    Hx = Sx + ux * dm,
    Hy = Sy + uy * dm;
  const a = dm / 2,
    hh = Math.sqrt(Math.max(0, L * L - a * a)),
    mx = Sx + ux * a,
    my = Sy + uy * a;
  let px = -uy,
    py = ux;
  if (px + py < 0) {
    px = -px;
    py = -py;
  }
  const Ex = mx + px * hh,
    Ey = my + py * hh,
    f = 1 - 0.32 * e,
    wS = 112 * k,
    wE = 94 * k * (1 - 0.16 * e),
    wW = 76 * k * f,
    o = 12 * k;
  const q = (Ax, Ay, Bx, By, wa, wb) => {
    const l = Math.hypot(Bx - Ax, By - Ay) || 1,
      nx = -(By - Ay) / l,
      ny = (Bx - Ax) / l;
    return `M${Ax + (nx * wa) / 2} ${Ay + (ny * wa) / 2}L${Bx + (nx * wb) / 2} ${By + (ny * wb) / 2}L${Bx - (nx * wb) / 2} ${By - (ny * wb) / 2}L${Ax - (nx * wa) / 2} ${Ay - (ny * wa) / 2}Z`;
  };
  const ci = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const bt = (t1, t2, Ax, Ay, Bx, By, wa, wb) =>
    q(
      Ax + (Bx - Ax) * t1,
      Ay + (By - Ay) * t1,
      Ax + (Bx - Ax) * t2,
      Ay + (By - Ay) * t2,
      wa + (wb - wa) * t1 + 3,
      wa + (wb - wa) * t2 + 3
    );
  sbQ('#sbArmO').setAttribute(
    'd',
    q(Sx, Sy, Ex, Ey, wS + o, wE + o) +
      q(Ex, Ey, Hx, Hy, wE + o, wW + o) +
      ci(Sx, Sy, (wS + o) / 2) +
      ci(Ex, Ey, (wE + o) / 2)
  );
  sbQ('#sbArmF').setAttribute(
    'd',
    q(Sx, Sy, Ex, Ey, wS, wE) + q(Ex, Ey, Hx, Hy, wE, wW) + ci(Sx, Sy, wS / 2) + ci(Ex, Ey, wE / 2)
  );
  sbQ('#sbArmB').setAttribute(
    'd',
    bt(0.22, 0.3, Sx, Sy, Ex, Ey, wS, wE) +
      bt(0.9, 1, Sx, Sy, Ex, Ey, wS, wE) +
      bt(0, 0.08, Ex, Ey, Hx, Hy, wE, wW)
  );
  sbQ('#sbArmC').setAttribute('d', bt(0.72, 0.9, Ex, Ey, Hx, Hy, wE, wW));
  const ang = (Math.atan2(Hy - Ey, Hx - Ex) * 180) / Math.PI,
    aim = (Math.atan2(R.cy - Hy, R.cx - Hx) * 180) / Math.PI,
    wob = now - V.wobT < 960 ? Math.sin(now / 16) * 2.2 : 0;
  sbQ('#sbWrS').setAttribute(
    'transform',
    `translate(${Hx} ${Hy}) rotate(${aim + wob}) scale(${(wW / 76) * 1.5})`
  );
  sbQ('#sbGlove').setAttribute(
    'transform',
    `translate(${Hx} ${Hy}) rotate(${ang + 90}) scale(${(wW / 76) * 1.6})`
  );
}
function sbSparks(x, y) {
  const g = sbQ('#sbSparks');
  for (let k = 0; k < 9; k++) {
    const a = Math.random() * Math.PI * 2,
      d = 30 + Math.random() * 40,
      c = document.createElementNS(SBNS, 'circle');
    c.setAttribute('cx', x);
    c.setAttribute('cy', y);
    c.setAttribute('r', 4 + Math.random() * 3);
    c.setAttribute('fill', ['#ffd23f', '#fff', '#ff9f3a'][k % 3]);
    c.classList.add('sb-spark');
    g.appendChild(c);
    c.animate(
      [
        { transform: 'translate(0,0)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`, opacity: 0 },
      ],
      { duration: 500 + Math.random() * 200, easing: 'ease-out' }
    ).onfinish = () => c.remove();
  }
}

// ---------- one repair: reach in, back out the two screws, the hatch opens, a light turns green ----------
const SBSCREWS = [
  [-34, -72],
  [34, 36],
];
async function sbFix(i, g) {
  const p = SBSLOT[i],
    slot = sbQ('#sbSlot' + i),
    sp = sbSpd(),
    bolts = [...slot.querySelectorAll('.sb-boltIn')];
  slot.classList.add('sb-working');
  sbOsc('sine', 180, 0, 0.9 / sp, 0.03, 360);
  sbNoise(0.6 / sp, 0.05, 0, 500, 1);
  // already reaching (straight on from the last hatch)? glide across; otherwise reach in from her side
  if (SBV.reach.m > 0.5) await g(sbAimAt(p.x + SBSCREWS[0][0], p.y + SBSCREWS[0][1], 300 / sp));
  else {
    sbAimAt(p.x + SBSCREWS[0][0], p.y + SBSCREWS[0][1], 0);
    sbGo({ x: SBHOME.x + 24, y: SBHOME.y - 14, s: 1, r: -3 }, 420 / sp);
    await g(sbReachTo(1, 420 / sp));
  }
  for (let k = 0; k < SBSCREWS.length; k++) {
    const [bx, by] = SBSCREWS[k],
      b = bolts[k];
    if (k) await g(sbAimAt(p.x + bx, p.y + by, 170 / sp));
    // seat the bit, then back the screw out: a reverse whirr that winds down, the screw spinning as it rises
    sbOsc('square', 1400, 0, 0.03, 0.03);
    SBV.wobT = performance.now();
    sbW.classList.add('sb-drilling');
    sbOsc('sawtooth', 320, 0, 0.32 / sp, 0.045, 170, 1100);
    sbOsc('square', 160, 0, 0.32 / sp, 0.015, 90, 500);
    sbNoise(0.3 / sp, 0.035, 0, 2400, 3);
    b.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(-720deg) scale(1.25)' }], {
      duration: 200 / sp,
      easing: 'ease-in',
    });
    await g(sbWait(200));
    sbW.classList.remove('sb-drilling');
    // it lifts free and zips into her glove
    b.animate(
      [
        { transform: 'rotate(-720deg) scale(1.25)', opacity: 1 },
        { transform: 'translate(26px,58px) rotate(-900deg) scale(.5)', opacity: 0 },
      ],
      { duration: 220 / sp, easing: 'ease-in' }
    ).onfinish = () => {
      b.style.opacity = 0;
    };
    sbOsc('triangle', 1568 + k * 120, 0, 0.08, 0.05);
    sbOsc('sine', 2350 + k * 180, 0.04, 0.08, 0.03);
    await g(sbWait(60));
  }
  slot.classList.remove('sb-working');
  slot.classList.add('sb-open');
  slot.querySelector('.sb-ctl').classList.remove('sb-locked');
  sbNoise(0.25, 0.1, 0, 800, 1);
  sbOsc('sine', 300, 0, 0.3, 0.06, 600);
  await g(sbWait(200));
  sbQA('.sb-stat')[i].classList.add('sb-on');
  [784, 988, 1175].forEach((f, k) => sbOsc('triangle', f, k * 0.08, 0.25, 0.06));
  if (SB.to - SB.done > 1 && !SB.ending) return; // more to fix: stay reaching and go straight on
  sbOsc('sine', 360, 0, 0.9 / sp, 0.03, 180);
  sbGo({ ...SBHOME }, 550 / sp);
  await g(sbReachTo(0, 550 / sp));
}
function sbRun(to) {
  SB.to = Math.max(SB.to, to);
  if (SB.busy || SB.ending || SB.done >= SB.to) return;
  SB.busy = 1;
  const tok = SB.tok,
    g = sbGuard(tok);
  (async () => {
    try {
      while (SB.done < SB.to && !SB.ending) {
        await sbFix(SB.done, g);
        SB.done++;
        if (SB.done < SB.to) await g(sbWait(120));
      }
      if (SBV.reach.m > 0) {
        sbGo({ ...SBHOME }, 850);
        await g(sbReachTo(0, 850));
      }
    } catch (e) {
      if (e !== 'sbstop' && !(e && e.name === 'AbortError')) console.error(e);
    } finally {
      if (tok === SB.tok) SB.busy = 0;
    }
  })();
}
const SB_BOLT =
  '<circle cx="50" cy="50" r="30" fill="#ffd23f"/><g fill="#ffd23f">' +
  [0, 45, 90, 135, 180, 225, 270, 315]
    .map(a => `<rect x="43" y="8" width="14" height="20" rx="4" transform="rotate(${a} 50 50)"/>`)
    .join('') +
  '</g><circle cx="50" cy="50" r="13" fill="#c9a227"/><circle cx="50" cy="50" r="7" fill="#fff6c2"/>';
function sbReward(tile) {
  const to = sbTarget(),
    next = sbQ('#sbSlot' + Math.min(9, SB.done)) || sbQ('#sbSlots');
  const gen = SB.gen,
    t0 = performance.now();
  SB.rewarding = 1;
  flyFood(
    tile,
    () => {
      if (to > SB.done) sbRun(to);
      else {
        sbChase();
        sbOsc('sine', 988, 0, 0.12, 0.07);
      }
    },
    { svg: SB_BOLT, target: () => next.getBoundingClientRect(), noMouth: 1 }
  );
  // the reward is over once the new control is uncovered
  return new Promise(res => {
    const tick = () => {
      const ms = performance.now() - t0;
      if (gen === SB.gen && ms < 9000 && (ms < 1300 || SB.done < to || SB.busy)) return setTimeout(tick, 60);
      SB.rewarding = 0;
      res(150);
    };
    tick();
  });
}

// ---------- the scene after n repairs (reset, channel switch) ----------
function sbApply(n) {
  if (!SB.built) sbBuild();
  SB.tok++;
  SB.busy = 0;
  SB.timers.forEach(clearTimeout);
  SB.timers = [];
  clearInterval(SB.chaseT);
  const V = SBV;
  V.tw = V.ctw = V.rtw = V.ttw = null;
  V.pose = { ...SBHOME };
  V.reach.m = 0;
  V.cam = { ...SBCLOSE };
  sbSetCam();
  sbW.classList.remove('sb-drilling', 'sb-jets', 'sb-wide');
  sbQ('#sbWorld').classList.remove('sb-unfold');
  ['#sbAstroWrap', '#sbAstroWrap2', '#sbArm', '#sbTether'].forEach(id => sbQ(id).classList.remove('sb-gone'));
  sbQ('#sbFront').classList.remove('sb-show');
  sbQ('#sbUfo')
    .getAnimations()
    .forEach(a => a.cancel());
  sbQ('#sbUfo').style.opacity = '';
  sbQ('#sbSparks').innerHTML = '';
  sbLetGo();
  SB.play = false;
  sbQA('.sb-boltIn').forEach(b => {
    b.getAnimations().forEach(a => a.cancel());
    b.style.opacity = '';
  });
  sbW.classList.remove('sb-drilling');
  SB.done = n;
  sbQA('.sb-slot').forEach((s, i) => {
    s.classList.remove('sb-working');
    s.classList.toggle('sb-open', i < n);
    s.querySelector('.sb-ctl').classList.toggle('sb-locked', i >= n);
  });
  sbQA('.sb-stat').forEach((s, i) => s.classList.toggle('sb-on', i < n));
  sbStats();
}
function spaceReset() {
  SB.gen++;
  SB.final = false;
  SB.ending = false;
  SB.to = 0;
  sbBuild();
  sbApply(0);
}
function spaceSync() {
  if (SB.ending || SB.final) return;
  const n = sbTarget();
  if (SB.busy && n >= SB.done) {
    sbRun(n);
    return;
  }
  sbApply(n);
  SB.to = n;
}

// ---------- endings ----------
// The last answer can leave repairs still to do (with 5 trials each answer is two). They play out first.
function spaceFinish(perfect, mode) {
  const to = Math.max(SB.to, sbTarget());
  if (SB.done >= to && !SB.busy) return sbEnding(perfect, mode);
  SB.final = true;
  const gen = SB.gen;
  return new Promise(res => {
    const tick = () => {
      if (gen !== SB.gen) return res(0);
      if (!SB.busy && SB.done < SB.to) sbRun(SB.to);
      if (!SB.busy && SB.done >= SB.to) {
        SB.final = false;
        return res(sbEnding(perfect, mode) + 300);
      }
      setTimeout(tick, 120);
    };
    sbRun(to);
    setTimeout(tick, 120);
  });
}
function sbUfoFly() {
  const u = sbQ('#sbUfo');
  u.style.opacity = 1;
  [0, 0.18, 0.36, 0.54].forEach(t => sbOsc('sine', 1200, t, 0.15, 0.04, 1700));
  setTimeout(() => [0, 0.18, 0.36].forEach(t => sbOsc('sine', 1600, t, 0.12, 0.035, 1100)), 1800);
  u.animate(
    [
      { transform: 'translate(-120px,40px) rotate(-6deg)' },
      { transform: 'translate(320px,-10px) rotate(6deg)', offset: 0.35 },
      { transform: 'translate(560px,30px) rotate(-6deg)', offset: 0.55 },
      { transform: 'translate(1150px,-40px) rotate(8deg)' },
    ],
    { duration: 4200, easing: 'ease-in-out', fill: 'forwards' }
  );
}
function sbEnding(perfect, mode) {
  SB.ending = true;
  if (!perfect) {
    sbChase();
    sbTapAstro();
    [659, 784, 988].forEach((f, i) => tone(f, i * 0.12, 0.15, 'sine', 0.08));
    return 900;
  }
  app.classList.add('biting');
  sbApply(10);
  SB.ending = true;
  sbAt(100, () => {
    sbChase();
    [523, 659, 784, 1047].forEach((f, i) => sbOsc('triangle', f, i * 0.1, 0.5, 0.07));
  });
  // thrusters: she pushes back from the panel and the camera pulls back with her
  sbAt(800, () => {
    sbQ('#sbTether').classList.add('sb-gone');
    sbW.classList.add('sb-jets');
    sbWhoosh(2.8);
    sbGo({ x: 190, y: 545, s: 0.9, r: 3 }, 2600);
    sbCamTo(SBWIDE, 2800);
  });
  // she turns round and waves; the dish beams the signal home
  sbAt(3700, () => {
    sbW.classList.add('sb-wide');
    sbW.classList.remove('sb-jets');
    ['#sbAstroWrap', '#sbAstroWrap2', '#sbArm'].forEach(id => sbQ(id).classList.add('sb-gone'));
    sbQ('#sbFront').classList.add('sb-show');
    sbQ('#sbWorld').classList.add('sb-unfold');
    SB.chaseT = setInterval(sbChase, 1400);
    spFanfare();
    sbHum(60, 300, 1.4);
  });
  if (mode === 'ufo') {
    sbAt(4600, sbUfoFly);
    return 9200;
  }
  return 7400;
}
// ---------- music: slow pad chords + a music-box arpeggio, through echo and reverb ----------
function playSpaceDrift() {
  const bus = musicBus(0.13);
  if (!bus) return () => {};
  const a = bus.a,
    out = bus.out,
    rv = reverb(),
    send = a.createGain(),
    dl = a.createDelay(1),
    fb = a.createGain(),
    wet = a.createGain();
  send.gain.value = 0.55;
  if (rv) {
    out.connect(send);
    send.connect(rv);
  }
  dl.delayTime.value = 0.68;
  fb.gain.value = 0.38;
  wet.gain.value = 0.3;
  dl.connect(fb);
  fb.connect(dl);
  dl.connect(wet);
  wet.connect(out);
  const CH = [
    [48, 55, 59, 64, 71],
    [45, 52, 60, 64, 67],
    [41, 48, 57, 64, 69],
    [43, 50, 55, 62, 69],
  ];
  const beat = 60 / 66,
    bar = beat * 4;
  let t0 = a.currentTime + 0.2,
    n = 0,
    alive = true;
  function v(f, t, d, type, vol, att, det) {
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = type;
    o.frequency.value = f;
    if (det) o.detune.value = det;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + att);
    g.gain.setValueAtTime(vol, t + Math.max(att, d * 0.55));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(out);
    if (type === 'sine' && vol < 0.1) g.connect(dl);
    o.start(t);
    o.stop(t + d + 0.05);
  }
  function chordBar(i, t) {
    const c = CH[(i >> 1) % CH.length];
    if (i % 2 === 0) {
      c.slice(1, 4).forEach(m => {
        v(midi(m), t, bar * 2 + 0.6, 'sine', 0.035, 1.4, -5);
        v(midi(m), t, bar * 2 + 0.6, 'triangle', 0.02, 1.6, 6);
      });
      v(midi(c[0] + 12), t, bar * 2, 'sine', 0.09, 0.5);
    }
    const pat = [0, 2, 4, 2, 1, 3, 4, 3],
      up = i % 4 === 3 ? 24 : 12;
    pat.forEach((k, j) => {
      if (i % 2 === 1 && j > 5) return;
      const t1 = t + (j * beat) / 2,
        f = midi(c[k] + up);
      v(f, t1, 0.9, 'sine', 0.07, 0.01);
      v(f * 2, t1, 0.35, 'sine', 0.015, 0.01);
    });
    if (i % 4 === 2) v(midi(c[4] + 36), t + beat * 3.5, 0.6, 'sine', 0.025, 0.01); // twinkle
  }
  const iv = setInterval(() => {
    if (!alive) return;
    const now = a.currentTime;
    while (t0 + n * bar < now + 0.5) {
      chordBar(n, t0 + n * bar);
      n++;
    }
  }, 80);
  return () => {
    alive = false;
    clearInterval(iv);
    bus.stop();
    setTimeout(() => {
      try {
        send.disconnect();
      } catch (e) {}
    }, 1300);
  };
}
function spFanfare(t) {
  [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => {
    tone(f, (t || 0) + i * 0.09, 0.7, 'sine', 0.12);
    tone(f * 2, (t || 0) + i * 0.09, 0.3, 'sine', 0.03);
  });
  [523, 659, 784].forEach(f => tone(f, (t || 0) + 0.65, 1.4, 'triangle', 0.08));
}

// ---------- things to tap between trials: every unlocked control, and the astronaut ----------
registerChannel('space', {
  name: 'Astronaut',
  thumb: `<rect width="160" height="100" fill="#c9a227"/><path d="M18 0L60 0L44 30Z" fill="#d8b33a"/><path d="M60 0L120 0L96 26Z" fill="#b8921f"/><path d="M120 0H160V40L130 20Z" fill="#e3c04c"/><path d="M40 70L80 90L60 100H30Z" fill="#b8921f"/><path d="M120 80L160 70V100H110Z" fill="#d8b33a"/>
    <rect width="16" height="100" fill="#0d1433"/><circle cx="6" cy="14" r="1" fill="#fff"/><circle cx="11" cy="40" r=".8" fill="#fff"/><circle cx="5" cy="66" r="1" fill="#fff"/><rect x="16" width="3" height="100" fill="#8a6c12"/>
    <rect x="62" y="8" width="94" height="68" rx="7" fill="#6b7592"/><rect x="66" y="12" width="86" height="60" rx="5" fill="#2c3243"/>
    <g fill="#43e06a"><circle cx="72" cy="16" r="1.6"/><circle cx="80" cy="16" r="1.6"/><circle cx="88" cy="16" r="1.6"/><circle cx="96" cy="16" r="1.6"/></g><g fill="#5a6380"><circle cx="104" cy="16" r="1.6"/><circle cx="112" cy="16" r="1.6"/><circle cx="120" cy="16" r="1.6"/></g>
    <rect x="69" y="21" width="15" height="22" rx="3" fill="#232838"/><circle cx="76.5" cy="31" r="5.5" fill="#e63946"/><circle cx="75" cy="29.5" r="1.8" fill="#fff" opacity=".5"/>
    <rect x="86" y="21" width="15" height="22" rx="3" fill="#232838"/><circle cx="93.5" cy="31" r="5" fill="#ffd23f"/><rect x="93" y="26.5" width="1.4" height="4" fill="#1d2230"/>
    <rect x="103" y="21" width="15" height="22" rx="3" fill="#232838"/><rect x="109.5" y="24" width="3" height="16" rx="1.5" fill="#0d1018"/><circle cx="111" cy="27" r="3" fill="#e63946"/>
    <rect x="120" y="21" width="15" height="22" rx="3" fill="#6b7592"/><path d="M120 37h15v4h-15z" fill="#ffd23f"/><rect x="137" y="21" width="12" height="22" rx="3" fill="#6b7592"/><path d="M137 37h12v4h-12z" fill="#ffd23f"/>
    <rect x="69" y="46" width="15" height="22" rx="3" fill="#232838"/><circle cx="76.5" cy="50.5" r="2.6" fill="#3a86ff"/><circle cx="76.5" cy="57" r="2.6" fill="#ffd23f"/><circle cx="76.5" cy="63.5" r="2.6" fill="#43e06a"/>
    <rect x="86" y="46" width="15" height="22" rx="3" fill="#6b7592"/><path d="M86 62h15v4h-15z" fill="#ffd23f"/><rect x="103" y="46" width="15" height="22" rx="3" fill="#6b7592"/><path d="M103 62h15v4h-15z" fill="#ffd23f"/><rect x="120" y="46" width="15" height="22" rx="3" fill="#6b7592"/><rect x="137" y="46" width="12" height="22" rx="3" fill="#6b7592"/>
    <path d="M60 98L78 74" stroke="#c3cad8" stroke-width="15" stroke-linecap="round"/><path d="M60 98L78 74" stroke="#f6f8fc" stroke-width="12" stroke-linecap="round"/><path d="M74 79L77 75" stroke="#ff7eb6" stroke-width="12"/>
    <g transform="translate(80 71) rotate(-62)"><rect x="-3" y="-5" width="20" height="9" rx="3" fill="#4cc9f0"/><path d="M17 -2h9" stroke="#cfd6e4" stroke-width="2.4"/><rect x="-2" y="2" width="5" height="9" rx="1.5" fill="#1d2230"/></g><circle cx="80" cy="72" r="5.5" fill="#f6f8fc" stroke="#ff7eb6" stroke-width="1.6"/>
    <circle cx="31" cy="64" r="27" fill="#f6f8fc" stroke="#cfd6e4" stroke-width="2"/><path d="M31 37q6 14 5 36" stroke="#ff7eb6" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M48 43a27 27 0 0 1 4 38q-6-18-4-38z" fill="#1a2a4a"/><ellipse cx="20" cy="49" rx="8" ry="3.5" fill="#fff" transform="rotate(-28 20 49)"/>
    <path d="M6 78V73H42V78" stroke="#ffc928" stroke-width="2.6" fill="none"/><rect x="0" y="77" width="50" height="30" rx="5" fill="#e6ebf3" stroke="#c3cad8" stroke-width="1.6"/><rect x="7" y="86" width="34" height="14" rx="3" fill="#ff9ec7"/><path d="M24 88.5l1.6 3.3 3.6.4-2.7 2.5.8 3.5-3.3-1.8-3.3 1.8.8-3.5-2.7-2.5 3.6-.4z" fill="#fff"/>`,
  label: 'Space cam 5',
  lead: 'Listen carefully and fix the satellite!',
  win: 'Satellite fixed! Signal sent!',
  soso: 'Great fixing!',
  again: 'Fix again',
  endings: [
    ['plain', 'Pull back + wave'],
    ['ufo', 'A UFO flies by'],
  ],
  init() {
    sbBuild();
    sbApply(0);
  },
  reset() {
    spaceReset();
  },
  sync() {
    spaceSync();
  },
  idle() {
    spaceSync();
  },
  reward(tile) {
    return sbReward(tile);
  },
  music() {
    return playSpaceDrift();
  },
  pickEnding(perfect) {
    if (!perfect) return '';
    return Math.random() < 0.15 ? 'ufo' : 'plain';
  },
  finish(perfect, mode) {
    return spaceFinish(perfect, mode);
  },
});
window.__space = { SB, run: sbRun, apply: sbApply, finish: spaceFinish, ctl: SBCTL }; // for tests
