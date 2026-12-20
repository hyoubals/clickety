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
};
const sbTarget = () => (G ? Math.round(10 * Math.min(1, G.good / (G.n || 8))) : 0);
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
  <g transform="translate(-36 -74)"><g class="sb-boltIn"><circle r="9.5" fill="#dfe5ef" stroke="#8a93ad" stroke-width="2"/><path d="M-5 0h10M0 -5v10" stroke="#4b5470" stroke-width="2.8" stroke-linecap="round"/></g></g><g transform="translate(36 -74)"><g class="sb-boltIn"><circle r="9.5" fill="#dfe5ef" stroke="#8a93ad" stroke-width="2"/><path d="M-5 0h10M0 -5v10" stroke="#4b5470" stroke-width="2.8" stroke-linecap="round"/></g></g><g transform="translate(36 38)"><g class="sb-boltIn"><circle r="9.5" fill="#dfe5ef" stroke="#8a93ad" stroke-width="2"/><path d="M-5 0h10M0 -5v10" stroke="#4b5470" stroke-width="2.8" stroke-linecap="round"/></g></g><g transform="translate(-36 38)"><g class="sb-boltIn"><circle r="9.5" fill="#dfe5ef" stroke="#8a93ad" stroke-width="2"/><path d="M-5 0h10M0 -5v10" stroke="#4b5470" stroke-width="2.8" stroke-linecap="round"/></g></g>
  <rect x="-14" y="-22" width="28" height="22" rx="5" fill="#4b5470"/><path d="M-8 -22v-8a8 8 0 0 1 16 0v8" stroke="#4b5470" stroke-width="5" fill="none"/></g>`;
// each control: art (local coords, centre 0,0) and what a tap does
const SBCTL = [
  {
    name: 'red button',
    art: `<circle r="40" fill="#1d2230"/><circle class="sb-ring" r="36" fill="none" stroke="#ff9aa2" stroke-width="6" opacity="0"/><g class="sb-cap"><circle r="30" fill="#b5212e"/><circle r="27" cy="-3" fill="#e63946"/><ellipse cx="-9" cy="-14" rx="9" ry="5" fill="#fff" opacity=".5"/></g><text y="70" text-anchor="middle" font-size="15" font-weight="800" fill="#cfd6e4">PUSH</text>`,
    tap(el) {
      el.querySelector('.sb-cap').animate(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(.84)' },
          { transform: 'scale(1.06)' },
          { transform: 'scale(1)' },
        ],
        { duration: 380 }
      );
      el.querySelector('.sb-ring').animate(
        [
          { opacity: 1, strokeWidth: 6 },
          { opacity: 0, strokeWidth: 18 },
        ],
        { duration: 700 }
      );
      sbOsc('square', 300, 0, 0.12, 0.06, 700);
      sbHum(110, 140, 0.6);
    },
  },
  {
    name: 'switch',
    st: 0,
    art: `<rect x="-30" y="-48" width="60" height="96" rx="14" fill="#1d2230"/><rect x="-10" y="-14" width="20" height="28" rx="8" fill="#0d1018"/><g class="sb-stick" style="transform-box:view-box;transform-origin:0 0;transform:rotate(-28deg)"><rect x="-5" y="-44" width="10" height="44" rx="5" fill="#cfd6e4"/><circle cy="-46" r="10" fill="#ffd23f"/></g><circle class="sb-led" cy="68" r="10" fill="#3a4258"/>`,
    tap(el, c) {
      c.st ^= 1;
      el.querySelector('.sb-stick').style.transform = `rotate(${c.st ? 28 : -28}deg)`;
      el.querySelector('.sb-stick').style.transition = 'transform .12s';
      el.querySelector('.sb-led').setAttribute('fill', c.st ? '#43e06a' : '#3a4258');
      sbClick();
      if (c.st) sbOsc('sine', 880, 0, 0.15, 0.05, 1320);
    },
  },
  {
    name: 'knob',
    st: 0,
    art: `${[...Array(8)].map((_, i) => `<circle class="sb-kl" cx="${Math.sin((i * Math.PI) / 4) * 40}" cy="${-Math.cos((i * Math.PI) / 4) * 40}" r="6" fill="#3a4258"/>`).join('')}<g class="sb-kn" style="transform-box:view-box;transform-origin:0 0"><circle r="28" fill="#c9a227"/><circle r="24" fill="#ffd23f"/><rect x="-3" y="-24" width="6" height="16" rx="3" fill="#1d2230"/></g>`,
    tap(el, c) {
      c.st = (c.st + 1) % 9;
      el.querySelector('.sb-kn').style.transition = 'transform .2s cubic-bezier(.34,1.56,.64,1)';
      el.querySelector('.sb-kn').style.transform = `rotate(${c.st * 45}deg)`;
      el.querySelectorAll('.sb-kl').forEach((l, i) =>
        l.setAttribute(
          'fill',
          i < c.st
            ? ['#4cc9f0', '#43e06a', '#ffd23f', '#ff9f3a', '#ff6b8b', '#b17cf0', '#4cc9f0', '#43e06a'][i]
            : '#3a4258'
        )
      );
      sbNoise(0.02, 0.2, 0, 4000, 3);
      sbOsc('triangle', 330 * Math.pow(2, c.st / 8), 0, 0.15, 0.07);
    },
  },
  {
    name: 'lever',
    st: 0,
    art: `<rect x="-12" y="-66" width="24" height="124" rx="12" fill="#1d2230"/><g class="sb-hd"><rect x="-4" y="-54" width="8" height="34" fill="#9aa3b5"/><circle cy="-56" r="16" fill="#e63946"/><ellipse cx="-5" cy="-61" rx="5" ry="3" fill="#fff" opacity=".5"/></g><circle class="sb-led" cy="74" r="9" fill="#3a4258"/>`,
    tap(el, c) {
      c.st ^= 1;
      const hd = el.querySelector('.sb-hd');
      hd.style.transition = 'transform .55s cubic-bezier(.5,0,.3,1)';
      hd.style.transform = `translateY(${c.st ? 92 : 0}px)`;
      sbHum(c.st ? 70 : 150, c.st ? 150 : 70, 0.55);
      setTimeout(() => {
        sbThunk();
        el.querySelector('.sb-led').setAttribute('fill', c.st ? '#ff9f3a' : '#3a4258');
      }, 550);
    },
  },
  {
    name: 'slider',
    st: 0,
    art: `<rect x="-6" y="-70" width="12" height="130" rx="6" fill="#0d1018"/>${[...Array(5)].map((_, i) => `<rect class="sb-bar" x="18" y="${44 - i * 26}" width="${14 + i * 4}" height="16" rx="4" fill="#3a4258"/>`).join('')}<g class="sb-kb"><rect x="-22" y="34" width="44" height="22" rx="7" fill="#eef2f7"/><rect x="-22" y="44" width="44" height="3" fill="#9aa3b5"/></g>`,
    tap(el, c) {
      const prev = c.st;
      c.st = (c.st + 1) % 5;
      const kb = el.querySelector('.sb-kb');
      kb.style.transition = 'transform .35s cubic-bezier(.34,1.3,.64,1)';
      kb.style.transform = `translateY(${-c.st * 26}px)`;
      el.querySelectorAll('.sb-bar').forEach((b, i) =>
        b.setAttribute(
          'fill',
          i <= c.st && c.st ? ['#43e06a', '#9be15d', '#ffd23f', '#ff9f3a', '#ff6b5b'][i] : '#3a4258'
        )
      );
      sbOsc('sine', 220 * Math.pow(1.25, prev), 0, 0.35, 0.08, 220 * Math.pow(1.25, c.st) || 110);
    },
  },
  {
    name: 'note buttons',
    art: [
      ['#3a86ff', -56, 523],
      ['#ffd23f', 0, 659],
      ['#43e06a', 56, 784],
    ]
      .map(
        ([c, y, f], i) =>
          `<g class="sb-nb" data-f="${f}" data-i="${i}"><circle cy="${y}" r="24" fill="#1d2230"/><circle cy="${y}" r="19" fill="${c}"/><ellipse cx="-6" cy="${y - 8}" rx="6" ry="3.5" fill="#fff" opacity=".5"/></g>`
      )
      .join(''),
    tap(el, c, e) {
      const b = e.target.closest('.sb-nb');
      if (!b) return;
      b.animate(
        [
          { opacity: 1, filter: 'brightness(1.8)' },
          { opacity: 1, filter: 'brightness(1)' },
        ],
        { duration: 400 }
      );
      sbOsc('triangle', +b.dataset.f, 0, 0.4, 0.12);
      sbOsc('sine', b.dataset.f * 2, 0, 0.3, 0.03);
    },
  },
  {
    name: 'crank',
    art: `<g class="sb-wh" style="transform-box:view-box;transform-origin:0 0"><circle r="38" fill="#9aa3b5"/><circle r="30" fill="#5a6380"/><path d="M0-30V30M-30 0H30M-21-21L21 21M21-21L-21 21" stroke="#9aa3b5" stroke-width="6"/><circle r="9" fill="#cfd6e4"/><circle cx="0" cy="-34" r="9" fill="#ff7eb6"/></g>`,
    tap(el) {
      const w = el.querySelector('.sb-wh');
      w.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(720deg)' }], {
        duration: 900,
        easing: 'cubic-bezier(.2,.8,.3,1)',
      });
      for (let k = 0; k < 10; k++) sbNoise(0.04, 0.15, k * 0.06 + k * k * 0.003, 1500 + k * 120, 4);
      sbOsc('sine', 300, 0, 0.8, 0.04, 900);
    },
  },
  {
    name: 'gauge',
    art: `<path d="M-42 10A42 42 0 0 1 42 10Z" fill="#eef2f7"/><path d="M-36 10A36 36 0 0 1 -12 -24" stroke="#43e06a" stroke-width="8" fill="none"/><path d="M-12 -24A36 36 0 0 1 18 -21" stroke="#ffd23f" stroke-width="8" fill="none"/><path d="M18 -21A36 36 0 0 1 36 10" stroke="#ff6b5b" stroke-width="8" fill="none"/>
   <g class="sb-nd" style="transform-box:view-box;transform-origin:0 10px;transform:rotate(-70deg)"><path d="M-3 10L0 -30L3 10Z" fill="#e63946"/></g><circle cy="10" r="6" fill="#1d2230"/><rect x="-30" y="34" width="60" height="22" rx="6" fill="#0d1018"/><text class="sb-num" y="51" text-anchor="middle" font-size="16" font-weight="800" fill="#43e06a" font-family="monospace">000</text>`,
    tap(el) {
      const n = el.querySelector('.sb-nd'),
        to = 20 + Math.random() * 50;
      n.animate(
        [
          { transform: 'rotate(-70deg)' },
          { transform: `rotate(${to}deg)`, offset: 0.35 },
          { transform: `rotate(${to - 25}deg)`, offset: 0.55 },
          { transform: `rotate(${to - 8}deg)`, offset: 0.7 },
          { transform: 'rotate(-70deg)' },
        ],
        { duration: 1500, easing: 'ease-out' }
      );
      el.querySelector('.sb-num').textContent = String(Math.floor(100 + Math.random() * 899));
      sbOsc('sine', 200, 0, 0.5, 0.1, 800);
      setTimeout(() => sbOsc('sine', 800, 0, 0.6, 0.06, 300), 500);
    },
  },
  {
    name: 'keypad',
    art:
      [...Array(9)]
        .map(
          (_, i) =>
            `<g class="sb-key" data-i="${i}"><rect x="${(i % 3) * 28 - 38}" y="${Math.floor(i / 3) * 28 - 50}" width="22" height="22" rx="5" fill="#eef2f7"/><rect x="${(i % 3) * 28 - 38}" y="${Math.floor(i / 3) * 28 - 34}" width="22" height="6" rx="3" fill="#cfd6e4"/></g>`
        )
        .join('') +
      `<rect x="-38" y="40" width="78" height="18" rx="5" fill="#0d1018"/><circle class="sb-kled" cx="-28" cy="49" r="4" fill="#3a4258"/>`,
    tap(el, c, e) {
      const k = e.target.closest('.sb-key');
      if (!k) return;
      const i = +k.dataset.i,
        lo = [697, 770, 852][Math.floor(i / 3)],
        hi = [1209, 1336, 1477][i % 3];
      k.querySelector('rect').animate([{ fill: '#4cc9f0' }, { fill: '#eef2f7' }], { duration: 300 });
      sbOsc('sine', lo, 0, 0.16, 0.06);
      sbOsc('sine', hi, 0, 0.16, 0.06);
      el.querySelector('.sb-kled').setAttribute('fill', '#43e06a');
      setTimeout(() => el.querySelector('.sb-kled').setAttribute('fill', '#3a4258'), 200);
    },
  },
  {
    name: 'launch button',
    st: 0,
    art: `<circle r="40" fill="#1d2230"/><g class="sb-rb"><circle r="30" fill="#ff6b8b"/><path d="M-30 0A30 30 0 0 1 30 0" fill="none" stroke="#ffd23f" stroke-width="8"/><path d="M-22 -2A22 22 0 0 1 22 -2" fill="none" stroke="#43e06a" stroke-width="7"/><path d="M-14 -2A14 14 0 0 1 14 -2" fill="none" stroke="#4cc9f0" stroke-width="6"/><ellipse cx="-10" cy="-16" rx="8" ry="4" fill="#fff" opacity=".5"/></g>
   <g class="sb-cover" style="transform-box:view-box;transform-origin:0 -46px"><rect x="-44" y="-46" width="88" height="88" rx="14" fill="#ff3b4f" opacity=".45"/><rect x="-44" y="-46" width="88" height="88" rx="14" fill="none" stroke="#ff8a96" stroke-width="4"/><rect x="-12" y="34" width="24" height="10" rx="4" fill="#ff8a96"/></g><text y="72" text-anchor="middle" font-size="13" font-weight="800" fill="#cfd6e4">LAUNCH</text>`,
    tap(el, c) {
      const cv = el.querySelector('.sb-cover');
      cv.style.transition = 'transform .3s cubic-bezier(.34,1.4,.64,1)';
      if (!c.st) {
        c.st = 1;
        cv.style.transform = 'scaleY(-.25)';
        sbClick();
        sbOsc('square', 600, 0, 0.08, 0.04, 900);
        clearTimeout(c.t);
        c.t = setTimeout(() => {
          c.st = 0;
          cv.style.transform = '';
          sbClick();
        }, 4000);
        return;
      }
      el.querySelector('.sb-rb').animate(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(.85)' },
          { transform: 'scale(1.1)' },
          { transform: 'scale(1)' },
        ],
        { duration: 500 }
      );
      [523, 659, 784, 1047, 1319].forEach((f, i) => sbOsc('triangle', f, i * 0.07, 0.6, 0.08));
      sbHum(80, 240, 1);
      sbChase();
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
      `<g class="sb-slot" id="sbSlot${i}" transform="translate(${p.x} ${p.y})"><rect x="-50" y="-88" width="100" height="176" rx="14" fill="#232838"/><g class="sb-ctl sb-locked" data-i="${i}" role="button" aria-label="${SBCTL[i].name}"><g class="sb-ctlBody">${SBCTL[i].art}</g></g>${SBHATCH}<rect class="sb-target" x="-52" y="-90" width="104" height="180" rx="15" fill="none" stroke="#ffd23f" stroke-width="5" stroke-dasharray="14 10"/></g>`
  ).join('');
  SBCTL.forEach(c => {
    c.st = 0;
    clearTimeout(c.t);
  });
  sbQA('.sb-ctl').forEach(el =>
    el.addEventListener('pointerdown', e => {
      ac();
      const i = +el.dataset.i,
        c = SBCTL[i];
      c.tap(el, c, e);
      logTap(c.name);
    })
  );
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
  sbQ('#sbWorld').setAttribute(
    'transform',
    `translate(${c.sx} ${c.sy}) scale(${c.k}) translate(${-c.wx} ${-c.wy})`
  );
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
  sbQ('#sbTether').setAttribute(
    'd',
    `M${ax} ${ay}Q${(ax + SBHOOK.x) / 2 - 40} ${Math.max(ay, SBHOOK.y) + 70} ${SBHOOK.x} ${SBHOOK.y}`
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

// ---------- one repair: reach in, back out the four corner screws, the hatch opens, a light turns green ----------
const SBSCREWS = [
  [-36, -74],
  [36, -74],
  [36, 38],
  [-36, 38],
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
  if (SBV.reach.m > 0.5) await g(sbAimAt(p.x + SBSCREWS[0][0], p.y + SBSCREWS[0][1], 380 / sp));
  else {
    sbAimAt(p.x + SBSCREWS[0][0], p.y + SBSCREWS[0][1], 0);
    sbGo({ x: SBHOME.x + 24, y: SBHOME.y - 14, s: 1, r: -3 }, 750 / sp);
    await g(sbReachTo(1, 750 / sp));
  }
  for (let k = 0; k < 4; k++) {
    const [bx, by] = SBSCREWS[k],
      b = bolts[k];
    if (k) await g(sbAimAt(p.x + bx, p.y + by, 200 / sp));
    // seat the bit, then back the screw out: a reverse whirr that winds down, the screw spinning as it rises
    sbOsc('square', 1400, 0, 0.03, 0.03);
    SBV.wobT = performance.now();
    sbW.classList.add('sb-drilling');
    sbOsc('sawtooth', 320, 0, 0.32 / sp, 0.045, 170, 1100);
    sbOsc('square', 160, 0, 0.32 / sp, 0.015, 90, 500);
    sbNoise(0.3 / sp, 0.035, 0, 2400, 3);
    b.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(-720deg) scale(1.25)' }], {
      duration: 280 / sp,
      easing: 'ease-in',
    });
    await g(sbWait(280));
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
    await g(sbWait(110));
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
  sbGo({ ...SBHOME }, 850 / sp);
  await g(sbReachTo(0, 850 / sp));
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
    sbReward(tile);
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
