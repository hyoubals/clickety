// ================= train channel =================
// A little train runs a zigzag line to the station. Each first-try correct answer moves
// it good/n of the way. Up to three stops sit on whole steps along the line; when the
// train pulls up to one, the child gets a job to do in play time (load the crate, fill
// the water, throw the switch). A job left undone is done for them when the train leaves.
const trWorld = $('#trainWorld'),
  trSvg = $('#trSvg'),
  trCarsG = $('#trCars'),
  trFx = $('#trFx');
const TR = {
  s: 0,
  s0: 0,
  s1: 1,
  L: 1,
  E: 60,
  k: 0.6,
  stops: [],
  done: {},
  timers: [],
  ending: false,
  raf: 0,
};
const trAt = (ms, fn) => TR.timers.push(setTimeout(fn, ms));
const trP = () => (G ? Math.min(1, G.good / (G.n || 8)) : 0);
const trS = p => TR.s0 + (TR.s1 - TR.s0) * p;
const TR_ACTS = [
  ['cargo', '#trCargo', 'load the crate'],
  ['water', '#trTower', 'fill the water'],
  ['switch', '#trSwitch', 'throw the switch'],
];

const ENGINE = `<g class="body"><rect x="-48" y="-18" width="94" height="9" rx="3" fill="#2b2b2b"/>
  <rect x="-12" y="-46" width="54" height="30" rx="13" fill="#e63946"/><rect x="-12" y="-38" width="54" height="5" fill="#ffd23f"/>
  <rect x="25" y="-64" width="11" height="20" fill="#333"/><rect x="22" y="-68" width="17" height="6" rx="2" fill="#333"/><circle cx="10" cy="-48" r="6" fill="#ffd23f"/>
  <rect x="-48" y="-62" width="38" height="48" rx="5" fill="#3a86ff"/><rect x="-52" y="-68" width="46" height="9" rx="3" fill="#1d3b6e"/><rect x="-40" y="-56" width="20" height="15" rx="3" fill="#bfe9ff"/>
  <circle cx="-30" cy="-48" r="2.6" fill="#12304a"/><circle cx="-23" cy="-48" r="2.6" fill="#12304a"/>
  <path d="M42-16L56-3H42Z" fill="#ffd23f"/><circle cx="44" cy="-34" r="5" fill="#fff6c2"/></g>
  <g fill="#2b2b2b"><circle cx="-32" cy="-6" r="9"/><circle cx="-6" cy="-6" r="9"/><circle cx="22" cy="-6" r="9"/></g><g fill="#ffd23f"><circle cx="-32" cy="-6" r="3"/><circle cx="-6" cy="-6" r="3"/><circle cx="22" cy="-6" r="3"/></g>`;
const CAR =
  c => `<g class="load"><rect x="-20" y="-56" width="40" height="24" rx="4" fill="#c98a4f" stroke="#8a5a35" stroke-width="3"/><path d="M-18-54L18-34" stroke="#8a5a35" stroke-width="3"/></g>
  <rect x="-40" y="-36" width="80" height="24" rx="5" fill="${c}"/><rect x="-40" y="-36" width="80" height="6" rx="3" fill="rgba(255,255,255,.35)"/><rect x="-42" y="-14" width="84" height="6" rx="3" fill="#2b2b2b"/>
  <g fill="#2b2b2b"><circle cx="-24" cy="-6" r="8"/><circle cx="24" cy="-6" r="8"/></g><g fill="#ffd23f"><circle cx="-24" cy="-6" r="2.6"/><circle cx="24" cy="-6" r="2.6"/></g>`;
trCarsG.innerHTML = `<g class="trCar" id="trCar2">${CAR('#3a86ff')}</g><g class="trCar" id="trCar1">${CAR('#ffd23f')}</g><g class="trEngine" id="trEngine">${ENGINE}</g>`;
const TR_VEH = [
  ['#trEngine', 0],
  ['#trCar1', 0.98],
  ['#trCar2', 1.86],
];

