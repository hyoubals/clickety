// ================= racing channel =================
const CAR_BODY =
  '<path d="M14 70Q16 56 40 56L118 54Q148 30 196 32L214 52L282 60Q312 66 314 84L312 92H16Q10 84 14 70Z"';
const wheel = x =>
  `<g class="wheel"><circle cx="${x}" cy="94" r="22" fill="#1d1d26"/><circle cx="${x}" cy="94" r="11" fill="#cfd6e0"/><path d="M${x - 9} 94H${x + 9}M${x} 85V103" stroke="#8a93a3" stroke-width="3"/></g>`;
function carSVG(o) {
  const driver = o.hero
    ? `<path class="scarf" d="M156 44C132 40 118 52 96 46C108 56 128 58 156 52Z" fill="#e63946"/><circle cx="170" cy="31" r="25" fill="#f4f6fb"/><path d="M190 46a25 25 0 0 1-42-2a25 22 0 0 0 42 2z" fill="#d3dbe6"/><ellipse cx="182" cy="36" rx="14.5" ry="14" fill="#ffd23f"/><path d="M147 30Q166 0 192 14" stroke="#e63946" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M184 12L202 17L198 23L183 19Z" fill="#1e7be0"/><ellipse cx="156" cy="20" rx="5" ry="8" fill="#fff" transform="rotate(-35 156 20)"/><rect x="154" y="27" width="40" height="8" rx="4" fill="#33334a"/><circle cx="178" cy="31" r="7.5" fill="#fff" stroke="#33334a" stroke-width="3"/><circle cx="192" cy="31" r="6.5" fill="#fff" stroke="#33334a" stroke-width="3"/><circle cx="180.5" cy="31.5" r="3.6" fill="#12304a"/><circle cx="194" cy="31.5" r="3.1" fill="#12304a"/><circle cx="181.6" cy="30.2" r="1.2" fill="#fff"/><path d="M180 42q6 5 12 0" stroke="#12304a" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
    : `<circle cx="172" cy="34" r="19" fill="${o.helmet}"/><path d="M174 28H190Q192 38 184 40H174Z" fill="#1d1d26"/>`;
  return `<svg viewBox="0 0 330 130"><ellipse cx="166" cy="118" rx="150" ry="8" fill="rgba(0,0,0,.28)"/><g class="flame"><path d="M14 74L-30 66L-12 80L-38 86L14 86Z" fill="#ff9f3a"/><path d="M14 77L-14 74L-2 81L-18 84L14 84Z" fill="#ffe66b"/></g><g class="chassis"><path d="M18 40H60L66 56H26Z" fill="${o.wing}"/><rect x="40" y="54" width="6" height="12" fill="#33334a"/><rect x="2" y="76" width="14" height="7" rx="2" fill="#9aa3ad"/>${CAR_BODY} fill="${o.body}"/><path d="M22 76H300" stroke="${o.stripe}" stroke-width="8"/><path d="M196 34L212 52H160Q172 36 196 34Z" fill="#9fe3ff" opacity=".8"/><ellipse cx="176" cy="54" rx="26" ry="6" fill="#10223a"/>${driver}<circle cx="96" cy="78" r="15" fill="#fff" stroke="${o.stripe}" stroke-width="3"/><text x="96" y="85" text-anchor="middle" font-family="Fredoka,ui-rounded,system-ui,sans-serif" font-weight="700" font-size="20" fill="#12304a">${o.num}</text><circle cx="306" cy="78" r="5" fill="#fff6c2"/></g>${wheel(72)}${wheel(258)}</svg>`;
}
const HERO_CAR = carSVG({ hero: 1, body: '#1e7be0', stripe: '#fff', wing: '#ffd23f', num: 1 });
const RIVALS = [
  ['#e63946', '#ffd23f', '#33334a'],
  ['#2a9d5c', '#fff', '#ffd23f'],
  ['#8f4fd6', '#ffd23f', '#fff'],
  ['#ff8a1f', '#12304a', '#12304a'],
  ['#d6336c', '#fff', '#33334a'],
  ['#14a3a3', '#ffd23f', '#fff'],
  ['#6b6b80', '#ff6b5b', '#ffd23f'],
  ['#c9a100', '#12304a', '#33334a'],
  ['#b8402f', '#fff', '#ffd23f'],
];
const heroEl = $('#hero'),
  rivalEl = $('#rival'),
  posEl = $('#rwPos');
heroEl.innerHTML = HERO_CAR;
const racePos = () => (GAME.playing() ? Math.max(1, GAME.goal() + 1 - GAME.good()) : S.perGame + 1);
function showRival(i, enter) {
  const c = RIVALS[i % RIVALS.length];
  rivalEl.dataset.i = i;
  rivalEl.innerHTML = carSVG({ body: c[0], stripe: c[1], helmet: c[2], wing: c[2], num: i + 2 });
  rivalEl.style.visibility = '';
  if (enter) {
    rivalEl.style.transition = 'none';
    rivalEl.style.transform = 'translateX(70vw)';
    void rivalEl.offsetWidth;
    rivalEl.style.transition = 'transform .9s cubic-bezier(.2,.8,.3,1)';
    rivalEl.style.transform = 'translateX(0)';
  } else {
    rivalEl.style.transition = 'none';
    rivalEl.style.transform = 'translateX(0)';
  }
}
// the sun slowly sets over the game: 0 = afternoon, 1 = sunset (sky blends, sun sinks behind the mountains)
function raceSky(p) {
  $('#raceWorld').style.setProperty('--sd', Math.max(0, Math.min(1, p)));
}
const raceProg = () => (GAME.playing() ? GAME.good() / GAME.goal(8) : 0);
function setPos(pop) {
  posEl.textContent = 'P' + racePos();
  if (pop) {
    posEl.classList.remove('pop');
    void posEl.offsetWidth;
    posEl.classList.add('pop');
  }
}
function raceReset() {
  driveStop(true);
  raceStand();
  heroEl.style.transition = 'none';
  heroEl.style.transform = '';
  heroEl.classList.remove('boost');
  finishStop();
  heroEl.style.zIndex = '';
  $('#outrun').classList.remove('show');
  $('#rwFlash').classList.remove('on');
  stopOutrun();
  $('#rwSpeed').classList.remove('on');
  document.querySelectorAll('.raceBub,.confetti,.ooh,.honkTxt').forEach(x => x.remove());
  showRival(0, false);
  setPos(false);
  raceSky(0);
}
function raceSync() {
  driveStop(true);
  raceStand();
  raceSky(raceProg());
  if (!GAME.playing()) return;
  setPos(false);
  if (racePos() > 1) showRival(GAME.goal() - racePos() + 1, false);
  else rivalEl.style.visibility = 'hidden';
}
function boostSound() {
  noiseBurst(0.7, 0.12);
  sweep(110, 620, 0.6, 'sawtooth', 0.07);
  sweep(90, 400, 0.6, 'square', 0.04, 0.05);
}
function laneShift() {
  const r = $('.rw-road').getBoundingClientRect();
  return Math.round(r.height * 0.42);
}
// ---------- overtakes: four ways past the car ahead (one rare) ----------
// classic: pull up a lane, blast past, drop back down
// block:   we start to pull out, they move up to block, we duck back down and pass on the inside
// wheelie: they move to the top lane, we burst past in ours with the front wheels lifting
// rocket:  rare; rocket boost straight over them
const RACE_MOVES = ['classic', 'block', 'wheelie'];
let raceLastMove = '';
const hMove = (tr, ms, ease) => {
  heroEl.style.transition = `transform ${ms}ms ${ease || 'ease-out'}`;
  heroEl.style.transform = tr;
};
const rMove = (tr, ms, ease) => {
  rivalEl.style.transition = `transform ${ms}ms ${ease || 'ease-out'}`;
  rivalEl.style.transform = tr;
};
const screech = () => {
  noiseBurst(0.25, 0.06);
  sweep(900, 700, 0.25, 'sawtooth', 0.02);
};
function racePass(force) {
  let m = force || (Math.random() < 0.12 ? 'rocket' : null);
  if (!m) {
    const opts = RACE_MOVES.filter(x => x !== raceLastMove);
    m = opts[Math.floor(Math.random() * opts.length)];
  }
  raceLastMove = m;
  GAME.note('raceMoves', (GAME.noted('raceMoves') || []).concat(m));
  const passed = GAME.goal() - racePos(),
    up = laneShift(),
    T = (ms, fn) => setTimeout(fn, ms);
  const done = at => {
    // shared ending: back to the start spot, next rival rolls in
    T(at, () => {
      heroEl.classList.remove('boost', 'rocket');
      $('#rwSpeed').classList.remove('on');
      hMove('', 800, 'ease-in-out');
    });
    T(at + 600, () => {
      if (racePos() > 1) showRival(passed, true);
      else rivalEl.style.visibility = 'hidden';
    });
  };
  const boost = () => {
    heroEl.classList.add('boost');
    $('#rwSpeed').classList.add('on');
    boostSound();
  };
  if (m === 'classic') {
    boost();
    heroEl.style.zIndex = 4;
    hMove(`translate(3vw,-${up}px) scale(.88)`, 350);
    T(330, () => {
      hMove(`translate(30vw,-${up}px) scale(.88)`, 700, 'cubic-bezier(.3,.8,.4,1)');
      rMove('translateX(-115vw)', 1000, 'cubic-bezier(.5,0,.8,.5)');
    });
    T(700, () => {
      setPos(true);
      raceSky(raceProg());
    });
    T(1250, () => {
      hMove('translate(30vw,0) scale(1)', 400, 'ease-in-out');
      setTimeout(() => {
        heroEl.style.zIndex = 6;
      }, 200);
      sweep(220, 330, 0.35, 'sawtooth', 0.05);
    });
    done(1650);
    return;
  }
  if (m === 'block') {
    heroEl.style.zIndex = 6;
    boostSound();
    hMove(`translate(2vw,-${up * 0.45}px) scale(.95)`, 320); // we start to pull out...
    T(170, () => {
      rMove(`translateY(-${up}px) scale(.88)`, 360, 'cubic-bezier(.3,1.3,.5,1)');
      carHorn(false, passed);
    }); // ...they move up to block
    T(480, () => {
      hMove('translate(4vw,0) scale(1)', 300, 'ease-in-out');
      screech();
    }); // we duck back down
    T(760, () => {
      boost();
      hMove('translate(31vw,0) scale(1)', 700, 'cubic-bezier(.3,.8,.4,1)');
      rMove(`translate(-115vw,-${up}px) scale(.88)`, 1050, 'cubic-bezier(.5,0,.8,.5)');
    });
    T(1050, () => {
      setPos(true);
      raceSky(raceProg());
    });
    done(1850);
    return;
  }
  if (m === 'wheelie') {
    heroEl.style.zIndex = 6;
    rMove(`translateY(-${up}px) scale(.88)`, 480, 'ease-in-out'); // they move to the top lane
    T(420, () => {
      boost();
      sweep(180, 520, 0.5, 'sawtooth', 0.05);
      hMove('translate(32vw,0) scale(1)', 800, 'cubic-bezier(.3,.8,.4,1)');
      heroEl
        .querySelector('svg')
        .animate(
          [
            { transform: 'rotate(0)' },
            { transform: 'rotate(-9deg)', offset: 0.25 },
            { transform: 'rotate(-7deg)', offset: 0.6 },
            { transform: 'rotate(1.5deg)', offset: 0.85 },
            { transform: 'rotate(0)' },
          ],
          { duration: 900, easing: 'ease-out' }
        ); // front wheels lift
      rMove(`translate(-115vw,-${up}px) scale(.88)`, 1100, 'cubic-bezier(.5,0,.8,.5)');
    });
    T(950, () => {
      setPos(true);
      raceSky(raceProg());
      noiseBurst(0.08, 0.05);
    });
    done(1750);
    return;
  }
  // rocket: straight over the top
  heroEl.style.zIndex = 7;
  boost();
  heroEl.classList.add('rocket');
  sweep(300, 1400, 0.6, 'sawtooth', 0.05);
  T(220, () => {
    heroEl.style.transition = 'none';
    heroEl.style.transform = 'translate(30vw,0)';
    heroEl.animate(
      [
        { transform: 'translate(0,0) rotate(0)' },
        { transform: `translate(4vw,-${up * 0.6}px) rotate(-12deg) scale(1.03)`, offset: 0.15 },
        { transform: `translate(16vw,-${up * 2.7}px) rotate(-3deg) scale(1.1)`, offset: 0.5 },
        { transform: `translate(27vw,-${up * 0.2}px) rotate(7deg)`, offset: 0.84 },
        { transform: 'translate(29.5vw,4px) scale(1.04,.93)', offset: 0.92 },
        { transform: 'translate(30vw,0)' },
      ],
      { duration: 1050, easing: 'linear' }
    );
    rMove('translateX(-115vw)', 1150, 'cubic-bezier(.45,0,.75,.55)');
    const r = heroEl.getBoundingClientRect();
    popText($('#raceWorld'), 'ooh', 'WHOOSH!', r.left + r.width * 0.9, r.top - 20);
  });
  T(1180, () => {
    heroEl.classList.remove('rocket');
    noiseBurst(0.12, 0.08);
    tone(90, 0, 0.15, 'sine', 0.12, 50);
    setPos(true);
    raceSky(raceProg());
    crowdCheer();
  });
  done(1900);
}
// The crowd calls out: a round "Oooh!" or an open "Ahhh!". Which one is chance, but never the same three times
// running. Returns the word, for the caption.
let crowdRun = 0; // how many of the same in a row: above zero for Oooh, below for Ahhh
function crowdCheer() {
  const ahh = crowdRun > 1 || (crowdRun > -2 && Math.random() < 0.5);
  crowdRun = ahh ? Math.min(0, crowdRun) - 1 : Math.max(0, crowdRun) + 1;
  crowdVoice(ahh);
  return ahh ? pick(['Ahhh!', 'Aaaah!']) : pick(['Oooh!', 'Ooooh!']);
}
// The vowel is in the two filters: lips rounded for Ooh, mouth wide open for Ahh. Ooh swoops up and over; Ahh
// starts high and sinks, like a crowd at a firework.
function crowdVoice(ahh) {
  const a = ac();
  if (!a || !S.sfx || MUTED) return;
  const t = a.currentTime,
    out = a.createGain();
  out.gain.value = ahh ? 1.3 : 1;
  out.connect(a.destination);
  const f1 = a.createBiquadFilter(),
    f2 = a.createBiquadFilter(),
    lp = a.createBiquadFilter();
  f1.type = 'bandpass';
  f1.frequency.value = ahh ? 760 : 480;
  f1.Q.value = ahh ? 3.2 : 2.5;
  f2.type = 'bandpass';
  f2.frequency.value = ahh ? 1220 : 820;
  f2.Q.value = ahh ? 4.5 : 3;
  lp.type = 'lowpass';
  lp.frequency.value = ahh ? 2800 : 1400;
  f1.connect(lp);
  f2.connect(lp);
  lp.connect(out);
  for (let i = 0; i < 8; i++) {
    const o = a.createOscillator(),
      g = a.createGain(),
      v = a.createOscillator(),
      vg = a.createGain(),
      base = 150 + Math.random() * 190,
      st = t + Math.random() * 0.12,
      d = 1.25 + Math.random() * 0.3;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(base * (ahh ? 1.12 : 0.92), st);
    o.frequency.linearRampToValueAtTime(base * (ahh ? 1.32 : 1.28), st + (ahh ? 0.16 : 0.4));
    o.frequency.linearRampToValueAtTime(base * (ahh ? 0.86 : 0.82), st + d);
    v.frequency.value = 4.5 + Math.random() * 2;
    vg.gain.value = base * 0.025;
    v.connect(vg);
    vg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, st);
    g.gain.exponentialRampToValueAtTime(0.09, st + 0.18);
    g.gain.linearRampToValueAtTime(0.07, st + d * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, st + d);
    o.connect(g);
    g.connect(f1);
    g.connect(f2);
    o.start(st);
    o.stop(st + d + 0.05);
    v.start(st);
    v.stop(st + d + 0.05);
  }
  noiseBurst(1.1, 0.025);
}
function sunChime() {
  [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.07, 0.6, 'triangle', 0.11));
  sweep(400, 1200, 0.9, 'sine', 0.05, 0.05, 7, 30);
}
function carHorn(hero, i) {
  const f = hero ? 620 : [330, 392, 294, 440, 262, 370, 349, 415, 311][Math.abs(i | 0) % 9];
  [0, 0.22].forEach((t0, k) => {
    if (!hero && k) return;
    const d = hero ? 0.16 : 0.42;
    tone(f, t0, d, 'square', 0.08);
    tone(f * 1.26, t0, d, 'square', 0.06);
    tone(f * 0.5, t0, d, 'sawtooth', 0.04);
  });
}
$('#rwSun').addEventListener('pointerdown', () => {
  ac();
  retrigger($('#rwSun'), 'act', 1150);
  retrigger($('#sunGlow'), 'act', 1350);
  sunChime();
  logTap('sun');
});
$('.rw-stand').addEventListener('pointerdown', e => {
  ac();
  retrigger($('.rw-stand'), 'cheer', 1500);
  popText($('#raceWorld'), 'ooh', crowdCheer(), e.clientX, e.clientY);
  logTap('crowd');
});
heroEl.addEventListener('pointerdown', e => {
  ac();
  retrigger(heroEl, 'honk', 650);
  carHorn(true);
  popText($('#raceWorld'), 'honkTxt', 'beep beep!', e.clientX, e.clientY - 30);
  logTap('race car');
});
rivalEl.addEventListener('pointerdown', e => {
  ac();
  retrigger(rivalEl, 'honk', 650);
  carHorn(false, +rivalEl.dataset.i || 0);
  popText($('#raceWorld'), 'honkTxt', 'HONK!', e.clientX, e.clientY - 30);
  logTap('other car');
});
function raceReward() {
  driveWatch();
  whenCardsClear(racePass);
}
function confetti() {
  const sr = sceneEl.getBoundingClientRect(),
    cols = ['#ffd23f', '#4cc9f0', '#ff6b8b', '#7bd389', '#fff', '#b17cf0'];
  for (let i = 0; i < 46; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    const x = Math.random() * sr.width;
    c.style.cssText = `left:${x}px;top:-20px;background:${pick(cols)};--dx:${(Math.random() - 0.5) * 160}px;--dy:${sr.height * (0.7 + Math.random() * 0.5)}px;--r:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * 0.4}s`;
    sceneEl.appendChild(c);
    setTimeout(() => c.remove(), 2600);
  }
  noiseBurst(1.2, 0.1);
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.3, 'triangle', 0.14));
}
function victoryTune() {
  const q = 0.11,
    L = [
      [523, 0, 1],
      [659, 1, 1],
      [784, 2, 1],
      [1047, 3, 3],
      [784, 6, 1],
      [1047, 7, 4],
      [880, 12, 1],
      [988, 13, 1],
      [1047, 14, 1],
      [1175, 15, 3],
      [1047, 18, 1],
      [1175, 19, 1],
      [1319, 20, 6],
      [1047, 27, 1],
      [1319, 28, 1],
      [1568, 29, 1],
      [2093, 30, 8],
    ];
  L.forEach(([f, t, d]) => tone(f, t * q, d * q * 0.95, 'square', 0.06));
  [
    [131, 0, 6],
    [98, 6, 6],
    [175, 12, 6],
    [196, 18, 6],
    [131, 24, 4],
    [196, 28, 2],
    [262, 30, 8],
  ].forEach(([f, t, d]) => tone(f, t * q, d * q * 0.9, 'triangle', 0.18));
  [0, 6, 12, 18, 24, 30].forEach(t => noiseBurst(0.05, 0.08, t * q));
}
// ================= night city drive (racing win) =================
const ND = {
  raf: null,
  timers: [],
  music: null,
  fx: [],
  cw: 256,
  ch: 200,
  city: null,
  stars: [],
  skyX: 0,
  pos: 0,
  t0: 0,
  cars: [],
  nextCar: 0,
};
const ndCanvas = $('#orCanvas'),
  ndCtx = ndCanvas.getContext('2d');
const NEON = ['#ff4fd8', '#4cf2ff', '#ffd23f', '#7bff8a', '#ff8a3c', '#b17cf0', '#ffffff'];
function ndRand(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
function buildCity(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d'),
    r = ndRand(7);
  let px = 0;
  while (px < w) {
    const bw = 6 + Math.floor(r() * 12),
      tall = r() < 0.12,
      bh = Math.floor(tall ? h * 0.8 + r() * h * 0.15 : 12 + r() * (h * 0.55));
    x.fillStyle = r() < 0.5 ? '#0a0f2e' : '#0e1640';
    x.fillRect(px, h - bh, bw, bh);
    for (let wy = h - bh + 2; wy < h - 1; wy += 3)
      for (let wx = px + 1; wx < px + bw - 1; wx += 2) {
        const q = r();
        if (q < 0.42) {
          x.fillStyle = q < 0.03 ? '#ffd23f' : q < 0.2 ? '#5b7cff' : q < 0.34 ? '#9fb4ff' : '#ffffff';
          x.fillRect(wx, wy, 1, 1);
        }
      }
    if (tall) {
      x.fillStyle = '#0e1640';
      x.fillRect(px + Math.floor(bw / 2), h - bh - 10, 1, 10);
      x.fillStyle = '#ff2e4d';
      x.fillRect(px + Math.floor(bw / 2), h - bh - 11, 1, 1);
    }
    px += bw + (r() < 0.25 ? 1 : 0);
  }
  return c;
}
function ndSize() {
  const o = $('#outrun'),
    W = o.clientWidth || 1,
    H = o.clientHeight || 1;
  ND.cw = 256;
  ND.ch = Math.max(150, Math.min(420, Math.round((256 * H) / W)));
  ndCanvas.width = ND.cw;
  ndCanvas.height = ND.ch;
  ndCtx.imageSmoothingEnabled = false;
  ND.hz = Math.round(ND.ch * 0.44);
  if (!ND.city) ND.city = buildCity(512, 48);
  const r = ndRand(3);
  ND.stars = Array.from({ length: 70 }, () => [Math.floor(r() * ND.cw), Math.floor(r() * (ND.hz - 20)), r()]);
}
// curve keyframes (seconds, amount): straight, sweep right, straight, sweep left...
const ND_CURVE = [
  [0, 0],
  [1, 0],
  [2.2, 1],
  [3.6, 1],
  [4.6, 0],
  [5.4, 0],
  [6.6, -1.1],
  [8, -1.1],
  [9, 0],
  [9.8, 0.7],
  [12, 0.7],
  [13, 0],
  [20, 0],
];
function ndCurve(t) {
  for (let i = 1; i < ND_CURVE.length; i++) {
    const [a, va] = ND_CURVE[i - 1],
      [b, vb] = ND_CURVE[i];
    if (t <= b) {
      const k = (t - a) / (b - a),
        e = k * k * (3 - 2 * k);
      return va + (vb - va) * e;
    }
  }
  return 0;
}
function ndCarSprite(x, cx, by, s, body, hero, t) {
  const R = (a, b, w, h, c) => {
    x.fillStyle = c;
    x.fillRect(
      Math.round(cx + a * s),
      Math.round(by + b * s),
      Math.max(1, Math.round(w * s)),
      Math.max(1, Math.round(h * s))
    );
  };
  R(-28, -3, 56, 3, 'rgba(0,0,0,.55)');
  R(-27, -12, 8, 11, '#111');
  R(19, -12, 8, 11, '#111');
  R(-24, -19, 48, 13, body);
  R(-18, -25, 36, 7, hero ? '#1666c0' : '#222a44');
  R(-27, -28, 54, 4, hero ? '#f2f4f8' : '#cfd6e0');
  if (hero) R(-27, -27, 54, 1, '#e63946');
  R(-14, -25, 2, 4, '#333');
  R(12, -25, 2, 4, '#333');
  const blink = hero && Math.floor(t * 4) % 2 ? '#ff6b7f' : '#ff2e4d';
  // R32 Skyline style: four round lamps, two a side, on a dark rear panel (drawn as crisp pixel discs)
  const D = (a, b, r, c) => {
    x.fillStyle = c;
    const X = cx + a * s,
      Y = by + b * s,
      rp = Math.max(1, r * s);
    for (let py = Math.floor(Y - rp); py <= Math.ceil(Y + rp); py++)
      for (let px = Math.floor(X - rp); px <= Math.ceil(X + rp); px++) {
        const dx = px + 0.5 - X,
          dy = py + 0.5 - Y;
        if (dx * dx + dy * dy <= rp * rp) x.fillRect(px, py, 1, 1);
      }
  };
  R(-24, -18, 48, 7, '#1d1d26');
  [-18.5, -11.5, 11.5, 18.5].forEach(a => {
    D(a, -14.5, 3.4, '#7a0c1c');
    D(a, -14.5, 2.4, blink);
    D(a - 0.9, -15.4, 0.8, '#ffc2cb');
  });
  R(-3, -16, 6, 3, '#cfd6e0');
  R(-22, -8, 44, 3, '#33334a');
  if (hero) {
    R(-6, -39, 12, 12, '#ffd23f');
    R(-7, -37, 14, 8, '#ffd23f');
    R(-1, -39, 2, 12, '#e63946');
    R(-7, -31, 14, 2, '#1d1d26');
    const w = Math.round(Math.sin(t * 14));
    R(7, -35 + w, 8, 2, '#e63946');
    R(14, -34 - w, 6, 2, '#e63946');
    if (Math.floor(t * 12) % 2) (R(-12, -5, 3, 3, '#ff9f3a'), R(9, -5, 3, 3, '#ff9f3a'));
  }
}
function ndBurst(x, y, big) {
  const col = pick(NEON),
    col2 = pick(NEON),
    n = big ? 34 : 24;
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.2,
      v = (big ? 62 : 48) * (0.7 + Math.random() * 0.45);
    ND.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.5, age: 0, c: i % 2 ? col : col2 });
  }
  ND.fx.push({ x, y, flash: 1, age: 0, life: 0.2 });
  tone(140, 0, 0.12, 'sine', 0.3, 60);
  noiseBurst(0.25, 0.14);
  [0, 1, 2, 3, 4].forEach(i => noiseBurst(0.03, 0.08, 0.18 + i * 0.06 + Math.random() * 0.04));
}
function ndRocket(x, y, big) {
  ND.fx.push({ rocket: 1, x, y: ND.hz, ty: y, big, age: 0, life: 9 });
  sweep(300, 1400, 0.45, 'sine', 0.06);
}
function ndSkyRocket() {
  ndRocket(ND.cw * (0.15 + Math.random() * 0.7), ND.hz * (0.15 + Math.random() * 0.4));
}
function ndMusic(dur) {
  const a = ac();
  if (!a || !S.sfx) return null;
  const g = a.createGain();
  g.gain.value = 1;
  g.connect(a.destination);
  const e = 0.19,
    t0 = a.currentTime + 0.1;
  const note = (f, t, d, type, vol) => {
    const o = a.createOscillator(),
      v = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    v.gain.setValueAtTime(vol, t);
    v.gain.setValueAtTime(vol, t + d * 0.8);
    v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(v);
    v.connect(g);
    o.start(t);
    o.stop(t + d + 0.02);
  };
  const nb = a.createBuffer(1, Math.floor(a.sampleRate * 0.12), a.sampleRate),
    ch = nb.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  const hit = (t, vol, len) => {
    const s = a.createBufferSource(),
      v = a.createGain(),
      f = a.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = len > 0.06 ? 1200 : 6000;
    s.buffer = nb;
    v.gain.setValueAtTime(vol, t);
    v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f);
    f.connect(v);
    v.connect(g);
    s.start(t);
  };
  const BASS = [
    110, 110, 220, 110, 110, 110, 220, 110, 98, 98, 196, 98, 98, 98, 196, 98, 87.3, 87.3, 174.6, 87.3, 87.3,
    87.3, 174.6, 87.3, 98, 98, 196, 98, 123.5, 123.5, 246.9, 130.8,
  ];
  const LEAD = [
    440, 0, 523, 0, 659, 0, 587, 523, 494, 0, 523, 0, 587, 0, 659, 0, 698, 0, 659, 0, 587, 0, 523, 494, 523,
    0, 587, 0, 659, 784, 880, 0,
  ];
  const loops = Math.ceil(dur / (32 * e));
  for (let L = 0; L < loops; L++)
    for (let i = 0; i < 32; i++) {
      const t = t0 + (L * 32 + i) * e;
      note(BASS[i], t, e * 0.9, 'triangle', 0.2);
      if (LEAD[i]) note(LEAD[i], t, e * 0.85, 'square', 0.045);
      if (i % 2) hit(t, 0.05, 0.04);
      if (i % 4 === 0) note(120, t, 0.09, 'sine', 0.35);
      if (i % 8 === 4) hit(t, 0.16, 0.12);
    }
  return g;
}
function stopOutrun() {
  cancelAnimationFrame(ND.raf);
  ND.raf = null;
  ND.timers.forEach(clearTimeout);
  ND.timers = [];
  ND.fx = [];
  ND.cars = [];
  if (ND.music) {
    try {
      const a = ac();
      ND.music.gain.setTargetAtTime(0, a.currentTime, 0.08);
    } catch (e) {}
    ND.music = null;
  }
  $('#orGold').classList.remove('show');
  ndCanvas.style.opacity = 0;
}
function ndFrame(now) {
  const x = ndCtx,
    { cw, ch, hz } = ND,
    t = (now - ND.t0) / 1000,
    dt = Math.min(0.05, (now - (ND.last || now)) / 1000);
  ND.last = now;
  const curve = ndCurve(t),
    speed = 900;
  ND.pos += speed * dt;
  ND.skyX += curve * 26 * dt;
  // sky
  const sky = x.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, '#000004');
  sky.addColorStop(1, '#0a0a2a');
  x.fillStyle = sky;
  x.fillRect(0, 0, cw, hz);
  ND.stars.forEach(([sx, sy, r]) => {
    const on = r > 0.15 || Math.floor(t * 3 + r * 10) % 2;
    if (on) {
      x.fillStyle = r > 0.85 ? '#9fb4ff' : '#ffffff';
      x.fillRect((((sx - ND.skyX * 0.2) % cw) + cw) % cw, sy, 1, 1);
    }
  });
  {
    const mx = Math.round((((cw * 0.82 - ND.skyX * 0.3) % cw) + cw) % cw),
      my = Math.round(hz * 0.18);
    x.fillStyle = '#e8ecff';
    ['..###..', '.##....', '##.....', '##.....', '##.....', '.##....', '..###..'].forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (c === '#') x.fillRect(mx + i, my + j, 1, 1);
      })
    );
  }
  // city skyline (wraps)
  const cwid = ND.city.width,
    ox = ((-ND.skyX % cwid) + cwid) % cwid;
  for (let k = -1; k < 2; k++) x.drawImage(ND.city, Math.round(ox + k * cwid), hz - ND.city.height);
  // road, row by row
  for (let y = hz; y < ch; y++) {
    const p = (y - hz + 1) / (ch - hz),
      z = 60 / p,
      cx = cw / 2 + curve * (1 - p) * (1 - p) * cw * 0.9,
      w = cw * 0.46 * p + 1,
      stripe = Math.floor((z + ND.pos) / 30) % 2;
    x.fillStyle = stripe ? '#0d0a20' : '#130e2b';
    x.fillRect(0, y, cw, 1);
    x.fillStyle = '#2f2f42';
    x.fillRect(Math.round(cx - w), y, Math.round(w * 2), 1);
    const ew = Math.max(1, Math.round(w * 0.08));
    x.fillStyle = stripe ? '#d63241' : '#e4e4ee';
    x.fillRect(Math.round(cx - w - ew * 0.4), y, ew, 1);
    x.fillRect(Math.round(cx + w - ew * 0.6), y, ew, 1);
    if (stripe) {
      const lw = Math.max(1, Math.round(w * 0.035));
      x.fillStyle = '#ffd23f';
      x.fillRect(Math.round(cx - lw / 2), y, lw, 1);
    }
  }
  const proj = z => {
    const p = 60 / z,
      y = hz + p * (ch - hz),
      cx = cw / 2 + curve * Math.max(0, 1 - p) ** 2 * cw * 0.9;
    return { p, y, cx, w: cw * 0.46 * p + 1 };
  };
  // roadside signs, far to near
  const sp = 420,
    items = [];
  for (let k = 10; k >= 0; k--) {
    const z = k * sp - (ND.pos % sp);
    if (z < 40) continue;
    const side = (Math.floor(ND.pos / sp) + k) % 2 ? 1 : -1;
    items.push({ z, side });
  }
  // traffic: slower cars we overtake
  if (t > ND.nextCar && t < 11) {
    ND.cars.push({
      z: 1500,
      lane: Math.random() < 0.5 ? -0.55 : 0.55,
      c: pick(['#e63946', '#ff8a1f', '#8f4fd6', '#2a9d5c', '#d6336c']),
    });
    ND.nextCar = t + 1.4;
  }
  ND.cars.forEach(c => (c.z -= 650 * dt));
  ND.cars = ND.cars.filter(c => c.z > 38);
  const draw = [
    ...items.map(i => ({ ...i, kind: 'sign' })),
    ...ND.cars.map(c => ({ ...c, kind: 'car' })),
  ].sort((a, b) => b.z - a.z);
  draw.forEach(d => {
    const P = proj(d.z);
    if (P.y > ch + 40) return;
    if (d.kind === 'sign') {
      const s = P.p,
        px = P.cx + d.side * (P.w + 12 * s),
        h = Math.max(2, Math.round(52 * s)),
        pw = Math.max(1, Math.round(2 * s)),
        arm = Math.round(10 * s) * -d.side,
        hw = Math.max(1, Math.round(7 * s)),
        hh = Math.max(1, Math.round(3 * s));
      x.fillStyle = '#6b7090';
      x.fillRect(Math.round(px), Math.round(P.y - h), pw, h);
      x.fillRect(Math.round(Math.min(px, px + arm)), Math.round(P.y - h), Math.max(1, Math.abs(arm)), pw);
      const lx = Math.round(px + arm - (d.side < 0 ? 0 : hw)),
        ly = Math.round(P.y - h + pw);
      if (s > 0.3) {
        x.fillStyle = 'rgba(255,230,140,.18)';
        x.fillRect(lx - hw, ly, hw * 3, Math.round(h * 0.35));
      }
      x.fillStyle = '#fff3b0';
      x.fillRect(lx, ly, hw, hh);
    } else ndCarSprite(x, P.cx + d.lane * P.w, P.y, Math.min(1.2, P.p), d.c, false, t);
  });
  // hero
  const bob = Math.floor(t * 10) % 2;
  ndCarSprite(x, cw / 2 - curve * 6, ch - 6 - bob, 1, '#1e7be0', true, t);
  // fireworks
  for (let i = ND.fx.length - 1; i >= 0; i--) {
    const f = ND.fx[i];
    f.age += dt;
    if (f.rocket) {
      f.y -= 150 * dt;
      x.fillStyle = '#fff';
      x.fillRect(Math.round(f.x), Math.round(f.y), 1, 3);
      if (f.y <= f.ty) {
        ndBurst(f.x, f.y, f.big);
        ND.fx.splice(i, 1);
      }
      continue;
    }
    if (f.age >= f.life) {
      ND.fx.splice(i, 1);
      continue;
    }
    if (f.flash) {
      const r = Math.round(2 + f.age * 20);
      x.fillStyle = '#fff';
      x.fillRect(Math.round(f.x) - r, Math.round(f.y), r * 2 + 1, 1);
      x.fillRect(Math.round(f.x), Math.round(f.y) - r, 1, r * 2 + 1);
      x.fillRect(Math.round(f.x) - 1, Math.round(f.y) - 1, 3, 3);
      continue;
    }
    f.vy += 26 * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.vx *= 0.985;
    if (f.age < f.life * 0.75 || Math.floor(f.age * 20) % 2) {
      x.fillStyle = f.c;
      const sz = f.age < f.life * 0.5 ? 2 : 1;
      x.fillRect(Math.round(f.x), Math.round(f.y), sz, sz);
    }
  }
  ND.raf = requestAnimationFrame(ndFrame);
}
$('#outrun').addEventListener('pointerdown', e => {
  const o = $('#outrun');
  if (!o.classList.contains('show')) return;
  ac();
  const r = ndCanvas.getBoundingClientRect();
  ndBurst(((e.clientX - r.left) * ND.cw) / r.width, ((e.clientY - r.top) * ND.ch) / r.height, false);
  logTap('fireworks');
});
function outrunEnd() {
  const fl = $('#rwFlash');
  fl.classList.add('on');
  setTimeout(() => {
    const o = $('#outrun');
    o.classList.add('show');
    ndSize();
    ND.t0 = performance.now();
    ND.last = 0;
    ND.pos = 0;
    ND.skyX = 0;
    ND.fx = [];
    ND.cars = [];
    ND.nextCar = 0.2;
    fl.classList.remove('on');
    ndCanvas.style.opacity = 1;
    ND.music = ndMusic(11);
    const at = (ms, fn) => ND.timers.push(setTimeout(fn, ms));
    [4200, 4900, 5600].forEach((ms, i) =>
      at(ms, () => ndRocket(ND.cw * [0.25, 0.75, 0.5][i], ND.hz * [0.35, 0.3, 0.18][i], 1))
    );
    at(6200, () => {
      $('#orGold').classList.add('show');
      [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.08, 0.3, 'square', 0.06));
    });
    [7000, 7700, 8400, 9100, 9800].forEach(ms => at(ms, ndSkyRocket));
    ND.raf = requestAnimationFrame(ndFrame);
  }, 260);
}

// ================= the finish line =================
// Flat out down the last straight with a rival closing in. The gate comes down the road at the road's own
// speed; just before it, time slows and the camera moves in. The nose breaks the ribbon (a photo finish), then
// everything rushes back to full speed: confetti, a wheelie, and off into the night drive.
const FIN = { cross: 2150, night: 4900, raf: 0, timers: [], rate: 1 };
// how fast the world goes by at each moment (1 = normal), as [ms, speed] with straight lines between
const FIN_PACE = [
  [0, 1],
  [350, 1.7],
  [1000, 1.7],
  [1500, 0.6],
  [1950, 0.1],
  [2750, 0.1],
  [3050, 1.8],
  [9999, 1.8],
];
function finPace(t) {
  const i = Math.max(1, FIN_PACE.findIndex(p => p[0] > t)),
    [t0, a] = FIN_PACE[i - 1],
    [t1, b] = FIN_PACE[i];
  return a + ((b - a) * (t - t0)) / (t1 - t0);
}
// road covered between two moments, in seconds of normal driving
function finRoad(from, to) {
  if (from > to) return -finRoad(to, from);
  let sum = 0;
  for (let t = from; t < to; t += 10) sum += finPace(t) * Math.min(10, to - t);
  return sum / 1000;
}
// the road, stands and wheels all run at this rate
function finRate(v) {
  if (Math.abs(v - FIN.rate) < 0.02) return;
  FIN.rate = v;
  $$('#raceWorld .rw-strip, #raceWorld .wheel').forEach(el => el.getAnimations().forEach(a => (a.playbackRate = v)));
}
function finishStop() {
  cancelAnimationFrame(FIN.raf);
  FIN.timers.forEach(clearTimeout);
  FIN.timers = [];
  finRate(1);
  $$('.rw-gate').forEach(g => g.classList.remove('show', 'cut'));
  const w = $('#raceWorld').style;
  w.transition = w.transform = sceneEl.style.overflow = '';
  document.querySelectorAll('.rwPhoto,.rwWin,.rwBulb').forEach(x => x.remove());
}
function finishLine() {
  finishStop();
  const at = (ms, fn) => FIN.timers.push(setTimeout(fn, ms)),
    world = $('#raceWorld'),
    W = world.clientWidth,
    H = world.clientHeight,
    w = heroEl.offsetWidth,
    x0 = heroEl.offsetLeft,
    gw = Math.min(H * 0.715, W * 0.8),
    nose = W * 0.5, // where the nose is when it breaks the ribbon
    gates = $$('.rw-gate'),
    show = (cls, html, ms) => {
      const d = document.createElement('div');
      d.className = cls;
      d.innerHTML = html;
      sceneEl.appendChild(d);
      if (ms) at(ms, () => d.remove());
      return d;
    };
  sceneEl.style.overflow = 'hidden'; // the camera move stays inside the picture
  gates.forEach(g => {
    g.style.width = gw + 'px';
    g.classList.add('show');
  });
  const t0 = performance.now(),
    speed = W / 0.9; // the kerb covers one screen in 0.9 s, so the gate does too
  const step = now => {
    const t = now - t0,
      x = nose - gw * 0.19 + speed * finRoad(t, FIN.cross);
    gates.forEach(g => (g.style.transform = `translateX(${Math.max(-gw * 1.3, Math.min(W * 1.4, x))}px)`));
    finRate(finPace(t));
    if (t < FIN.night) FIN.raf = requestAnimationFrame(step);
  };
  step(t0);

  // the last straight: he moves up the screen while the rival comes from behind in the far lane
  $('#rwSpeed').classList.add('on');
  heroEl.classList.add('boost');
  hMove(`translateX(${nose - x0 - w * 0.95}px)`, 1500, 'cubic-bezier(.3,.6,.4,1)');
  boostSound();
  retrigger($('.rw-stand'), 'cheer', 1500);
  showRival(Math.max(0, GAME.goal() - 2), false);
  const lane = `translateY(${-H * 0.15}px) scale(.88)`,
    rx = n => n - rivalEl.offsetLeft - w * 0.95;
  rMove(`translateX(${rx(-w * 0.4)}px) ${lane}`, 0);
  void rivalEl.offsetWidth;
  rMove(`translateX(${rx(nose - w * 0.22)}px) ${lane}`, 1900, 'cubic-bezier(.3,.7,.5,1)');
  sweep(110, 440, 1.6, 'sawtooth', 0.035);

  // time slows and the camera moves in; two heartbeats
  at(1300, () => {
    $('#rwSpeed').classList.remove('on');
    world.style.transformOrigin = `${nose}px 88%`;
    world.style.transition = 'transform .8s cubic-bezier(.3,.7,.3,1)';
    world.style.transform = 'scale(1.17)';
    sweep(700, 120, 0.6, 'sine', 0.09);
  });
  [1480, 1840].forEach(ms =>
    at(ms, () => {
      tone(70, 0, 0.16, 'sine', 0.34, 48);
      tone(64, 0.14, 0.14, 'sine', 0.22, 44);
    })
  );
  at(FIN.cross, () => {
    gates.forEach(g => g.classList.add('cut'));
    $('#rwFlash').animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
    show('rwPhoto', '<b>PHOTO FINISH!</b>');
    noiseBurst(0.04, 0.25);
    noiseBurst(0.05, 0.2, 0.09);
    tone(1568, 0, 0.5, 'triangle', 0.12);
    tone(2093, 0.06, 0.6, 'triangle', 0.1);
    for (let i = 0; i < 11; i++)
      at(60 + i * 58, () => {
        const b = document.createElement('div');
        b.className = 'rwBulb';
        b.style.left = 8 + Math.random() * 84 + '%';
        b.style.top = 45 + Math.random() * 10 + '%';
        drFx.appendChild(b);
        at(320, () => b.remove());
      });
  });
  // and back to full speed
  at(2780, () => {
    const p = $('.rwPhoto');
    if (p) p.classList.add('off');
    world.style.transition = 'transform .45s cubic-bezier(.3,.8,.4,1)';
    world.style.transform = '';
    $('#rwSpeed').classList.add('on');
    boostSound();
    rMove(`translateX(${rx(-w * 0.6)}px) ${lane}`, 900, 'cubic-bezier(.5,0,.8,.6)');
    hMove(`translateX(${W * 0.5 - x0 - w * 0.5}px)`, 600, 'ease-out');
    confetti();
    retrigger($('.rw-stand'), 'cheer', 1800);
    crowdVoice(true); // the whole crowd as he takes the flag
  });
  at(3050, () => {
    show('rwWin', 'WINNER!', 1750);
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.09, 0.28, 'square', 0.055));
  });
  at(3350, () => retrigger(heroEl, 'honk', 650));
  at(3420, () => carHorn(true, 0));
  at(4350, () => {
    hMove(`translateX(${W * 1.05}px)`, 750, 'cubic-bezier(.6,0,.8,.5)');
    boostSound();
  });
  at(FIN.night, outrunEnd);
}
function raceFinish(perfect, mode) {
  app.classList.add('biting');
  if (perfect) return finishLine();
  tone(440, 0, 0.18, 'sawtooth', 0.1);
  tone(440, 0.25, 0.18, 'sawtooth', 0.1);
  heroEl.style.transition = 'transform .3s';
  heroEl.style.transform = 'translateY(-12px)';
  setTimeout(() => (heroEl.style.transform = ''), 300);
}

// ================= play time: he drives =================
// Between trials the car follows the finger anywhere on the road. Stars come down the road to collect
// (each one a note up the scale, every fifth a nitro boost), and now and then a ramp to jump off.
// The car ahead pulls away to leave him the road and is back in its place for the next trial.
const DR = { on: false, x: 0, y: 0, tx: 0, ty: 0, items: [], got: 0, nitro: 0, air: 0, raf: 0, last: 0, next: 0, n: 0 };
const drLive = () => theme === 'race' && GAME.playTime();
const drFx = $('#rwPlay'),
  drW = $('#raceWorld');
const DR_NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
const DR_STAR = `<svg viewBox="0 0 60 74"><ellipse cx="30" cy="69" rx="17" ry="4" fill="rgba(0,0,0,.3)"/><g class="drBob"><path d="M30 3l8 17 19 2-14 13 4 19-17-10-17 10 4-19L3 22l19-2z" fill="#e8a200"/><path d="M30 6l7 15 16 2-12 11 3 16-14-8z" fill="#ffd23f"/><path d="M30 6l-7 15-16 2 12 11-3 16 14-8z" fill="#ffe680"/></g></svg>`;
const DR_RAMP = `<svg viewBox="0 0 150 74"><ellipse cx="78" cy="70" rx="72" ry="4" fill="rgba(0,0,0,.3)"/><path d="M4 70L128 18H146V70Z" fill="#2b6fd6"/><path d="M4 70L128 18H146L22 70Z" fill="#5aa0ff"/><path d="M44 53l14-6 4 10-14 6zM74 41l14-6 4 9-14 6zM104 28l14-6 5 9-15 6z" fill="#ffd23f"/><path d="M128 28V70M146 18V70" stroke="#1d4c99" stroke-width="4"/></svg>`;
// where the car can go: its own px offsets from its place at the start line
function drRoom() {
  const s = drW.getBoundingClientRect(),
    w = heroEl.offsetWidth,
    h = heroEl.offsetHeight;
  return { W: s.width, H: s.height, w, h, x0: heroEl.offsetLeft, maxX: s.width - w - heroEl.offsetLeft * 2, minY: -(s.height * 0.37 - h * 0.3) };
}
// called with every correct answer: waits for the overtake to finish and play time to open
function driveWatch() {
  const t0 = performance.now();
  clearInterval(DR.watch);
  DR.watch = setInterval(() => {
    const t = performance.now() - t0;
    if (drLive() && t > 3750) {
      clearInterval(DR.watch);
      driveStart();
    } else if (t > 20000) clearInterval(DR.watch);
  }, 80);
}
function driveStart() {
  Object.assign(DR, { on: true, x: 0, y: 0, tx: 0, ty: 0, vy: 0, items: [], got: 0, nitro: 0, air: 0, next: 0.2, n: 0 });
  DR.R = drRoom();
  rMove(`translateX(${DR.R.W}px)`, 900, 'cubic-bezier(.5,0,.8,.6)');
  sweep(120, 380, 0.7, 'sawtooth', 0.03);
  heroEl.style.transition = 'none';
  drW.classList.add('driving');
  DR.last = performance.now();
  cancelAnimationFrame(DR.raf);
  DR.raf = requestAnimationFrame(driveFrame);
}
// the trial is starting (glide back, car ahead returns) or the game was reset (now)
function driveStop(now) {
  clearInterval(DR.watch);
  if (!DR.on) return;
  DR.on = false;
  cancelAnimationFrame(DR.raf);
  drFx.innerHTML = '';
  drW.classList.remove('driving');
  heroEl.classList.remove('boost');
  $('#rwSpeed').classList.remove('on');
  if (now) return;
  hMove('', 450, 'ease-in-out');
  if (racePos() > 1) showRival(+rivalEl.dataset.i, true);
}
function drAdd(kind, x, y) {
  const w = DR.R.w * (kind === 'ramp' ? 0.62 : 0.2),
    el = document.createElement('div');
  el.className = 'drItem';
  el.style.width = w + 'px';
  el.innerHTML = kind === 'ramp' ? DR_RAMP : DR_STAR;
  drFx.appendChild(el);
  DR.items.push({ kind, el, x, y, w, h: kind === 'ramp' ? w * 0.49 : w * 1.23 });
}
// stars come in little shapes; every fourth shape is a ramp with stars to catch in the air behind it
function drFormation() {
  const { W, H, w } = DR.R,
    lane = k => H * (0.66 + 0.3 * k), // where wheels touch: 0 far side of the road, 1 near side
    s = w * 0.27,
    a = Math.random();
  DR.n++;
  if (DR.n % 4 === 3) {
    const y = lane(0.35 + a * 0.6);
    drAdd('ramp', W + w * 0.4, y);
    [0, 1, 2].forEach(i => drAdd('sky', W + w * 1.05 + i * s, y - w * (0.42 + (i === 1 ? 0.09 : 0))));
    return 2.3;
  }
  const shape = [() => a, i => a * 0.4 + i * 0.13, i => 0.9 - i * 0.16, i => 0.5 + 0.42 * Math.sin(i * 1.3)][DR.n % 4];
  for (let i = 0; i < 5; i++) drAdd('star', W + 40 + i * s, lane(shape(i)));
  return 1.9;
}
function drGrab(it) {
  tone(DR_NOTES[DR.got % 10], 0, 0.18, 'triangle', 0.15);
  tone(DR_NOTES[DR.got % 10] * 2, 0.03, 0.12, 'sine', 0.06);
  DR.got++;
  it.el.style.transition = 'opacity .25s';
  it.el.style.opacity = 0;
  it.el.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(-40%) scale(1.9) rotate(40deg)' }], {
    duration: 260,
    fill: 'forwards',
  });
  setTimeout(() => it.el.remove(), 260);
  if (DR.got % 5) return;
  DR.nitro = 1.3;
  boostSound();
  popText(drW, 'honkTxt', 'NITRO!', ...drNose());
}
const drNose = () => {
  const r = heroEl.getBoundingClientRect();
  return [r.left + r.width * 0.6, r.top - 12];
};
function drJump() {
  DR.air = 1;
  sweep(260, 900, 0.45, 'sine', 0.12);
  sweep(120, 500, 0.5, 'sawtooth', 0.04);
  const flip = DR.jumps++ % 2 ? -360 : 0;
  heroEl.firstElementChild.animate(
    [
      { transform: 'none', transformOrigin: '50% 60%' },
      { transform: `translateY(-52%) rotate(${flip ? flip * 0.4 : -14}deg)`, transformOrigin: '50% 60%', offset: 0.35 },
      { transform: `translateY(-52%) rotate(${flip ? flip * 0.75 : 6}deg)`, transformOrigin: '50% 60%', offset: 0.65 },
      { transform: `translateY(0) rotate(${flip}deg)`, transformOrigin: '50% 60%' },
    ],
    { duration: 950, easing: 'linear' }
  );
  setTimeout(() => {
    DR.air = 0;
    if (!DR.on) return;
    tone(90, 0, 0.16, 'sine', 0.2, 50);
    noiseBurst(0.12, 0.08);
    retrigger($('.rw-stand'), 'cheer', 1500);
    const word = crowdCheer();
    popText(drW, 'ooh', flip ? 'Wooow!' : word, ...drNose());
  }, 940);
}
DR.jumps = 0;
function driveFrame(now) {
  if (!drLive()) return driveStop();
  const dt = Math.min(0.05, (now - DR.last) / 1000),
    R = DR.R;
  DR.last = now;
  const k = 1 - Math.exp(-dt * 7),
    y0 = DR.y;
  DR.x += (DR.tx - DR.x) * k;
  DR.y += (DR.ty - DR.y) * k;
  const tilt = Math.max(-7, Math.min(7, ((DR.y - y0) / dt / R.H) * 9)),
    near = 1 - 0.14 * (DR.y / R.minY); // smaller toward the far side of the road
  heroEl.style.transform = `translate(${DR.x.toFixed(1)}px,${DR.y.toFixed(1)}px) scale(${near.toFixed(3)}) rotate(${tilt.toFixed(1)}deg)`;
  DR.nitro = Math.max(0, DR.nitro - dt);
  heroEl.classList.toggle('boost', DR.nitro > 0);
  $('#rwSpeed').classList.toggle('on', DR.nitro > 0);
  DR.next -= dt * (DR.nitro ? 1.6 : 1);
  if (DR.next <= 0) DR.next = drFormation();
  const v = R.W * (DR.nitro ? 0.75 : 0.46) * dt,
    left = R.x0 + DR.x,
    feet = R.H * 0.97 + DR.y;
  DR.items = DR.items.filter(it => {
    it.x -= v;
    it.el.style.transform = `translate(${it.x.toFixed(1)}px,${(it.y - it.h).toFixed(1)}px)`;
    const cx = it.x + it.w / 2,
      over = cx > left + R.w * 0.05 && cx < left + R.w * 1.02;
    if (it.kind === 'ramp') {
      if (!it.used && !DR.air && it.x < left + R.w * 0.8 && it.x > left - R.w * 0.2 && Math.abs(it.y - feet) < R.h * 0.62) {
        it.used = true;
        drJump();
      }
    } else if (over && Math.abs(it.y - feet) < R.h * (it.kind === 'sky' ? 0.5 : 0.52) + (DR.air ? R.h * 0.7 : 0) && (it.kind !== 'sky' || DR.air)) {
      drGrab(it);
      return false;
    }
    if (it.x > -it.w - 20) return true;
    it.el.remove();
    return false;
  });
  DR.raf = requestAnimationFrame(driveFrame);
}
// the finger: tap a place on the road, or hold and steer
function drSteer(e) {
  const s = drW.getBoundingClientRect(),
    R = DR.R;
  DR.tx = Math.max(0, Math.min(R.maxX, e.clientX - s.left - R.x0 - R.w / 2));
  DR.ty = Math.max(R.minY, Math.min(0, e.clientY - s.top - R.H * 0.97 + R.h * 0.4));
}
drW.addEventListener('pointerdown', e => {
  if (!DR.on || e.target.closest('.rw-sun,.rw-stand')) return;
  ac();
  DR.pid = e.pointerId;
  drSteer(e);
  logTap('driving');
});
addEventListener('pointermove', e => {
  if (DR.on && e.pointerId === DR.pid) drSteer(e);
});
['pointerup', 'pointercancel'].forEach(t =>
  addEventListener(t, e => {
    if (e.pointerId === DR.pid) DR.pid = null;
  })
);

// ---------- the grandstand: rows of fans, drawn to the shape of the screen so nobody is stretched ----------
const FAN_COL = ['#ffd23f', '#7bd389', '#4cc9f0', '#ff6b8b', '#fff', '#b17cf0', '#ff9f3a'],
  FAN_SKIN = ['#f3c9a5', '#c98d5f', '#8d5a3b', '#e8b48c', '#6e4630'],
  FAN_HAIR = ['#3b2418', '#1d1d26', '#a8682f', '#e9b93c', '#5b2a86'];
function raceStand() {
  const st = $('.rw-stand'),
    r = st.getBoundingClientRect();
  if (!r.height) return;
  const n = Math.max(4, Math.round(((r.width / 2) * 100) / r.height / 120)), // bays of 120 across one half
    W = n * 120;
  if (st.dataset.w === String(W)) return;
  st.dataset.w = W;
  let seed = 11,
    fans = '',
    k = 0,
    posts = '';
  const rnd = m => (seed = (seed * 16807) % 2147483647) % m;
  // each row is three groups that hop one after another, so a cheer moves 9 things and not hundreds
  for (let row = 0; row < 3; row++) {
    const hop = ['', '', ''];
    for (let x = 10 + row * 5; x < W - 4; x += 20) {
      if (rnd(9) === 0) continue; // an empty seat
      const c = FAN_COL[rnd(7)],
        y = 46 + row * 20,
        skin = FAN_SKIN[rnd(5)],
        up = rnd(3);
      hop[k++ % 3] += `<g transform="translate(${x} ${y})">${
        up === 0
          ? `<path d="M-6 6L-10 -9M6 6L10 -9" stroke="${skin}" stroke-width="3.4" stroke-linecap="round"/>`
          : up === 1
            ? `<path d="M6 6L11 -8" stroke="${skin}" stroke-width="3.4" stroke-linecap="round"/><path d="M11 -9V-22L22 -18L11 -13" fill="${FAN_COL[rnd(7)]}" stroke="#ddd" stroke-width="1"/>`
            : ''
      }<path d="M-8 16V8Q-8 2 0 2T8 8V16Z" fill="${c}"/><circle cy="-4" r="6.2" fill="${skin}"/><path d="M-6.4 -4A6.4 6.4 0 0 1 6.4 -4Q0 -8 -6.4 -4Z" fill="${FAN_HAIR[rnd(5)]}"/></g>`;
    }
    fans += hop.map((h, i) => `<g class="fans f${i}">${h}</g>`).join('');
  }
  for (let b = 0; b < n; b++) {
    const c = ['#ff5e7e', '#ffd23f', '#4cc9f0'][b % 3];
    posts += `<rect x="${b * 120 + 57}" y="14" width="5" height="70" fill="#8d86c4"/><path d="M${b * 120 + 60} 0V14" stroke="#ddd" stroke-width="2.4"/><path d="M${b * 120 + 60} 0l15 4-15 4z" fill="${c}"/>`;
  }
  const half = `<svg viewBox="0 0 ${W} 100" preserveAspectRatio="none"><rect y="20" width="${W}" height="80" fill="#2f2a55"/><path d="M0 56H${W}V60H0ZM0 76H${W}V80H0Z" fill="#463f7a"/>${posts}<rect y="12" width="${W}" height="11" fill="#ff5e7e"/><rect y="20" width="${W}" height="3" fill="#c93f60"/>${fans}<rect y="92" width="${W}" height="8" fill="#231f42"/></svg>`;
  st.innerHTML = half + half;
}
addEventListener('resize', () => theme === 'race' && raceStand());

// ---------- music: an 8-bit driving song (square lead, pumping bass, 16th arps, noise drums) ----------
function playChipRace() {
  const bus = musicBus(0.25);
  if (!bus) return () => {};
  const a = bus.a,
    lp = a.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 3600;
  lp.connect(bus.out);
  const nb = a.createBuffer(1, a.sampleRate * 0.3, a.sampleRate),
    nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const sq = (m, t, d, vol, type) => {
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = type || 'square';
    o.frequency.value = midi(m);
    g.gain.setValueAtTime(vol, t);
    g.gain.setValueAtTime(vol, t + d * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(lp);
    o.start(t);
    o.stop(t + d + 0.02);
  };
  const hit = (t, d, vol, hp) => {
    const s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    s.buffer = nb;
    f.type = 'highpass';
    f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f);
    f.connect(g);
    g.connect(lp);
    s.start(t);
    s.stop(t + d + 0.02);
  };
  const kick = t => {
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.09);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g);
    g.connect(lp);
    o.start(t);
    o.stop(t + 0.14);
  };
  const CH = { Am: [45, [57, 60, 64]], F: [41, [53, 57, 60]], C: [48, [52, 55, 60]], G: [43, [55, 59, 62]] },
    PROG = ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G'];
  const MEL = [
    [
      [76, 2],
      [76, 2],
      [79, 2],
      [81, 2],
      [79, 2],
      [76, 2],
      [74, 2],
      [76, 2],
    ],
    [
      [77, 4],
      [76, 2],
      [74, 2],
      [72, 4],
      [74, 4],
    ],
    [
      [72, 2],
      [76, 2],
      [79, 2],
      [84, 2],
      [83, 2],
      [79, 2],
      [76, 2],
      [79, 2],
    ],
    [
      [79, 6],
      [77, 2],
      [79, 4],
      [74, 4],
    ],
    [
      [81, 2],
      [81, 2],
      [84, 2],
      [81, 2],
      [79, 2],
      [76, 2],
      [79, 2],
      [81, 2],
    ],
    [
      [84, 4],
      [83, 2],
      [81, 2],
      [77, 4],
      [81, 4],
    ],
    [
      [79, 2],
      [76, 2],
      [72, 2],
      [76, 2],
      [79, 2],
      [84, 2],
      [88, 4],
    ],
    [
      [86, 2],
      [83, 2],
      [79, 2],
      [74, 2],
      [79, 8],
    ],
  ];
  const s16 = 60 / 152 / 4,
    bar = s16 * 16;
  let t0 = a.currentTime + 0.2,
    n = 0,
    alive = true;
  const doBar = (i, t) => {
    const [root, tri] = CH[PROG[i % 8]];
    for (let k = 0; k < 8; k++) sq(root + (k % 2 ? 12 : 0), t + k * 2 * s16, s16 * 1.7, 0.045); // pumping octave bass
    for (let k = 0; k < 16; k++) sq(tri[k % 3] + 12, t + k * s16, s16 * 0.8, 0.012); // fast arpeggio
    for (let b = 0; b < 4; b++) {
      kick(t + b * 4 * s16);
      if (b % 2) hit(t + b * 4 * s16, 0.12, 0.05, 1500);
    } // kick every beat, snare on 2 and 4
    for (let k = 0; k < 8; k++) hit(t + k * 2 * s16 + s16, 0.03, 0.02, 7000); // off-beat hats
    if (i >= 2) {
      let bt = 0;
      MEL[i % 8].forEach(([m, len]) => {
        if (m) sq(m, t + bt * s16, len * s16 * 0.92, 0.035);
        bt += len;
      });
    }
  };
  const iv = setInterval(() => {
    if (!alive) return;
    const now = a.currentTime;
    while (t0 + n * bar < now + 0.5) {
      doBar(n, t0 + n * bar);
      n++;
    }
  }, 60);
  return () => {
    alive = false;
    clearInterval(iv);
    bus.stop();
  };
}
registerChannel('race', {
  music() {
    return playChipRace();
  },
  name: 'Racing',
  thumb: `<defs><linearGradient id="tR" x2="0" y2="1"><stop offset="0" stop-color="#3b1f6e"/><stop offset=".7" stop-color="#ff6f61"/></linearGradient></defs><rect width="160" height="100" fill="url(#tR)"/><circle cx="80" cy="54" r="24" fill="#ffd23f"/><path d="M0 66L30 48L54 62L84 44L114 60L140 50L160 60V70H0Z" fill="#2a1a4a"/><rect y="68" width="160" height="32" fill="#33334a"/><rect y="68" width="160" height="4" fill="#e4e4ee"/><path d="M8 85h18M44 85h18M80 85h18M116 85h18" stroke="#ffd23f" stroke-width="3"/><path d="M40 86Q42 76 58 75L80 74Q90 64 106 64L114 72L126 75Q134 77 134 84V88H40Z" fill="#1e7be0"/><circle cx="95" cy="66" r="7" fill="#f4f6fb"/><path d="M88.5 63Q95 55 102 60" stroke="#e63946" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="98" cy="67" rx="3.6" ry="3.4" fill="#ffd23f"/><rect x="90" y="64" width="12" height="3" rx="1.5" fill="#33334a"/><path d="M84 73Q92 66 104 66L110 72Z" fill="#bfe9ff" opacity=".85"/><circle cx="60" cy="89" r="8" fill="#1d1d26"/><circle cx="116" cy="89" r="8" fill="#1d1d26"/><circle cx="60" cy="89" r="3" fill="#ccc"/><circle cx="116" cy="89" r="3" fill="#ccc"/><circle cx="68" cy="80" r="5" fill="#fff"/><text x="68" y="83" font-size="7" font-weight="700" text-anchor="middle" fill="#12304a">1</text>`,
  label: 'Race cam 2',
  lead: 'Listen carefully and win the race!',
  win: '1st place! You won the race!',
  soso: 'Great race!',
  again: 'Race again',
  endings: [['plain', 'Finish + night drive']],
  reset() {
    raceReset();
  },
  sync() {
    raceSync();
  },
  idle() {
    raceStand();
    posEl.textContent = 'P' + (S.perGame + 1);
    showRival(0, false);
  },
  reward() {
    raceReward();
  },
  pickEnding(perfect) {
    return perfect ? 'plain' : '';
  },
  finish(perfect, mode) {
    raceFinish(perfect, mode);
    return perfect ? FIN.night + 10900 : 900;
  },
});

window.__race = { pass: m => racePass(m) }; // for tests
