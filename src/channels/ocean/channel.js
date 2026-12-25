// ================= ocean channel (Shark cam) =================
const shark = $('#shark');
const sfxChomp = () => {
  tone(190, 0, 0.12, 'square', 0.12, 90);
  tone(170, 0.2, 0.12, 'square', 0.12, 80);
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.42 + i * 0.09, 0.28, 'triangle', 0.16));
};
function crunch(t0) {
  const a = ac();
  if (!a || !S.sfx) return;
  const t = a.currentTime + t0,
    d = 0.075,
    b = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate),
    ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  const src = a.createBufferSource(),
    bp = a.createBiquadFilter(),
    g = a.createGain();
  src.buffer = b;
  bp.type = 'bandpass';
  bp.frequency.value = 1500 + Math.random() * 1200;
  bp.Q.value = 0.8;
  g.gain.setValueAtTime(0.7, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(bp);
  bp.connect(g);
  g.connect(a.destination);
  src.start(t);
  tone(105 + Math.random() * 25, t0, 0.07, 'sine', 0.28, 65);
}
function mmm(t0) {
  const a = ac();
  if (!a || !S.sfx) return;
  const t = a.currentTime + t0,
    o = a.createOscillator(),
    l = a.createOscillator(),
    lg = a.createGain(),
    f = a.createBiquadFilter(),
    pk = a.createBiquadFilter(),
    g = a.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(185, t);
  o.frequency.linearRampToValueAtTime(245, t + 0.32);
  o.frequency.linearRampToValueAtTime(200, t + 0.9);
  l.frequency.value = 5.5;
  lg.gain.value = 5;
  l.connect(lg);
  lg.connect(o.frequency);
  f.type = 'lowpass';
  f.frequency.value = 470;
  f.Q.value = 2;
  pk.type = 'peaking';
  pk.frequency.value = 260;
  pk.gain.value = 8;
  pk.Q.value = 1.4;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.2, t + 0.07);
  g.gain.linearRampToValueAtTime(0.11, t + 0.2);
  g.gain.linearRampToValueAtTime(0.23, t + 0.36);
  g.gain.setValueAtTime(0.23, t + 0.68);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
  o.connect(f);
  f.connect(pk);
  pk.connect(g);
  g.connect(a.destination);
  o.start(t);
  o.stop(t + 1.05);
  l.start(t);
  l.stop(t + 1.05);
}
const CHEW = [0.085, 0.255, 0.425, 0.595, 0.765];
function sfxEat(t0 = 0) {
  CHEW.forEach(c => crunch(t0 + c));
  mmm(t0 + 0.92);
}
const eye = (x, y, r = 4.5) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#12304a"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;
const smile = (x, y, w = 10) =>
  `<path d="M${x - w / 2} ${y}q${w / 2} ${w * 0.45} ${w} 0" stroke="#12304a" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
const ring = (cx, cy, n, r1, r2, rot = 0) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n + rot,
      r = i % 2 ? r2 : r1;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
const spikes = () =>
  Array.from({ length: 14 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 14,
      c = Math.cos(a),
      s = Math.sin(a),
      p = (r, o) => `${(50 + r * Math.cos(a + o)).toFixed(1)},${(52 + r * Math.sin(a + o)).toFixed(1)}`;
    return `<polygon points="${p(26, -0.13)} ${p(38, 0)} ${p(26, 0.13)}"/>`;
  }).join('');
const BUDDIES = [
  {
    k: 'jelly',
    name: 'jellyfish',
    x: 84,
    y: 8,
    d: 30,
    w: 'clamp(50px,8vw,84px)',
    vb: '0 0 100 130',
    snd: () => sweep(170, 520, 0.5, 'sine', 0.25, 0, 16, 70),
    svg: `<g class="tents" fill="none" stroke-linecap="round"><g stroke="#8fe9f5" stroke-width="2.5"><path d="M24 50q-5 12 0 24t0 24t0 22"/><path d="M34 54q5 12 0 24t0 24t0 20"/><path d="M66 54q-5 12 0 24t0 24t0 20"/><path d="M76 50q5 12 0 24t0 24t0 22"/></g><g stroke="#c4f6fb" stroke-width="6"><path d="M45 54q-6 10 0 20t0 20"/><path d="M55 54q6 10 0 20t0 20"/></g></g><path d="M10 50C10 12 90 12 90 50Q84 56 77 50Q70 57 63 50Q56 57 50 50Q44 57 37 50Q30 57 23 50Q16 56 10 50Z" fill="#7fe3f0" opacity=".92"/><path d="M18 46C20 24 40 16 60 18" stroke="#fff" stroke-opacity=".7" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#fff" opacity=".55"><circle cx="30" cy="30" r="2.5"/><circle cx="70" cy="28" r="2"/><circle cx="62" cy="40" r="2.5"/></g>${eye(40, 38)}${eye(60, 38)}${smile(50, 44)}<circle cx="31" cy="44" r="3.5" fill="#ff8fc8" opacity=".55"/><circle cx="69" cy="44" r="3.5" fill="#ff8fc8" opacity=".55"/>`,
  },
  {
    k: 'sub',
    name: 'submarine',
    x: 70,
    y: 30,
    d: 45,
    w: 'clamp(72px,13vw,130px)',
    vb: '0 0 150 90',
    snd: () => {
      sweep(150, 340, 0.3, 'sawtooth', 0.1);
      sweep(150, 340, 0.3, 'sawtooth', 0.1, 0.38);
      [0, 1, 2].forEach(i => sweep(600 + i * 150, 900 + i * 150, 0.08, 'sine', 0.1, 0.8 + i * 0.08));
    },
    svg: `<g class="subbub" fill="none" stroke="#fff" stroke-width="2"><circle cx="4" cy="44" r="4"/><circle cx="-2" cy="34" r="3"/><circle cx="6" cy="27" r="2.5"/></g><path d="M22 46L8 34V76L22 64Z" fill="#e0a800"/><g class="prop"><rect x="9" y="42" width="6" height="28" rx="3" fill="#8a8f99"/></g><path class="peri" d="M88 28V8H102" stroke="#5c6470" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M70 30H104L110 40H66Z" fill="#ffc21a"/><rect x="20" y="38" width="118" height="40" rx="20" fill="#ffd23f"/><path d="M30 46H128" stroke="#fff" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/><path d="M20 66H138" stroke="#e8b400" stroke-width="3"/>${[46, 72, 98].map(x => `<circle cx="${x}" cy="58" r="8" fill="#5cc8f0" stroke="#7a7f88" stroke-width="3"/><circle cx="${x - 2.5}" cy="55.5" r="2.4" fill="#fff" opacity=".8"/>`).join('')}<g fill="#c99700">${[30, 60, 86, 112, 124].map(x => `<circle cx="${x}" cy="72" r="1.6"/>`).join('')}</g><circle cx="134" cy="56" r="5" fill="#fff6c2" stroke="#7a7f88" stroke-width="2"/><path d="M139 52L150 46V66L139 60Z" fill="#fff6c2" opacity=".55"/>`,
  },
  {
    k: 'whale',
    name: 'whale',
    x: 3,
    y: 9,
    d: 12,
    w: 'clamp(120px,27vw,280px)',
    vb: '0 0 200 110',
    snd: () => {
      sweep(80, 260, 0.5, 'triangle', 0.32, 0, 6, 15);
      sweep(260, 105, 0.55, 'triangle', 0.32, 0.48, 6, 15);
    },
    svg: `<g class="spout" stroke="#d6f6ff" stroke-width="5" fill="none" stroke-linecap="round"><path d="M58 30C54 16 40 10 32 14"/><path d="M58 30V4"/><path d="M58 30C62 14 74 8 82 12"/><circle cx="32" cy="14" r="3" fill="#d6f6ff"/><circle cx="82" cy="12" r="3" fill="#d6f6ff"/><circle cx="58" cy="3" r="3" fill="#d6f6ff"/></g><path d="M150 58C162 46 168 30 166 16C178 24 196 22 200 14C198 32 186 44 170 48C166 56 160 62 152 66Z" fill="#2f4890"/><path d="M8 66C8 38 50 30 96 33C130 36 156 48 158 64C160 84 128 98 86 98C44 98 8 92 8 66Z" fill="#3d5aa8"/><path d="M14 74C30 94 90 100 140 84C122 98 64 102 26 90Z" fill="#b9c8f0"/><g stroke="#8ea2dc" stroke-width="2" fill="none"><path d="M30 86Q70 96 120 88"/><path d="M40 92Q76 99 110 94"/></g><path d="M104 36L114 26L118 38Z" fill="#2f4890"/><path d="M70 82C66 92 56 100 44 102C58 104 72 98 80 88Z" fill="#2f4890"/><path d="M40 44q30-12 64-8" stroke="#fff" stroke-opacity=".3" stroke-width="5" fill="none" stroke-linecap="round"/>${eye(36, 62, 5)}<path d="M10 70q14 9 30 5" stroke="#12304a" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="50" cy="72" r="5" fill="#ff8fb1" opacity=".5"/>`,
  },
  {
    k: 'puffer',
    name: 'pufferfish',
    x: 16,
    y: 60,
    d: 86,
    w: 'clamp(54px,9vw,92px)',
    vb: '0 0 100 100',
    snd: () => {
      sweep(240, 1300, 0.35, 'sine', 0.2);
      sweep(120, 70, 0.5, 'sawtooth', 0.16, 0.7, 30, 45);
    },
    svg: `<g class="spikes" fill="#e8901c">${spikes()}</g><path d="M78 52L94 40V64Z" fill="#f29b25"/><circle cx="50" cy="52" r="27" fill="#ffb547"/><ellipse cx="48" cy="62" rx="18" ry="11" fill="#ffe0a3"/><g fill="#e8901c"><circle cx="40" cy="34" r="2.5"/><circle cx="56" cy="30" r="2"/><circle cx="64" cy="40" r="2.5"/></g>${eye(40, 47, 5.5)}${eye(58, 47, 5.5)}<circle cx="49" cy="61" r="4.5" fill="#ff6f59"/>`,
  },
  {
    k: 'octo',
    name: 'octopus',
    x: 3,
    y: 42,
    d: 62,
    w: 'clamp(64px,11vw,112px)',
    vb: '0 0 110 106',
    snd: () =>
      [523, 587, 659, 784, 880, 1047, 880, 1047].forEach((f, i) => tone(f, i * 0.07, 0.1, 'triangle', 0.16)),
    svg: `<g class="arms" stroke="#7d3fcf" stroke-width="9" fill="none" stroke-linecap="round"><path class="arm" d="M 38 56 C 26 60 12 58 8 70 C 5 80 16 84 18 76"/><path class="arm" d="M 42 60 C 34 72 22 78 22 90 C 22 99 32 98 30 90"/><path class="arm" d="M 48 62 C 46 76 40 86 44 96 C 47 103 55 99 51 93"/><path class="arm" d="M 53 63 C 54 78 52 88 56 96 C 59 102 66 98 61 92"/><path class="arm" d="M 72 56 C 84 60 98 58 102 70 C 105 80 94 84 92 76"/><path class="arm" d="M 68 60 C 76 72 88 78 88 90 C 88 99 78 98 80 90"/><path class="arm" d="M 62 62 C 64 76 70 86 66 96 C 63 103 55 99 59 93"/><path class="arm" d="M 57 63 C 56 78 58 88 54 96 C 51 102 44 98 49 92"/></g><g fill="#e9d2ff"><circle cx="14" cy="80" r="2.2"/><circle cx="96" cy="80" r="2.2"/><circle cx="26" cy="94" r="2.2"/><circle cx="84" cy="94" r="2.2"/><circle cx="47" cy="98" r="2.2"/><circle cx="63" cy="98" r="2.2"/><circle cx="60" cy="95" r="2.2"/><circle cx="50" cy="95" r="2.2"/></g><ellipse cx="55" cy="36" rx="30" ry="31" fill="#9b5de5"/><path d="M36 20q10-11 26-9" stroke="#fff" stroke-opacity=".45" stroke-width="5" fill="none" stroke-linecap="round"/><g fill="#7d3fcf" opacity=".55"><circle cx="70" cy="20" r="3.5"/><circle cx="40" cy="48" r="3"/><circle cx="74" cy="46" r="2.5"/></g>${eye(45, 38, 5.5)}${eye(65, 38, 5.5)}${smile(55, 49, 12)}`,
  },
  {
    k: 'crab',
    name: 'crab',
    x: 72,
    y: 68,
    d: 92,
    w: 'clamp(70px,12vw,120px)',
    vb: '0 0 120 90',
    snd: () => [0, 1, 2, 3, 4, 5].forEach(i => tone(i % 2 ? 1500 : 1900, i * 0.11, 0.035, 'square', 0.1)),
    svg: `<g stroke="#d8432f" stroke-width="4" stroke-linecap="round"><path d="M38 62L18 74M40 68L22 82M44 72L30 88M82 62L102 74M80 68L98 82M76 72L90 88"/><path d="M38 54L24 44M82 54L96 44"/><path d="M52 46L48 30M68 46L72 30"/></g><g class="claw"><circle cx="20" cy="38" r="11" fill="#ff5a43"/><path d="M12 30L20 38L14 42" fill="#ff9a8a"/></g><g class="claw"><circle cx="100" cy="38" r="11" fill="#ff5a43"/><path d="M108 30L100 38L106 42" fill="#ff9a8a"/></g><ellipse cx="60" cy="60" rx="30" ry="18" fill="#ff5a43"/><circle cx="48" cy="28" r="7" fill="#fff"/><circle cx="72" cy="28" r="7" fill="#fff"/>${eye(48, 29, 3.5)}${eye(72, 29, 3.5)}${smile(60, 62, 12)}`,
  },
  {
    k: 'duck',
    name: 'rubber duck',
    x: 56,
    y: 2,
    d: 50,
    w: 'clamp(48px,8vw,84px)',
    vb: '0 0 100 90',
    from: 't',
    snd: () => {
      sweep(1500, 900, 0.13, 'sine', 0.22);
      sweep(1650, 950, 0.13, 'sine', 0.22, 0.2);
    },
    svg: `<path d="M14 54L4 42L22 50Z" fill="#f5c400"/><ellipse cx="46" cy="62" rx="34" ry="20" fill="#ffd93b"/><circle cx="64" cy="36" r="17" fill="#ffd93b"/><path d="M78 36Q94 38 80 45Q86 40 78 36Z" fill="#ff8a1f"/><path d="M30 58q14-10 28 0q-14 10-28 0Z" fill="#f5c400"/><path d="M56 26q6-6 14-4" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/>${eye(68, 33, 3.8)}<circle cx="70" cy="42" r="3" fill="#ff9a6a" opacity=".6"/>`,
  },
  {
    k: 'star',
    name: 'starfish',
    x: 2,
    y: 72,
    d: 94,
    w: 'clamp(60px,10vw,104px)',
    vb: '0 0 100 100',
    from: 'b',
    snd: () => [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.06, 0.18, 'sine', 0.12)),
    svg: `<polygon points="${ring(50, 54, 5, 44, 20, -Math.PI / 2)}" fill="#ff7b9c" stroke="#ff7b9c" stroke-width="7" stroke-linejoin="round"/><g fill="#ffd0dc"><circle cx="50" cy="26" r="2.5"/><circle cx="24" cy="48" r="2.5"/><circle cx="76" cy="48" r="2.5"/><circle cx="34" cy="78" r="2.5"/><circle cx="66" cy="78" r="2.5"/></g>${eye(43, 52)}${eye(57, 52)}${smile(50, 60)}`,
  },
];
const friendSound = () => {
  sweep(400, 900, 0.15, 'sine', 0.14);
  sweep(520, 1150, 0.15, 'sine', 0.14, 0.12);
};
// The order the ocean friends arrive in: shuffled once per game (newGame below).
const OF = { order: [], i: 0 };
function addBuddy(quiet) {
  if (!GAME.playing() || OF.i >= OF.order.length) return;
  const b = OF.order[OF.i++],
    el = document.createElement('button');
  el.className = 'buddy';
  el.dataset.k = b.k;
  el.setAttribute('aria-label', b.name);
  el.style.left = b.x + '%';
  el.style.top = b.y + '%';
  el.style.width = b.w;
  el.style.zIndex = b.d;
  if (b.d < 30) el.style.opacity = 0.85;
  el.innerHTML = `<div class="from-${b.from || (b.x < 50 ? 'l' : 'r')}"><div class="idle" style="animation-delay:-${(OF.i * 0.7).toFixed(1)}s;animation-duration:${b.d < 30 ? 4.5 : 2.8}s"><svg viewBox="${b.vb}">${b.svg}</svg></div></div>`;
  $('#buddies').appendChild(el);
  if (!quiet) setTimeout(friendSound, 350);
  return el;
}
$('#buddies').addEventListener('pointerdown', e => {
  const el = e.target.closest('.buddy');
  if (!el) return;
  ac();
  const b = BUDDIES.find(x => x.k === el.dataset.k);
  if (!b) return;
  el.classList.remove('act');
  void el.offsetWidth;
  el.classList.add('act');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('act'), 1250);
  b.snd();
  logTap(b.name);
});