// ---------- the line ----------
function trBuild() {
  const r = trWorld.getBoundingClientRect(),
    w = r.width,
    h = r.height;
  if (!w) return false;
  const E = (TR.E = Math.max(46, Math.min(w * 0.085, h * 0.11, 96)));
  TR.k = E / 100;
  const y0 = h * 0.25,
    y1 = h * 0.44,
    y2 = h * 0.63,
    xL = w * 0.06,
    xR = w * 0.94,
    r1 = (y1 - y0) / 2,
    r2 = (y2 - y1) / 2;
  const d = `M${xL} ${y0}L${xR - r1} ${y0}A${r1} ${r1} 0 0 1 ${xR - r1} ${y1}L${xL + r2} ${y1}A${r2} ${r2} 0 0 0 ${xL + r2} ${y2}L${xR} ${y2}`;
  const ties = $('#trTies'),
    rails = $('#trRails'),
    gap = $('#trGap');
  [ties, rails, gap].forEach(p => p.setAttribute('d', d));
  ties.setAttribute('stroke-width', E * 0.36);
  ties.setAttribute('stroke-dasharray', `${E * 0.07} ${E * 0.15}`);
  rails.setAttribute('stroke-width', E * 0.24);
  gap.setAttribute('stroke-width', E * 0.13);
  TR.path = rails;
  TR.L = rails.getTotalLength();
  TR.s0 = E * 2.3;
  TR.s1 = TR.L - E * 0.7;
  // stops on whole steps along the line
  const n = G ? G.n : 8,
    ks = [];
  [0.25, 0.5, 0.75].forEach(f => {
    const k = Math.min(n - 1, Math.max(1, Math.round(n * f)));
    if (n >= 2 && !ks.includes(k)) ks.push(k);
  });
  TR.stops = ks.map((k, i) => ({ k, act: TR_ACTS[i][0], el: $(TR_ACTS[i][1]), name: TR_ACTS[i][2] }));
  TR_ACTS.forEach(([a, sel]) => {
    $(sel).style.display = TR.stops.some(s => s.act === a) ? '' : 'none';
  });
  TR.stops.forEach(st => {
    const p = TR.path.getPointAtLength(trS(st.k / n)),
      q = TR.path.getPointAtLength(trS(st.k / n) + E * 0.6);
    st.el.style.left = q.x + 'px';
    st.el.style.top = p.y - E * 0.42 + 'px';
  });
  const st = $('#trStation'),
    e = TR.path.getPointAtLength(TR.s1 - E * 0.4);
  st.style.left = e.x - st.offsetWidth * 0.5 + 'px';
  st.style.top = e.y - st.offsetHeight - E * 0.25 + 'px';
  return true;
}
function trPt(s) {
  return TR.path.getPointAtLength(Math.max(0, Math.min(TR.L, s)));
}
function trPlace(s) {
  if (s === undefined) s = TR.s;
  TR_VEH.forEach(([sel, off]) => {
    const a = trPt(s - off * TR.E),
      b = trPt(s - off * TR.E + 1),
      ang = Math.atan2(b.y - a.y, b.x - a.x),
      flip = Math.cos(ang) < -0.01,
      k = TR.k;
    $(sel).setAttribute(
      'transform',
      `translate(${a.x} ${a.y}) rotate(${(ang * 180) / Math.PI}) scale(${k} ${flip ? -k : k})`
    );
    if (sel === '#trEngine') {
      TR.ang = ang;
      TR.flip = flip;
      TR.eng = a;
    }
  });
}
function trChimney() {
  const a = TR.ang || 0,
    f = TR.flip ? -1 : 1,
    lx = 30 * TR.k,
    ly = -70 * TR.k * f;
  return [TR.eng.x + lx * Math.cos(a) - ly * Math.sin(a), TR.eng.y + lx * Math.sin(a) + ly * Math.cos(a)];
}
function trPuff(big) {
  if (!TR.eng) return;
  const [x, y] = trChimney(),
    s = document.createElement('i');
  s.className = 'trPuff';
  if (big) {
    s.style.width = s.style.height = '30px';
  }
  s.style.left = x - 9 + 'px';
  s.style.top = y - 9 + 'px';
  s.style.setProperty('--dx', Math.random() * 30 - 15 + 'px');
  trFx.appendChild(s);
  setTimeout(() => s.remove(), 1300);
}
const trWhistle = (t, d) => {
  [587, 740].forEach(f => {
    tone(f, t || 0, d || 0.6, 'sine', 0.09);
    tone(f * 2, t || 0, d || 0.6, 'sine', 0.02);
  });
  noiseBurst(d || 0.6, 0.03, t || 0);
};
function trMove(to, done) {
  cancelAnimationFrame(TR.raf);
  const from = TR.s,
    dest = trS(to),
    d = dest - from;
  if (Math.abs(d) < 1) {
    trPlace();
    if (done) done();
    return;
  }
  TR.s = dest;
  const ms = 800 + Math.min(1, Math.abs(d) / (TR.s1 - TR.s0)) * 2600,
    t0 = performance.now();
  let last = 0,
    beat = 0;
  const step = now => {
    const k = Math.min(1, (now - t0) / ms),
      e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    trPlace(from + d * e);
    if (now - last > 200) {
      last = now;
      trPuff();
      noiseBurst(0.06, beat++ % 2 ? 0.06 : 0.1);
    }
    if (k < 1) TR.raf = requestAnimationFrame(step);
    else {
      noiseBurst(0.45, 0.06);
      if (done) done();
    }
  };
  TR.raf = requestAnimationFrame(step);
}