let grin = 0,
  openAmt = 1,
  shut = 0;
function drawMouth() {
  const g = grin,
    o = openAmt,
    hw = 26 + 50 * g,
    top = 184;
  let mu = top + 5 + 6 * g,
    ml = top + 10 + 22 * g + 20 * o;
  const m = (mu + ml) / 2;
  mu += (m - mu) * shut;
  ml += (m - ml) * shut;
  const L = [200 - hw, top],
    R = [200 + hw, top],
    U = [200, 2 * mu - top],
    D = [200, 2 * ml - top];
  const q = (t, P) => [
    (1 - t) ** 2 * L[0] + 2 * (1 - t) * t * P[0] + t * t * R[0],
    (1 - t) ** 2 * L[1] + 2 * (1 - t) * t * P[1] + t * t * R[1],
  ];
  const f = n => n.toFixed(1);
  let h = '';
  h += `<path d="M${f(L[0])},${f(L[1])} Q${f(U[0])},${f(U[1])} ${f(R[0])},${f(R[1])} Q${f(D[0])},${f(D[1])} ${f(L[0])},${f(L[1])}Z" fill="#5b1a2c" stroke="#12304a" stroke-width="3" stroke-linejoin="round"/>`;
  if (o > 0.3 && shut < 0.5)
    h += `<ellipse cx="200" cy="${f(ml - 7)}" rx="${f(hw * 0.45)}" ry="${f(5 + 3 * g)}" fill="#ff8a8a"/>`;
  const teeth = (n, P, dir, th) => {
    let r = '';
    const tw = ((1.5 * hw) / n) * 0.82;
    for (let i = 0; i < n; i++) {
      const [x, y] = q(0.1 + (0.8 * (i + 0.5)) / n, P);
      r += `<path d="M${f(x - tw / 2)},${f(y)} L${f(x + tw / 2)},${f(y)} L${f(x)},${f(y + dir * th)}Z"/>`;
    }
    return r;
  };
  const nt = 3 + Math.round(7 * g),
    th = 4 + 6 * g + 4 * Math.min(o, 1.5);
  h += `<g fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round">${teeth(nt, U, 1, th)}`;
  if (o > 0.3 || g > 0.5)
    h += teeth(o > 0.3 ? Math.max(2, nt - 1) : Math.round(2 + (g - 0.5) * 10), D, -1, th * 0.85);
  h += `</g><circle id="mouth" cx="200" cy="${f(m)}" r="4" fill="transparent"/>`;
  $('#mouthG').innerHTML = h;
}
let mouthOpen = true;
const setMouth = v => {
  mouthOpen = v;
  openAmt = v ? 1 : 0;
  drawMouth();
};
function approach(lv) {
  grin = lv;
  $('#sg').style.transform = `translateY(${f0(-35 + 48 * lv)}px) scale(${f0(0.42 + 0.5 * lv)})`;
  $('#sg').style.opacity = f0(0.72 + 0.28 * lv);
  shark.style.zIndex = Math.round(30 + 58 * lv);
  drawMouth();
}
const f0 = n => Math.round(n * 1000) / 1000;

const sg = $('#sg');
const pupils = [...document.querySelectorAll('.pupil')];
let lastLook = 0,
  eyesBusy = false;
function lookAt(x, y) {
  pupils.forEach(p => {
    const r = p.parentNode.firstElementChild.getBoundingClientRect();
    const dx = x - (r.left + r.width / 2),
      dy = y - (r.top + r.height / 2),
      d = Math.hypot(dx, dy) || 1,
      k = Math.min(1, d / 90) * 6.5;
    p.style.transform = `translate(${f0((dx / d) * k)}px,${f0((dy / d) * k)}px)`;
  });
}
const lookHome = () => pupils.forEach(p => (p.style.transform = ''));
const lookEl = el => {
  if (!el) return;
  const r = el.getBoundingClientRect();
  lookAt(r.left + r.width / 2, r.top + r.height / 2);
};
function blink(twice) {
  if (eyesBusy) return;
  sg.classList.add('blink');
  setTimeout(() => sg.classList.remove('blink'), 130);
  if (twice)
    setTimeout(() => {
      sg.classList.add('blink');
      setTimeout(() => sg.classList.remove('blink'), 130);
    }, 260);
}
function blinkLoop() {
  blink(Math.random() < 0.25);
  setTimeout(blinkLoop, 2200 + Math.random() * 3500);
}
function joy(ms) {
  sg.classList.add('joyful');
  setTimeout(() => sg.classList.remove('joyful'), ms);
}
function idleEyes() {
  if (!eyesBusy && Date.now() - lastLook > 2600) {
    const r = Math.random();
    if (r < 0.3) lookHome();
    else if (r < 0.55) lookEl($('#mute'));
    else if (r < 0.8 && tiles.children.length)
      lookEl(tiles.children[Math.floor(Math.random() * tiles.children.length)]);
    else {
      const w = innerWidth;
      let i = 0;
      const sweep = () => {
        lookAt(i % 2 ? w : 0, innerHeight * 0.35);
        if (++i < 3) setTimeout(sweep, 380);
        else setTimeout(lookHome, 380);
      };
      sweep();
    }
  }
  setTimeout(idleEyes, 1300 + Math.random() * 1200);
}
$('#app').addEventListener('pointerdown', e => {
  if (eyesBusy) return;
  lastLook = Date.now();
  lookAt(e.clientX, e.clientY);
});
$('#app').addEventListener('pointermove', e => {
  if (eyesBusy || (e.pointerType === 'touch' && !e.pressure)) return;
  lastLook = Date.now();
  lookAt(e.clientX, e.clientY);
});
// Original slow waltz in F, 3/4: oom-pah-pah under a floaty lead with echo.
const SEA_WALTZ = {
  bpm: 92,
  beats: 3,
  vol: 0.13,
  echo: 0.33,
  lowpass: 2400,
  chords: {
    F: [41, 57, 60, 65],
    Gm7: [43, 58, 62, 65],
    C7: [36, 58, 60, 64],
    Am: [45, 57, 60, 64],
    Dm: [38, 57, 62, 65],
    G7: [43, 59, 62, 65],
    F7: [41, 57, 63, 65],
    Bb: [46, 58, 62, 65],
    Bbm: [46, 58, 61, 65],
  },
  bars: [
    [
      'F',
      [
        [69, 2],
        [72, 1],
      ],
    ],
    ['F', [[77, 3]]],
    [
      'Gm7',
      [
        [74, 2],
        [70, 1],
      ],
    ],
    [
      'C7',
      [
        [72, 1],
        [70, 1],
        [67, 1],
      ],
    ],
    [
      'Am',
      [
        [69, 2],
        [76, 1],
      ],
    ],
    [
      'Dm',
      [
        [74, 2],
        [77, 1],
      ],
    ],
    [
      'G7',
      [
        [77, 1],
        [76, 1],
        [74, 1],
      ],
    ],
    ['C7', [[72, 3]]],
    [
      'F',
      [
        [69, 2],
        [72, 1],
      ],
    ],
    [
      'F7',
      [
        [75, 2],
        [72, 1],
      ],
    ],
    [
      'Bb',
      [
        [74, 2],
        [77, 1],
      ],
    ],
    ['Bbm', [[73, 3]]],
    [
      'F',
      [
        [72, 2],
        [69, 1],
      ],
    ],
    [
      'Gm7',
      [
        [74, 2],
        [70, 1],
      ],
    ],
    [
      'C7',
      [
        [67, 2],
        [64, 1],
      ],
    ],
    ['F', [[65, 3]]],
  ],
};
// a snack drifts down through the water and the shark opens wide for it
function seaSnack(done) {
  whenCardsClear(() => {
    const [mx, my] = ocMid($('#mouth')),
      w = Math.max(56, Math.min(96, innerWidth * 0.075)),
      side = Math.random() < 0.5 ? -1 : 1,
      d = document.createElement('div'),
      t0 = performance.now(),
      sr = sceneEl.getBoundingClientRect();
    d.className = 'ocSnack';
    d.innerHTML = `<svg viewBox="0 0 100 100">${nextFood()[1]}</svg>`;
    d.style.width = w + 'px';
    d.style.transform = 'translate(-300px,-300px)';
    ocFxEl.appendChild(d);
    openAmt = 1.45;
    drawMouth();
    sweep(900, 420, 0.7, 'sine', 0.09);
    const step = now => {
      const k = Math.min(1, (now - t0) / 850);
      if (k >= 1 || !d.isConnected) {
        d.remove();
        return done();
      }
      const e = k * k * (3 - 2 * k),
        x = mx + side * (1 - e) * w * 1.3 + Math.sin(k * 9) * w * 0.12 * (1 - k),
        y = -w + (my + w) * e,
        s = k > 0.8 ? 1 - (k - 0.8) * 2.5 : 1;
      d.style.transform = `translate(${x - w / 2}px,${y - w / 2}px) rotate(${side * (1 - e) * 40}deg) scale(${s})`;
      lookAt(x + sr.left, y + sr.top);
      lastLook = Date.now();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
function chomp() {
  sfxEat();
  let n = 0;
  setMouth(false);
  setTimeout(lookHome, 200);
  const iv = setInterval(() => {
    openAmt = n % 2 === 0 ? 0.5 : 0;
    drawMouth();
    if (++n >= 10) {
      clearInterval(iv);
      setMouth(false);
    }
  }, 85);
  setTimeout(() => {
    joy(1000);
    shark.classList.add('happy');
    approach(GAME.good() / GAME.goal(8));
    if (GAME.lastWasCorrect()) addBuddy();
  }, 900);
  setTimeout(() => shark.classList.remove('happy'), 2000);
}

function poof(cx, cy, size) {
  const sr = sceneEl.getBoundingClientRect();
  for (let i = 0; i < 11; i++) {
    const a = Math.random() * Math.PI * 2,
      r = Math.random() * size * 0.32,
      d = size * (0.35 + Math.random() * 0.35);
    const p = document.createElement('div');
    p.className = 'puff';
    Object.assign(p.style, {
      left: cx - sr.left + Math.cos(a) * r - d / 2 + 'px',
      top: cy - sr.top + Math.sin(a) * r - d / 2 + 'px',
      width: d + 'px',
      height: d + 'px',
      animationDelay: i * 18 + 'ms',
    });
    sceneEl.appendChild(p);
    setTimeout(() => p.remove(), 1200);
  }
  noiseBurst(0.35, 0.22);
  sweep(520, 140, 0.3, 'sine', 0.12);
}
function ninjaIn() {
  setMouth(false);
  $('#band').style.display = '';
  sweep(1300, 2600, 0.22, 'triangle', 0.09);
  setTimeout(() => {
    sg.classList.add('wink');
    setTimeout(() => sg.classList.remove('wink'), 320);
  }, 180);
  setTimeout(() => {
    const r = sg.getBoundingClientRect();
    poof(r.left + r.width / 2, r.top + r.height * 0.55, Math.max(r.width, r.height) * 0.9);
    shark.style.visibility = 'hidden';
  }, 750);
  setTimeout(() => {
    noiseBurst(0.45, 0.07);
    sweep(200, 900, 0.4, 'sine', 0.05);
  }, 1150);
  setTimeout(() => {
    sg.style.transition = 'none';
    sg.style.transform = 'translateY(35px) scale(2)';
    void sg.getBoundingClientRect();
    shark.style.visibility = '';
    const sr = sceneEl.getBoundingClientRect();
    poof(sr.left + sr.width / 2, sr.top + sr.height * 0.55, Math.min(sr.width, sr.height) * 0.95);
    tone(90, 0, 0.3, 'sine', 0.45, 45);
    shark.classList.add('happy');
    setTimeout(() => shark.classList.remove('happy'), 1200);
  }, 1550);
  setTimeout(() => chompIn(true), 2150);
}
function bite(mode) {
  app.classList.add('biting');
  eyesBusy = true;
  lookHome();
  sg.classList.remove('joyful', 'blink');
  grin = 1;
  shut = 0;
  shark.style.zIndex = 90;
  sg.style.opacity = 1;
  if (mode === 'ninja') return ninjaIn();
  if (mode !== 'hi') return chompIn(false);
  setMouth(false);
  sg.style.transition = 'transform 1s cubic-bezier(.3,.9,.4,1)';
  sg.style.transform = 'translateY(35px) scale(2)';
  sweep(180, 420, 0.8, 'sine', 0.05);
  setTimeout(() => {
    $('#hiBub').style.display = '';
    sg.classList.add('waving');
    shark.classList.add('happy');
    speak('hi!', 1.5);
    setTimeout(() => shark.classList.remove('happy'), 1200);
  }, 1400);
  setTimeout(() => {
    $('#hiBub').style.display = 'none';
    sg.classList.remove('waving');
    chompIn(true);
  }, 3000);
}
function chompIn(close) {
  sg.classList.add('wide');
  const o0 = openAmt;
  tween(400, k => {
    openAmt = o0 + (1.6 - o0) * k;
    drawMouth();
  });
  tone(110, 0, 0.9, 'sawtooth', 0.06, 70);
  let z = 450;
  if (!close) {
    sg.style.transition = 'transform .55s cubic-bezier(.5,0,.7,1)';
    sg.style.transform = 'translateY(-25px) scale(1.5)';
    z = 600;
  }
  setTimeout(() => {
    sg.style.transition = 'transform .5s cubic-bezier(.6,0,.9,.7)';
    sg.style.transform = 'translateY(-19px) scale(16)';
  }, z);
  setTimeout(
    () =>
      tween(
        170,
        k => {
          shut = k * k;
          drawMouth();
        },
        () => {
          noiseBurst(0.12, 0.35);
          tone(140, 0, 0.1, 'square', 0.2, 60);
          tone(120, 0.12, 0.12, 'square', 0.2, 50);
          noiseBurst(0.15, 0.3, 0.12);
          $('#blackout').hidden = false;
          setTimeout(() => {
            $('#staticWrap').hidden = false;
            drawNoise();
            noiseBurst(1.6, 0.06, 0);
          }, 300);
        }
      ),
    z + 600
  );
}
function resetBite() {
  cancelAnimationFrame(noiseRaf);
  noiseRaf = null;
  app.classList.remove('biting');
  sg.classList.remove('wide');
  eyesBusy = false;
  shut = 0;
  openAmt = 1;
  $('#hiBub').style.display = 'none';
  sg.classList.remove('waving', 'wink');
  sg.style.opacity = '';
  $('#band').style.display = 'none';
  shark.style.visibility = '';
  sceneEl.querySelectorAll('.puff').forEach(p => p.remove());
  $('#blackout').hidden = true;
  $('#staticWrap').hidden = true;
  sg.style.transition = 'none';
  sg.style.transform = 'translateY(-35px) scale(.42)';
  void sg.getBoundingClientRect();
  sg.style.transition = '';
}

// ================= play time in the ocean =================
// Between trials: tap the water and a snack drops, and the shark swims over to eat it. The shark can be
// tickled, bubbles pop, the treasure chest opens, and each friend does a trick that crosses the screen.
// None of it runs during a trial: ocLive() is false then, and ocHome() clears whatever is still about.
const OC = { on: false, x: 0, y: 0, snacks: [], raf: 0, last: 0, tick: 0, watch: 0, notes: 0, timers: [] };
const ocFxEl = $('#ocFx'),
  ocChest = $('#ocChest');
const ocLive = () => theme === 'ocean' && GAME.playTime();
const ocAt = (ms, fn) => OC.timers.push(setTimeout(fn, ms));
// once something is about, watch for the trial starting and clear it all away at that moment
function ocWatch() {
  if (OC.watch) return;
  OC.watch = setInterval(() => {
    if (ocLive()) return;
    ocClear();
  }, 60);
}
function ocClear() {
  clearInterval(OC.watch);
  OC.watch = 0;
  OC.timers.forEach(clearTimeout);
  OC.timers = [];
  ocFxEl.innerHTML = '';
  if (OC.snacks.length) {
    OC.snacks = [];
    clearInterval(OC.tick);
    setMouth(true);
  }
  ocChest.classList.remove('open');
  document.querySelectorAll('.buddy').forEach(b => {
    if (b._go) b._go.finish();
    b._go = null;
  });
}
const OC_SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];
const ocNote = () => tone(OC_SCALE[OC.notes++ % 8], 0, 0.16, 'sine', 0.14);
// a drawing that flies about: keys are [dx, dy, scale, turn, opacity, offset] from (x, y), in px of the scene
function ocFly(html, x, y, w, ms, keys, easing) {
  if (ocFxEl.childElementCount > 60) return;
  ocWatch();
  const d = document.createElement('div');
  d.innerHTML = html;
  d.style.width = w + 'px';
  ocFxEl.appendChild(d);
  const h = d.offsetHeight;
  d.animate(
    keys.map(([dx, dy, s, r, o, offset]) => ({
      transform: `translate(${x + dx - w / 2}px,${y + dy - h / 2}px) rotate(${r || 0}deg) scale(${s})`,
      opacity: o === undefined ? 1 : o,
      ...(offset === undefined ? {} : { offset }),
    })),
    { duration: ms, easing: easing || 'ease-out', fill: 'both' }
  ).onfinish = () => d.remove();
}
const ocPt = e => {
  const r = sceneEl.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
};
const ocMid = el => {
  const r = el.getBoundingClientRect(),
    s = sceneEl.getBoundingClientRect();
  return [r.left + r.width / 2 - s.left, r.top + r.height / 2 - s.top, r.width];
};
const OC_BUB = `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".75" stroke-width="2.5"/><path d="M10 16Q12 9 19 8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
const OC_COIN = `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#e9a92c"/><circle cx="19" cy="19" r="16" fill="#ffd23f"/><path d="M19 9l3 6.5 7 .8-5.2 4.8 1.4 7-6.2-3.5-6.2 3.5 1.4-7L9 16.3l7-.8z" fill="#f0b429"/></svg>`;
const OC_FISH = c =>
  `<svg viewBox="0 0 60 36"><path d="M42 18L58 6V30Z" fill="${c}"/><ellipse cx="26" cy="18" rx="22" ry="14" fill="${c}"/><circle cx="15" cy="14" r="5" fill="#fff"/><circle cx="14" cy="14" r="2.5" fill="#12304a"/></svg>`;
const OC_STAR = c =>
  `<svg viewBox="0 0 100 100"><polygon points="${ring(50, 54, 5, 44, 20, -Math.PI / 2)}" fill="${c}" stroke="${c}" stroke-width="8" stroke-linejoin="round"/></svg>`;
const OC_COL = ['#ff7b9c', '#ffd23f', '#8fe9f5', '#ff9f5a', '#b98cf5'];
function ocBubbles(x, y, n, wide) {
  for (let i = 0; i < n; i++) {
    const dx = (Math.random() - 0.5) * (wide || 60);
    ocFly(OC_BUB, x, y, 12 + Math.random() * 22, 900 + Math.random() * 900, [
      [0, 0, 0.3],
      [dx, -50 - Math.random() * 40, 1, 0, 1, 0.3],
      [dx * 1.4, -170 - Math.random() * 120, 1.1, 0, 0],
    ]);
  }
}
function ocBurst(art, x, y, n, w, far) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4,
      d = far * (0.6 + Math.random() * 0.5);
    ocFly(typeof art === 'function' ? art(i) : art, x, y, w, 900 + Math.random() * 300, [
      [0, 0, 0.3],
      [Math.cos(a) * d, Math.sin(a) * d, 1, 160, 1, 0.55],
      [Math.cos(a) * d * 1.1, Math.sin(a) * d * 1.1 + 40, 0.5, 260, 0],
    ]);
  }
}

// ---------- feeding: the shark goes to the nearest snack ----------
function ocDrop(x, y) {
  if (OC.snacks.length >= 6) return;
  const d = document.createElement('div'),
    w = Math.max(46, Math.min(78, innerWidth * 0.06));
  d.className = 'ocSnack';
  d.innerHTML = `<svg viewBox="0 0 100 100">${nextFood()[1]}</svg>`;
  d.style.width = w + 'px';
  ocFxEl.appendChild(d);
  OC.snacks.push({ el: d, x, y, w, t: 0, r: Math.random() * 40 - 20 });
  ocBubbles(x, y, 3);
  sweep(700, 300, 0.18, 'sine', 0.12);
  ocRun();
}
function ocRun() {
  if (OC.raf) return;
  OC.last = performance.now();
  OC.raf = requestAnimationFrame(ocFrame);
}
function ocEat(s) {
  OC.snacks.splice(OC.snacks.indexOf(s), 1);
  s.el.remove();
  crunch(0);
  ocNote();
  ocBurst(`<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#ffd9a0"/></svg>`, s.x, s.y, 6, 10, 46);
  clearInterval(OC.tick);
  let n = 0;
  OC.tick = setInterval(() => {
    openAmt = n % 2 ? 0.7 : 0;
    drawMouth();
    if (++n < 5) return;
    clearInterval(OC.tick);
    setMouth(false);
    if (!OC.snacks.length) joy(700);
  }, 80);
}
function ocFrame(now) {
  const dt = Math.min(0.05, (now - OC.last) / 1000),
    live = ocLive();
  OC.last = now;
  OC.raf = 0;
  const H = sceneEl.clientHeight,
    W = sceneEl.clientWidth;
  OC.snacks.forEach(s => {
    s.t += dt;
    s.y = Math.min(H * 0.9, s.y + 60 * dt);
    s.el.style.transform = `translate(${s.x - s.w / 2}px,${s.y - s.w / 2}px) rotate(${s.r + Math.sin(s.t * 3) * 10}deg) scale(${Math.min(1, s.t * 5)})`;
  });
  let tx = 0,
    ty = 0;
  if (OC.snacks.length) {
    const [mx, my] = ocMid($('#mouth')),
      far = s => Math.hypot(s.x - mx, s.y - my),
      s = OC.snacks.reduce((a, b) => (far(b) < far(a) ? b : a));
    tx = Math.max(-W * 0.45, Math.min(W * 0.45, OC.x + s.x - mx));
    ty = Math.max(-H * 0.32, Math.min(H * 0.5, OC.y + s.y - my));
    lookAt(s.x + sceneEl.getBoundingClientRect().left, s.y + sceneEl.getBoundingClientRect().top);
    lastLook = Date.now();
    const near = far(s) < Math.max(24, sg.getBoundingClientRect().width * 0.09);
    if (!mouthOpen && far(s) < W * 0.25) {
      openAmt = 1.3;
      mouthOpen = true;
      drawMouth();
    }
    if (near) {
      mouthOpen = false;
      ocEat(s);
    }
  }
  const k = 1 - Math.exp(-dt * (live ? 5 : 7));
  OC.x += (tx - OC.x) * k;
  OC.y += (ty - OC.y) * k;
  const home = !OC.snacks.length && Math.hypot(OC.x, OC.y) < 0.6;
  if (home) OC.x = OC.y = 0;
  shark.style.translate = home ? '' : `${OC.x.toFixed(1)}px ${OC.y.toFixed(1)}px`;
  if (!home) OC.raf = requestAnimationFrame(ocFrame);
}
// tidy up: a new game, another channel, or the ending
function ocHome() {
  cancelAnimationFrame(OC.raf);
  clearInterval(OC.tick);
  ocClear();
  Object.assign(OC, { x: 0, y: 0, raf: 0 });
  shark.style.translate = '';
}

// ---------- tickling the shark: three different things, in turn ----------
function ocTickle(x, y) {
  const k = (OC.tk = ((OC.tk === undefined ? -1 : OC.tk) + 1) % 3);
  logTap('shark');
  if (k === 0) {
    [880, 988, 1175, 988, 1175, 1319].forEach((f, i) => tone(f, i * 0.08, 0.09, 'sine', 0.14));
    joy(900);
    shark.animate([0, -5, 5, -5, 5, -3, 0].map(r => ({ rotate: r + 'deg' })), { duration: 650 });
  } else if (k === 1) {
    sweep(300, 1200, 0.6, 'sine', 0.14);
    shark.animate([{ rotate: '0deg' }, { rotate: '360deg' }], {
      duration: 850,
      easing: 'cubic-bezier(.4,0,.2,1.2)',
    });
    ocBubbles(x, y, 8, 240);
  } else {
    // blows one enormous bubble
    const [mx, my, w] = [...ocMid($('#mouth')).slice(0, 2), sg.getBoundingClientRect().width];
    sweep(160, 620, 0.7, 'sine', 0.16);
    ocFly(OC_BUB, mx, my, w * 0.6, 1900, [
      [0, 0, 0.05],
      [0, 10, 0.8, 0, 1, 0.35],
      [30, -w * 0.5, 1, 6, 1, 0.8],
      [40, -w * 0.7, 1.25, 8, 0],
    ]);
    ocAt(1650, () => {
      tone(1200, 0, 0.06, 'square', 0.1, 300);
      ocBurst(OC_BUB, mx + 35, my - w * 0.6, 9, 18, w * 0.4);
    });
  }
}

// ---------- what each friend does in play time (as well as its little animation) ----------
const OC_TRICK = {
  jelly(el, x, y) {
    ocBurst(i => `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="${['#8fe9f5', '#f7a8ff'][i % 2]}"/></svg>`, x, y, 14, 16, 190);
    el._go = el.animate([{ translate: '0 0' }, { translate: '0 -16vh' }, { translate: '0 0' }], {
      duration: 1500,
      easing: 'ease-in-out',
    });
  },
  // full steam ahead: off one side and back in from the other
  sub(el, x, y) {
    const W = sceneEl.clientWidth;
    for (let i = 0; i < 6; i++) ocAt(i * 110, () => ocBubbles(x - i * 60, y, 2, 40));
    el._go = el.animate(
      [
        { translate: '0 0' },
        { translate: '20px 0', offset: 0.12 },
        { translate: `${-W * 1.1}px 0`, offset: 0.55, easing: 'step-end' },
        { translate: `${W * 0.5}px 0`, offset: 0.56, easing: 'ease-out' },
        { translate: '0 0' },
      ],
      { duration: 2600, easing: 'ease-in' }
    );
  },
  // up the spout come fish, and down they rain
  whale(el, x, y, w) {
    for (let i = 0; i < 9; i++)
      ocAt(200 + i * 90, () => {
        const dx = (Math.random() - 0.3) * sceneEl.clientWidth * 0.7;
        tone(500 + i * 70, 0, 0.08, 'sine', 0.1);
        ocFly(OC_FISH(OC_COL[i % 5]), x - w * 0.2, y - w * 0.2, 46, 1700, [
          [0, 0, 0.3, 90],
          [dx * 0.5, -90, 1, 60, 1, 0.3],
          [dx, sceneEl.clientHeight * 0.7, 1, -60, 1, 0.9],
          [dx, sceneEl.clientHeight * 0.75, 1, -60, 0],
        ]);
      });
  },
  // blows up like a balloon, lets go, and whizzes about
  puffer(el) {
    const W = sceneEl.clientWidth,
      H = sceneEl.clientHeight,
      at = [[0.3, -0.35, 200], [0.62, 0.05, 420], [0.35, 0.12, 600], [0.1, -0.4, 800], [0.55, -0.45, 980]];
    noiseBurst(1.3, 0.08, 0.7);
    el._go = el.animate(
      [
        { translate: '0 0', scale: 1, rotate: '0deg' },
        { translate: '0 0', scale: 2, rotate: '0deg', offset: 0.28 },
        ...at.map(([x, y, r], i) => ({
          translate: `${x * W}px ${y * H}px`,
          scale: 1.8 - i * 0.2,
          rotate: r + 'deg',
          offset: 0.38 + i * 0.11,
        })),
        { translate: '0 0', scale: 1, rotate: '1080deg' },
      ],
      { duration: 2800 }
    );
  },
  octo(el, x, y, w) {
    [0, 1, 2, 3, 4].forEach(i =>
      ocAt(i * 160, () => {
        const c = OC_COL[i];
        ocFly(`<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="${c}"/><path d="M4 14Q20 24 36 14" stroke="#fff" stroke-width="5" fill="none"/></svg>`, x, y - w * 0.3, w * 0.36, 1700, [
          [-w * 0.4, 0, 0.6],
          [0, -w * 1.5, 1, 180, 1, 0.25],
          [w * 0.4, 0, 1, 360, 1, 0.5],
          [0, -w * 1.9, 1, 540, 1, 0.75],
          [-w * 0.4, 0, 0.4, 720, 0],
        ], 'linear');
      })
    );
  },
  crab(el) {
    const W = sceneEl.clientWidth;
    el._go = el.animate(
      [
        { translate: '0 0' },
        { translate: `${-W * 0.3}px 0`, offset: 0.4 },
        { translate: `${-W * 0.3}px -40px`, offset: 0.5 },
        { translate: `${-W * 0.3}px 0`, offset: 0.6 },
        { translate: '0 0' },
      ],
      { duration: 2200 }
    );
    [0.9, 1, 1.1].forEach(t => tone(1700, t, 0.03, 'square', 0.1));
  },
  duck(el, x, y, w) {
    const svg = `<svg viewBox="0 0 100 90">${BUDDIES.find(b => b.k === 'duck').svg}</svg>`;
    [0, 1, 2, 3, 4].forEach(i =>
      ocAt(i * 220, () => {
        sweep(1500 + i * 150, 900 + i * 100, 0.12, 'sine', 0.16);
        const s = i % 2 ? 1 : -1;
        ocFly(svg, x, y + sceneEl.clientHeight * 0.75, w * (0.6 + (i % 3) * 0.2), 2300, [
          [s * i * 60, 40, 0.8, 0, 0],
          [s * i * 70 + 20, -sceneEl.clientHeight * 0.35, 1, 14, 1, 0.5],
          [s * i * 60, -sceneEl.clientHeight * 0.95, 1, -14, 1, 0.95],
          [s * i * 60, -sceneEl.clientHeight, 1, 0, 0],
        ], 'linear');
      })
    );
  },
  star(el, x, y) {
    ocBurst(i => OC_STAR(OC_COL[i % 5]), x, y, 14, 44, Math.min(420, sceneEl.clientWidth * 0.35));
  },
};
$('#buddies').addEventListener('pointerdown', e => {
  const el = e.target.closest('.buddy');
  if (!el || !ocLive() || Date.now() - (el._trick || 0) < 1500) return;
  el._trick = Date.now();
  ocWatch();
  const [x, y, w] = ocMid(el);
  OC_TRICK[el.dataset.k](el, x, y, w);
});
ocChest.addEventListener('pointerdown', () => {
  if (!ocLive()) return;
  logTap('treasure chest');
  ocWatch();
  const [x, y, w] = ocMid(ocChest);
  ocChest.classList.add('open');
  clearTimeout(ocChest._t);
  ocChest._t = setTimeout(() => ocChest.classList.remove('open'), 1600);
  [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.07, 0.25, 'triangle', 0.12));
  for (let i = 0; i < 9; i++) {
    const dx = (Math.random() - 0.5) * w * 3.6;
    ocFly(OC_COIN, x, y - w * 0.1, w * 0.26, 1300 + Math.random() * 400, [
      [0, 0, 0.4],
      [dx * 0.6, -w * (1.2 + Math.random()), 1, 200, 1, 0.4],
      [dx, w * 0.3, 1, 500, 1, 0.9],
      [dx, w * 0.35, 0.6, 520, 0],
    ]);
  }
  ocBubbles(x, y, 5, w);
});
sceneEl.addEventListener('pointerdown', e => {
  if (!ocLive() || e.target.closest('button,.chest')) return;
  ac();
  const [x, y] = ocPt(e);
  // a bubble under the finger pops
  const near = [...document.querySelectorAll('#bubbles .bub')].find(b => {
    const [bx, by, bw] = ocMid(b);
    return Math.hypot(bx - x, by - y) < bw / 2 + 22;
  });
  if (near) {
    const [bx, by] = ocMid(near);
    tone(900 + Math.random() * 600, 0, 0.06, 'sine', 0.2, 300);
    ocBurst(OC_BUB, bx, by, 8, 12, 60);
    near.style.visibility = 'hidden';
    setTimeout(() => (near.style.visibility = ''), 2500);
    logTap('bubble');
    return;
  }
  const b = sg.getBoundingClientRect(),
    s = sceneEl.getBoundingClientRect(),
    cx = b.left + b.width / 2 - s.left,
    cy = b.top + b.height * 0.55 - s.top;
  if (((x - cx) / (b.width * 0.32)) ** 2 + ((y - cy) / (b.height * 0.42)) ** 2 < 1) return ocTickle(x, y);
  logTap('snack');
  ocDrop(x, y);
});