// ---------- jobs at the stops ----------
function trDo(st, auto) {
  if (TR.done[st.act]) return;
  TR.done[st.act] = true;
  st.el.classList.remove('ready');
  if (st.act === 'cargo') {
    const c = st.el.getBoundingClientRect(),
      w = trWorld.getBoundingClientRect(),
      f = document.createElement('div');
    f.className = 'trCrateFly';
    f.style.width = c.width + 'px';
    f.style.height = c.height + 'px';
    f.style.left = c.left - w.left + 'px';
    f.style.top = c.top - w.top + 'px';
    trFx.appendChild(f);
    st.el.classList.add('done');
    const car = $('#trCar1').getBoundingClientRect();
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        f.style.left = car.left - w.left + car.width / 2 - c.width / 2 + 'px';
        f.style.top = car.top - w.top - c.height * 0.4 + 'px';
      })
    );
    sweep(300, 700, 0.5, 'triangle', 0.06);
    setTimeout(
      () => {
        f.remove();
        $('#trCar1').classList.add('loaded');
        tone(180, 0, 0.12, 'square', 0.1, 120);
        noiseBurst(0.1, 0.14);
        if (!auto) ding(0.1);
      },
      auto ? 820 : 820
    );
  }
  if (st.act === 'water') {
    st.el.classList.add('pour');
    for (let i = 0; i < 8; i++) noiseBurst(0.18, 0.05, i * 0.16);
    setTimeout(() => {
      st.el.classList.remove('pour');
      trPuff(1);
      trPuff(1);
      if (!auto) {
        ding(0);
        trWhistle(0.2, 0.3);
      }
    }, 1500);
  }
  if (st.act === 'switch') {
    st.el.classList.add('done');
    tone(220, 0, 0.08, 'square', 0.1);
    noiseBurst(0.06, 0.14);
    tone(1319, 0.25, 0.2, 'sine', 0.08);
    if (!auto) ding(0.35);
  }
  if (!auto) logTap('train job: ' + st.name);
}
function trMarkReady() {
  const good = G ? G.good : 0;
  TR.stops.forEach(st => {
    st.el.classList.toggle('ready', st.k === good && !TR.done[st.act] && !TR.ending);
  });
}
function trCatchUp(upTo, quiet) {
  TR.stops.forEach(st => {
    if (st.k <= upTo && !TR.done[st.act]) {
      if (quiet) {
        TR.done[st.act] = true;
        st.el.classList.remove('ready');
        if (st.act === 'cargo') {
          st.el.classList.add('done');
          $('#trCar1').classList.add('loaded');
        }
        if (st.act === 'switch') st.el.classList.add('done');
      } else trDo(st, true);
    }
  });
}

function trReward(tile) {
  const to = trP(),
    before = G.good - 1;
  flyFood(
    tile,
    () => {
      const waiting = TR.stops.find(st => st.k <= before && !TR.done[st.act]);
      const go = () =>
        trMove(to, () => {
          trWhistle(0, 0.25);
          trMarkReady();
          if (TR.stops.some(st => st.k === G.good && !TR.done[st.act]))
            [784, 988].forEach((f, i) => tone(f, 0.4 + i * 0.15, 0.18, 'sine', 0.08));
        });
      if (waiting) {
        trDo(waiting, true);
        setTimeout(go, waiting.act === 'water' ? 1500 : 900);
      } else go();
    },
    { svg: COAL_SVG, target: () => $('#trEngine').getBoundingClientRect(), noMouth: 1 }
  );
}
const COAL_SVG =
  '<circle cx="50" cy="50" r="40" fill="#ffd23f"/><path d="M50 22l7 18 19 1-15 12 5 19-16-11-16 11 5-19-15-12 19-1z" fill="#fff"/>';