registerChannel('ocean', {
  name: 'Ocean',
  thumb: `<defs><linearGradient id="tO" x2="0" y2="1"><stop offset="0" stop-color="#3cc0e0"/><stop offset="1" stop-color="#0d4f7c"/></linearGradient></defs><rect width="160" height="100" fill="url(#tO)"/><path d="M0 88Q80 78 160 88V100H0Z" fill="#f4d79e"/><circle cx="24" cy="26" r="4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/><circle cx="134" cy="40" r="5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/><path d="M80 14L94 32H66Z" fill="#7fa6bf"/><ellipse cx="80" cy="52" rx="38" ry="28" fill="#8fb3c9"/><ellipse cx="80" cy="62" rx="25" ry="15" fill="#fff"/><circle cx="68" cy="45" r="5" fill="#12304a"/><circle cx="92" cy="45" r="5" fill="#12304a"/><circle cx="69.5" cy="43.5" r="1.7" fill="#fff"/><circle cx="93.5" cy="43.5" r="1.7" fill="#fff"/><path d="M64 58Q80 74 96 58Z" fill="#12304a"/><path d="M68 59l3 5 3-5zM78 60l2 5 3-5zM87 59l3 5 3-5z" fill="#fff"/>`,
  label: 'Shark cam 1',
  lead: 'Listen carefully and help the shark!',
  win: 'Crunch! The shark ate the camera!',
  soso: 'Yum! All full',
  again: 'New camera',
  endings: [
    ['plain', 'Bite'],
    ['hi', '"Hi!"'],
    ['ninja', 'Ninja'],
  ],
  init() {
    $('#bubbles').innerHTML = Array.from({ length: 12 }, (_, i) => {
      const s = 8 + ((i * 37) % 22);
      return `<span class="bub" style="left:${(i * 83) % 100}%;width:${s}px;height:${s}px;animation-duration:${7 + ((i * 13) % 9)}s;animation-delay:-${(i * 29) % 11}s"></span>`;
    }).join('');
    approach(0);
    setMouth(true);
    setTimeout(blinkLoop, 1500);
    setTimeout(idleEyes, 2000);
  },
  newGame() {
    OF.order = shuffle(BUDDIES);
    OF.i = 0;
  },
  reset() {
    ocHome();
    $('#buddies').innerHTML = '';
    resetBite();
    approach(0);
  },
  sync() {
    approach(GAME.good() / GAME.goal(8));
    let added = 0;
    while ($('#buddies').children.length < GAME.good() && OF.i < OF.order.length) {
      addBuddy(true);
      added++;
    }
    if (added) setTimeout(friendSound, 350);
  },
  reward() {
    seaSnack(chomp);
    return 2900;
  },
  music() {
    return playSong(SEA_WALTZ);
  },
  pickEnding(perfect) {
    if (!perfect) return '';
    const r = Math.random();
    return r < 0.15 ? 'ninja' : r < 0.45 ? 'hi' : 'plain';
  },
  finish(perfect, mode) {
    ocHome();
    if (perfect) {
      bite(mode);
      return mode === 'hi' ? 5300 : mode === 'ninja' ? 4600 : 3000;
    }
    setMouth(false);
    joy(1500);
    shark.classList.add('happy');
    setTimeout(() => shark.classList.remove('happy'), 1200);
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.3, 'triangle', 0.16));
    return 900;
  },
});