const TRAIN_POLKA = {
  bpm: 116,
  beats: 2,
  vol: 0.12,
  echo: 0.22,
  fb: 0.18,
  wet: 0.16,
  lowpass: 2800,
  stacc: 0.7,
  noVib: true,
  chords: { G: [43, 59, 62, 67], D7: [38, 57, 60, 66], C: [36, 55, 60, 64] },
  bars: [
    [
      'G',
      [
        [67, 1],
        [71, 1],
      ],
    ],
    [
      'G',
      [
        [74, 1],
        [71, 1],
      ],
    ],
    [
      'D7',
      [
        [72, 1],
        [69, 1],
      ],
    ],
    ['G', [[71, 2]]],
    [
      'G',
      [
        [67, 1],
        [71, 1],
      ],
    ],
    [
      'C',
      [
        [76, 1],
        [72, 1],
      ],
    ],
    [
      'D7',
      [
        [69, 1],
        [72, 1],
      ],
    ],
    ['G', [[67, 2]]],
    [
      'C',
      [
        [72, 0.5],
        [74, 0.5],
        [76, 1],
      ],
    ],
    [
      'G',
      [
        [74, 1],
        [71, 1],
      ],
    ],
    [
      'D7',
      [
        [72, 0.5],
        [71, 0.5],
        [69, 1],
      ],
    ],
    ['G', [[71, 2]]],
    [
      'C',
      [
        [76, 1],
        [72, 1],
      ],
    ],
    [
      'G',
      [
        [71, 1],
        [74, 1],
      ],
    ],
    [
      'D7',
      [
        [66, 1],
        [69, 1],
      ],
    ],
    ['G', [[67, 2]]],
  ],
};

function trBurst(x, y, n) {
  const cols = ['#ffd23f', '#e63946', '#3a86ff', '#8fd14f', '#ff8c42', '#fff'];
  for (let i = 0; i < (n || 24); i++) {
    const b = document.createElement('i');
    b.className = 'trBoom';
    b.style.background = cols[i % cols.length];
    b.style.left = x + 'px';
    b.style.top = y + 'px';
    const a = Math.random() * 6.28,
      d = 50 + Math.random() * 90;
    b.style.setProperty('--dx', Math.cos(a) * d + 'px');
    b.style.setProperty('--dy', Math.sin(a) * d + 'px');
    trFx.appendChild(b);
    setTimeout(() => b.remove(), 1150);
  }
}
function trainFinish(perfect, mode) {
  TR.ending = true;
  TR.timers.forEach(clearTimeout);
  TR.timers = [];
  TR.stops.forEach(st => st.el.classList.remove('ready'));
  if (!perfect) {
    trWhistle(0, 0.3);
    trPuff(1);
    return 900;
  }
  app.classList.add('biting');
  trCatchUp(99, true);
  trMove(1, () => {});
  const stn = () => {
    const r = $('#trStation').getBoundingClientRect(),
      w = trWorld.getBoundingClientRect();
    return [r.left - w.left + r.width / 2, r.top - w.top];
  };
  const arrive = Math.max(300, 800 + Math.min(1, Math.abs(TR.s1 - TR.s) / (TR.s1 - TR.s0)) * 2600);
  trAt(arrive, () => {
    trWhistle(0, 0.5);
    trWhistle(0.7, 0.9);
    trWorld.classList.add('party');
    for (let i = 0; i < 4; i++) setTimeout(() => trPuff(1), i * 180);
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.1 + i * 0.1, 0.5, 'triangle', 0.1));
    [523, 659, 784].forEach(f => tone(f, 1.6, 1.2, 'sine', 0.06));
  });
  if (mode === 'fireworks') {
    [0, 1, 2, 3, 4, 5].forEach(i =>
      trAt(arrive + 1600 + i * 480, () => {
        const [x, y] = stn();
        trBurst(x + (Math.random() - 0.5) * trWorld.offsetWidth * 0.6, y - 40 - Math.random() * 90, 30);
        sweep(300, 1400, 0.3, 'sine', 0.05);
        noiseBurst(0.25, 0.12, 0.3);
      })
    );
    trAt(arrive + 4800, () => {
      trWhistle(0, 0.25);
      trWhistle(0.35, 0.25);
      trWhistle(0.7, 0.6);
    });
    return arrive + 6400;
  }
  trAt(arrive + 1200, () => {
    const [x, y] = stn();
    trBurst(x, y, 36);
  });
  return arrive + 3400;
}
function trainReset() {
  TR.timers.forEach(clearTimeout);
  TR.timers = [];
  TR.ending = false;
  cancelAnimationFrame(TR.raf);
  TR.done = {};
  TR_ACTS.forEach(([, sel]) => $(sel).classList.remove('ready', 'done', 'pour'));
  $('#trCar1').classList.remove('loaded');
  trWorld.classList.remove('party');
  trFx.innerHTML = '';
  if (trBuild()) {
    TR.s = trS(0);
    trPlace();
  }
}
function trainSync() {
  if (TR.ending) return;
  if (!trBuild()) return;
  cancelAnimationFrame(TR.raf);
  const good = G ? G.good : 0;
  trCatchUp(good - 1, true);
  TR.s = trS(trP());
  trPlace();
  trMarkReady();
}

// ---------- taps ----------
TR_ACTS.forEach(([a, sel]) =>
  $(sel).addEventListener('pointerdown', () => {
    ac();
    const st = TR.stops.find(s => s.act === a);
    if (st && $(sel).classList.contains('ready')) trDo(st, false);
    else {
      retrigger($(sel), 'pour', a === 'water' ? 600 : 0);
      tone(300, 0, 0.08, 'triangle', 0.06);
      logTap(a);
    }
  })
);
trCarsG.addEventListener('pointerdown', () => {
  ac();
  trWhistle(0, 0.45);
  trPuff(1);
  retrigger($('#trEngine'), 'toot', 500);
  logTap('whistle');
});
$('#trCow').addEventListener('pointerdown', () => {
  ac();
  retrigger($('#trCow'), 'moo', 900);
  sweep(190, 140, 0.9, 'sawtooth', 0.05);
  sweep(380, 280, 0.9, 'sine', 0.03);
  logTap('cow');
});
addEventListener('resize', () => {
  if (theme === 'train' && !TR.ending) {
    trBuild();
    TR.s = trS(trP());
    trPlace();
  }
});

registerChannel('train', {
  name: 'Train',
  thumb: `<rect width="160" height="100" fill="#bfe8ff"/><circle cx="136" cy="18" r="9" fill="#ffd23f"/><path d="M0 58Q30 34 62 50T124 44T160 48V100H0Z" fill="#a5d88d"/><path d="M0 70Q40 56 90 66T160 62V100H0Z" fill="#8cc97a"/><rect x="2" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="14" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="26" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="38" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="50" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="62" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="74" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="86" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="98" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="110" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="122" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="134" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="146" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="158" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><path d="M0 82H160M0 88H160" stroke="#8e97aa" stroke-width="2.5"/><g><circle cx="60" cy="22" r="5" fill="#fff" opacity=".9"/><circle cx="68" cy="14" r="6.5" fill="#fff" opacity=".8"/><circle cx="78" cy="8" r="8" fill="#fff" opacity=".7"/><rect x="54" y="30" width="10" height="16" rx="2" fill="#33334a"/><rect x="51" y="28" width="16" height="5" rx="2" fill="#4a4a5e"/><rect x="44" y="44" width="44" height="26" rx="11" fill="#e63946"/><rect x="44" y="56" width="44" height="14" rx="6" fill="#c9343a"/><rect x="50" y="46" width="30" height="4" rx="2" fill="#ff8c7f"/><circle cx="44" cy="57" r="9" fill="#ffd23f"/><circle cx="44" cy="57" r="5" fill="#fff6c2"/><rect x="86" y="30" width="34" height="40" rx="5" fill="#3a86ff"/><rect x="86" y="62" width="34" height="8" rx="3" fill="#2f6fd6"/><rect x="92" y="36" width="22" height="14" rx="4" fill="#bfe9ff"/><rect x="82" y="26" width="42" height="7" rx="3" fill="#33334a"/><path d="M30 72L42 62V74Z" fill="#9aa3b5"/><g fill="#33334a"><circle cx="56" cy="76" r="8"/><circle cx="76" cy="76" r="8"/><circle cx="104" cy="74" r="10"/></g><g fill="#cfd6e4"><circle cx="56" cy="76" r="3"/><circle cx="76" cy="76" r="3"/><circle cx="104" cy="74" r="4"/></g><path d="M56 76H104" stroke="#9aa3b5" stroke-width="3"/></g>`,
  label: 'Train cam 7',
  lead: 'Listen carefully and drive the train!',
  win: 'All aboard! We made it!',
  soso: 'Great driving!',
  again: 'Ride again',
  endings: [
    ['plain', 'Arrive at the station'],
    ['fireworks', 'Station fireworks'],
  ],
  init() {
    trainReset();
  },
  reset() {
    trainReset();
  },
  sync() {
    trainSync();
  },
  idle() {
    trainSync();
  },
  reward(tile) {
    trReward(tile);
  },
  music() {
    return playSong(TRAIN_POLKA);
  },
  pickEnding(perfect) {
    if (!perfect) return '';
    return Math.random() < 0.15 ? 'fireworks' : 'plain';
  },
  finish(perfect, mode) {
    return trainFinish(perfect, mode);
  },
});
