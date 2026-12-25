// ================= dino channel =================
// Original stompy march in C, 2/4: tuba oom-pah under a bouncy, short lead.
const DINO_MARCH = {
  bpm: 116,
  beats: 2,
  vol: 0.12,
  echo: 0.18,
  fb: 0.15,
  wet: 0.12,
  lowpass: 2600,
  lead: 'square',
  leadVol: 0.09,
  stacc: 0.6,
  noVib: 1,
  chords: {
    C: [36, 55, 60, 64],
    F: [41, 57, 60, 65],
    G7: [43, 55, 59, 65],
    Am: [45, 57, 60, 64],
    Dm: [38, 57, 62, 65],
  },
  bars: [
    [
      'C',
      [
        [60, 0.5],
        [64, 0.5],
        [67, 1],
      ],
    ],
    [
      'C',
      [
        [67, 0.5],
        [64, 0.5],
        [60, 1],
      ],
    ],
    [
      'G7',
      [
        [62, 0.5],
        [65, 0.5],
        [71, 0.5],
        [67, 0.5],
      ],
    ],
    [
      'C',
      [
        [72, 1],
        [0, 1],
      ],
    ],
    [
      'C',
      [
        [60, 0.5],
        [64, 0.5],
        [67, 0.5],
        [72, 0.5],
      ],
    ],
    [
      'F',
      [
        [69, 0.5],
        [72, 0.5],
        [77, 1],
      ],
    ],
    [
      'G7',
      [
        [74, 0.5],
        [71, 0.5],
        [67, 0.5],
        [65, 0.5],
      ],
    ],
    [
      'C',
      [
        [64, 1],
        [60, 1],
      ],
    ],
    [
      'Am',
      [
        [69, 0.5],
        [69, 0.5],
        [72, 1],
      ],
    ],
    [
      'Dm',
      [
        [74, 0.5],
        [74, 0.5],
        [77, 1],
      ],
    ],
    [
      'G7',
      [
        [79, 0.5],
        [77, 0.5],
        [74, 0.5],
        [71, 0.5],
      ],
    ],
    [
      'C',
      [
        [72, 1],
        [67, 1],
      ],
    ],
    [
      'F',
      [
        [65, 0.5],
        [69, 0.5],
        [72, 0.5],
        [69, 0.5],
      ],
    ],
    [
      'C',
      [
        [67, 0.5],
        [64, 0.5],
        [60, 1],
      ],
    ],
    [
      'G7',
      [
        [62, 0.5],
        [67, 0.5],
        [71, 0.5],
        [74, 0.5],
      ],
    ],
    [
      'C',
      [
        [72, 1],
        [0, 1],
      ],
    ],
  ],
};
// Build-then-smash: each first-try correct answer adds bricks to one of several
// designs; a perfect game ends with the toy dino smashing it.
const dinoEl = $('#dino'),
  dwEl = $('#dinoWorld'),
  dwC = $('#dwCity'),
  dwx = dwC.getContext('2d'),
  heliEl = $('#dwHeli');
const BRICK_COL = {
  r: '#e63946',
  y: '#ffd23f',
  b: '#3a86ff',
  g: '#43b05c',
  w: '#f4f4f4',
  o: '#ff8c42',
  k: '#9aa3b5',
  p: '#b17cf0',
  c: '#4cc9f0',
};
// 16 columns, top row first. Letters are brick colors; ^ roof/nose, | pole, > flag, * light, . empty.
const DESIGNS = {
  skyscrapers: [
    '......*.........',
    '......|.........',
    '.....ccc........',
    '.....bbb........',
    '.....ccc....oo..',
    '.rr..bbb...oooo.',
    '.ww..ccc...yyyy.',
    '.rr..bbb...oooo.',
    '.ww..ccc...yyyy.',
    '.rr..bbb...oooo.',
    '.ww..ccc...yyyy.',
    'kkkkkkkkkkkkkkkk',
  ],
  castle: [
    '..|>.......|>...',
    '..|........|....',
    '.k..k.....k..k..',
    '.kkkk.....kkkk..',
    '.kcck.w.w.kcck..',
    '.kkkkwwwwwkkkk..',
    '.kkkkwwwwwkkkk..',
    '.kkkkww.wwkkkk..',
    '.kkkkww.wwkkkk..',
    'gggggggggggggggg',
  ],
  temple: [
    '.......^^.......',
    '......yyyy......',
    '.....oooooo.....',
    '....yyyyyyyy....',
    '...oooooooooo...',
    '..yyyyyyyyyyyy..',
    '.oooooooooooooo.',
    'rrrrrrrrrrrrrrrr',
  ],
  rocket: [
    '......^^^^......',
    '......wwww......',
    '......wccw......',
    '......wwww......',
    '......rrrr......',
    '......wwww......',
    '......wwww......',
    '.....rwwwwr.....',
    '....rrwwwwrr....',
    '....rr.oo.rr....',
    '..kkkkkkkkkkkk..',
  ],
  tower: [
    '.......*........',
    '.......|........',
    '.......rr.......',
    '.......ww.......',
    '......rrrr......',
    '......wwww......',
    '.....rrrrrr.....',
    '.....wwwwww.....',
    '....rrrrrrrr....',
    '....ww....ww....',
    '...rrr....rrr...',
    '...ww......ww...',
    'kkkkkkkkkkkkkkkk',
  ],
  house: [
    '.......^^.......',
    '......rrrr......',
    '.....rrrrrr.....',
    '....rrrrrrrr....',
    '...rrrrrrrrrr...',
    '..rrrrrrrrrrrr..',
    '..yyyyyyyyyyyy..',
    '..yccyyyyyyccy..',
    '..yccyybbyyccy..',
    '..yyyyybbyyyyy..',
    '..yyyyybbyyyyy..',
    'gggggggggggggggg',
  ],
  rainbow: [
    '....rrrrrrrr....',
    '..rrrroooorrrr..',
    '.rrooyyyyyyoorr.',
    'rrooyggggggyoorr',
    'rroygbbppbbgyorr',
    'roygbpp..ppbgyor',
    'roygbp....pbgyor',
    'wwwwwww..wwwwwww',
  ],
  sailboat: [
    '.......|>.......',
    '.......|........',
    '......w|w.......',
    '.....ww|ww......',
    '....www|www.....',
    '...wwww|wwww....',
    '..wwwww|wwwww...',
    '.......|........',
    '.oooooooooooooo.',
    '..oyoooyoooyoo..',
    '...oooooooooo...',
    'cccccccccccccccc',
  ],
  bus: [
    '................',
    '.yyyyyyyyyyyyy..',
    '.yccyccyccyccyy.',
    '.yccyccyccyccyyy',
    '.yyyyyyyyyyyyyyy',
    '.kkkkkkkkkkkkkkk',
    '.yyyyyyyyyyyyyyr',
    '.ykkkyyyyyykkkyy',
    '..kkk......kkk..',
    'kkkkkkkkkkkkkkkk',
  ],
};
// rainbow order for the secret "sorted piles" ending
const SORT_ORDER = [
  '#e63946',
  '#ff8c42',
  '#ffd23f',
  '#43b05c',
  '#4cc9f0',
  '#3a86ff',
  '#b17cf0',
  '#f4f4f4',
  '#9aa3b5',
];
function parseDesign(rows) {
  const H = rows.length,
    out = [];
  rows.forEach((line, i) => {
    const r = H - 1 - i;
    let c = 0;
    while (c < line.length) {
      const ch = line[c];
      if (ch === '.') {
        c++;
        continue;
      }
      let L = 1;
      while (c + L < line.length && line[c + L] === ch) L++;
      if ('|*>'.includes(ch)) for (let k = 0; k < L; k++) out.push({ c: c + k, r, w: 1, kind: ch });
      else if (ch === '^') out.push({ c, r, w: L, kind: '^', col: '#e63946' });
      else {
        let x = c,
          rem = L,
          first = r % 2 ? 2 : 4;
        while (rem > 0) {
          const w = Math.min(rem, first);
          out.push({ c: x, r, w, kind: 'b', col: BRICK_COL[ch] || '#ccc' });
          x += w;
          rem -= w;
          first = 4;
        }
      }
      c += L;
    }
  });
  return { rows: H, bricks: out.sort((a, b) => a.r - b.r || a.c - b.c) };
}
const DW = {
  name: '',
  d: null,
  shown: 0,
  drops: {},
  debris: null,
  remix: null,
  sort: null,
  wob: 0,
  raf: 0,
  timers: [],
  ending: false,
  spark: 0,
  lay: null,
};
function dwAt(ms, fn) {
  DW.timers.push(setTimeout(fn, ms));
}
function dwPick() {
  const names = Object.keys(DESIGNS).filter(n => n !== DW.name);
  DW.name = pick(names);
  DW.d = parseDesign(DESIGNS[DW.name]);
  GAME.note('dinoDesign', DW.name);
}
// Where things stand, in scene units (the art's own). gy: the line the city is built on. City: its right edge,
// and the widest it may be. dino: left, bottom, size. Palms: x of the trunk, foot, width. A phone held upright
// gets its own arrangement, with everything above the answer cards.
const DW_WIDE = {
    box: [0, 0, 1000, 620],
    gy: 500,
    right: 972,
    span: 566,
    dino: [-8, 606, 416],
    vol: ['', '', ''],
    palms: [
      [446, 420, 88],
      [1010, 432, 150],
      [560, 404, 60],
    ],
    car: [444, 100],
  },
  DW_TALL = {
    box: [190, -360, 620, 1202],
    gy: 482,
    right: 798,
    span: 378,
    dino: [168, 518, 276],
    vol: [
      'translate(330 350) scale(1.5) translate(-250 -350)',
      'translate(600 350) scale(1.3) translate(-650 -350)',
      'translate(780 350) scale(1.35) translate(-905 -350)',
    ],
    palms: [
      [452, 416, 110],
      [780, 424, 150],
      [520, 402, 70],
    ],
    car: [444, 96],
  };
function dwLayout() {
  const dpr = Math.min(2, window.devicePixelRatio || 1),
    W = dwC.clientWidth,
    H = dwC.clientHeight,
    T = H > W ? DW_TALL : DW_WIDE,
    [bx, by, bw, bh] = T.box,
    k = Math.min(W / bw, H / bh),
    X = v => W / 2 + (v - bx - bw / 2) * k,
    Y = v => H / 2 + (v - by - bh / 2) * k,
    side = (W / k - bw) / 2; // how much more than the box a wide screen shows on each side
  if (dwC.width !== Math.round(W * dpr) || dwC.height !== Math.round(H * dpr)) {
    dwC.width = Math.round(W * dpr);
    dwC.height = Math.round(H * dpr);
    dwPlace(T, k, X, Y, W, H, side);
  }
  dwx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const gy = Y(T.gy),
    rows = (DW.d ? DW.d.rows : 12) + 1,
    u = Math.max(6, Math.min((T.span * k) / 16, (gy - H * 0.06) / (rows * 1.2)));
  return (DW.lay = { W, H, u, bh: u * 1.2, x0: X(T.right + Math.min(side * 0.6, 150)) - 16 * u, gy, Y });
}
// put the dino, palms, cars and corner leaves where they belong on this screen
function dwPlace(T, k, X, Y, W, H, side) {
  const px = (el, o) => Object.keys(o).forEach(n => (el.style[n] = o[n] + 'px'));
  dwEl.querySelectorAll('.dwArt').forEach(a => a.setAttribute('viewBox', T.box.join(' ')));
  T.vol.forEach((t, i) => $('#dwM' + i).setAttribute('transform', t));
  const [dx, dy, ds] = T.dino;
  px(dinoEl, { left: X(dx - Math.min(side * 0.6, 130)), top: Y(dy - ds), width: ds * k, height: ds * k });
  $$('.dwPalm').forEach((p, i) => {
    const [x, y, w] = T.palms[i];
    px(p, { left: X(x + (i === 1 ? side * 0.8 : 0) - w / 2), top: Y(y - w * 1.27), width: w * k });
  });
  px(dwCars, { top: Y(T.car[0]) - 70 * k, height: 70 * k });
  dwEl.style.setProperty('--car', T.car[1] * k + 'px');
  // the leaves sit in the bottom corners of the screen
  const at = (x, y) => `translate(${(x - X(0)) / k} ${(y - Y(0)) / k})`;
  $('#dwLf1').setAttribute('transform', at(0, H));
  $('#dwLf2').setAttribute('transform', at(W, H));
}
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  const f = k < 0 ? 0 : 255,
    a = Math.abs(k);
  r = Math.round(r + (f - r) * a);
  g = Math.round(g + (f - g) * a);
  b = Math.round(b + (f - b) * a);
  return `rgb(${r},${g},${b})`;
};
function rr(x, y, w, h, r) {
  dwx.beginPath();
  dwx.moveTo(x + r, y);
  dwx.arcTo(x + w, y, x + w, y + h, r);
  dwx.arcTo(x + w, y + h, x, y + h, r);
  dwx.arcTo(x, y + h, x, y, r);
  dwx.arcTo(x, y, x + w, y, r);
  dwx.closePath();
}
function drawPiece(p, x, y, L) {
  // x,y = top-left of the piece's cell box
  const u = L.u,
    bh = L.bh,
    w = p.w * u,
    t = performance.now();
  if (p.kind === 'b') {
    const clear = p.col === BRICK_COL.c;
    for (let i = 0; i < p.w; i++) {
      const sx = x + i * u + u * 0.18;
      dwx.fillStyle = shade(p.col, -0.14);
      dwx.fillRect(sx, y - u * 0.18, u * 0.64, u * 0.24);
      dwx.fillStyle = shade(p.col, 0.1);
      dwx.fillRect(sx, y - u * 0.18, u * 0.24, u * 0.24);
      dwx.fillStyle = shade(p.col, 0.38);
      dwx.beginPath();
      dwx.ellipse(sx + u * 0.32, y - u * 0.18, u * 0.32, u * 0.09, 0, 0, 7);
      dwx.fill();
    }
    dwx.fillStyle = shade(p.col, -0.3);
    rr(x + 0.5, y, w - 1, bh, u * 0.1);
    dwx.fill();
    dwx.fillStyle = p.col;
    rr(x + 0.5, y, w - 1, bh * 0.92, u * 0.1);
    dwx.fill();
    dwx.fillStyle = shade(p.col, 0.42);
    dwx.fillRect(x + u * 0.1, y + bh * 0.05, w - u * 0.2, bh * 0.08);
    dwx.fillStyle = shade(p.col, 0.16);
    dwx.fillRect(x + u * 0.04, y + bh * 0.16, u * 0.1, bh * 0.66);
    dwx.fillStyle = shade(p.col, -0.12);
    dwx.fillRect(x + w - u * 0.15, y + bh * 0.08, u * 0.12, bh * 0.76);
    if (clear) {
      // a see-through brick: a window, with the light caught in it
      dwx.fillStyle = 'rgba(255,255,255,.5)';
      for (let i = 0; i < p.w; i++) {
        const gx = x + i * u;
        dwx.beginPath();
        dwx.moveTo(gx + u * 0.3, y + bh * 0.72);
        dwx.lineTo(gx + u * 0.6, y + bh * 0.24);
        dwx.lineTo(gx + u * 0.76, y + bh * 0.24);
        dwx.lineTo(gx + u * 0.46, y + bh * 0.72);
        dwx.fill();
      }
    }
  } else if (p.kind === '^') {
    dwx.fillStyle = p.col;
    dwx.beginPath();
    dwx.moveTo(x, y + bh);
    dwx.lineTo(x + w, y + bh);
    dwx.lineTo(x + w / 2, y - bh * 0.7);
    dwx.closePath();
    dwx.fill();
    dwx.fillStyle = shade(p.col, 0.3);
    dwx.beginPath();
    dwx.moveTo(x + w * 0.5, y - bh * 0.5);
    dwx.lineTo(x + w * 0.3, y + bh * 0.8);
    dwx.lineTo(x + w * 0.4, y + bh * 0.8);
    dwx.closePath();
    dwx.fill();
  } else if (p.kind === '|') {
    dwx.fillStyle = '#6b7280';
    dwx.fillRect(x + u * 0.42, y, u * 0.16, bh);
  } else if (p.kind === '*') {
    dwx.fillStyle = '#6b7280';
    dwx.fillRect(x + u * 0.42, y + bh * 0.5, u * 0.16, bh * 0.5);
    dwx.fillStyle = Math.floor(t / 500) % 2 ? '#ff3b3b' : '#ffd23f';
    dwx.beginPath();
    dwx.arc(x + u / 2, y + bh * 0.45, u * 0.28, 0, 7);
    dwx.fill();
  } else if (p.kind === '>') {
    const wave = Math.sin(t / 180) * u * 0.12;
    dwx.fillStyle = '#e63946';
    dwx.beginPath();
    dwx.moveTo(x - u * 0.42, y + bh * 0.05);
    dwx.quadraticCurveTo(x + u * 0.3, y + bh * 0.2 + wave, x + u * 0.9, y + bh * 0.4);
    dwx.lineTo(x - u * 0.42, y + bh * 0.8);
    dwx.closePath();
    dwx.fill();
  }
}
const easeBounce = k => {
  const n = 7.5625,
    d = 2.75;
  if (k < 1 / d) return n * k * k;
  if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
  return n * (k -= 2.625 / d) * k + 0.984375;
};
// the plate the city stands on: studs at the back, a thick edge at the front
function dwPlate(L) {
  const { u, x0, gy } = L,
    a = x0 - u * 0.5,
    b = x0 + 16.5 * u,
    lo = gy + u * 0.62;
  dwx.fillStyle = 'rgba(30,80,40,.3)';
  dwx.beginPath();
  dwx.ellipse((a + b) / 2, lo + u * 0.42, (b - a) * 0.54, u * 0.46, 0, 0, 7);
  dwx.fill();
  dwx.fillStyle = '#f3dcae';
  dwx.beginPath();
  dwx.moveTo(a + u * 0.1, gy - u * 0.4);
  dwx.lineTo(b - u * 0.1, gy - u * 0.4);
  dwx.lineTo(b + u * 0.3, lo);
  dwx.lineTo(a - u * 0.3, lo);
  dwx.fill();
  dwx.fillStyle = '#c99a5b';
  rr(a - u * 0.3, lo - 1, b - a + u * 0.6, u * 0.34, u * 0.1);
  dwx.fill();
  for (let i = 0; i < 17; i++) {
    const x = a + (i + 0.5) * ((b - a) / 17);
    dwx.fillStyle = '#d3a968';
    dwx.beginPath();
    dwx.ellipse(x, gy + u * 0.36, u * 0.3, u * 0.12, 0, 0, 7);
    dwx.fill();
    dwx.fillStyle = '#fff0cd';
    dwx.beginPath();
    dwx.ellipse(x, gy + u * 0.28, u * 0.3, u * 0.12, 0, 0, 7);
    dwx.fill();
  }
}
function dwDraw() {
  const L = dwLayout(),
    now = performance.now();
  dwx.clearRect(0, 0, L.W, L.H);
  dwPlate(L);
  if (DW.d && !DW.debris) {
    const wob = Math.max(0, 1 - (now - DW.wob) / 900);
    for (let i = 0; i < DW.shown && i < DW.d.bricks.length; i++) {
      const p = DW.d.bricks[i],
        t0 = DW.drops[i];
      let dy = 0;
      if (t0 !== undefined) {
        if (now < t0) continue;
        const k = Math.min(1, (now - t0) / 380);
        dy = -(1 - easeBounce(k)) * L.bh * 5;
        if (k >= 1) delete DW.drops[i];
      }
      const dx = wob ? (Math.sin(now / 45) * wob * L.u * 0.18 * (p.r + 1)) / DW.d.rows : 0;
      drawPiece(p, L.x0 + p.c * L.u + dx, L.gy - (p.r + 1) * L.bh + dy, L);
    }
  }
  if (DW.debris) {
    const dt = Math.min(0.04, (now - (DW.debrisT || now)) / 1000);
    DW.debrisT = now;
    const g = (2600 * L.u) / 14;
    DW.debris
      .sort((a, b) => a.fl - b.fl)
      .forEach(b => {
        if (!b.rest) {
          b.vy += g * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.a += b.va * dt;
          if (b.x > L.W - L.u * 1.2 && b.vx > 0) b.vx *= -0.45;
          if (b.x < L.u && b.vx < 0) b.vx *= -0.45;
          const floor = b.fl;
          if (b.y > floor) {
            b.y = floor;
            if (Math.abs(b.vy) > L.u * 12 && b.clk++ < 2)
              tone(600 + Math.random() * 900, 0, 0.04, 'square', 0.035);
            b.vy *= -0.32;
            b.vx *= 0.6;
            b.va *= 0.5;
            if (Math.abs(b.vy) < L.u * 3) {
              b.vy = 0;
              b.va = 0;
              b.a = Math.round(b.a / (Math.PI / 2)) * (Math.PI / 2);
              b.rest = 1;
            }
          }
        }
        dwx.save();
        dwx.translate(b.x, b.y);
        dwx.rotate(b.a);
        drawPiece(b.p, (-b.p.w * L.u) / 2, -L.bh / 2, L);
        dwx.restore();
      });
  }
  dlDraw(L, now);
  if (DW.remix) {
    const R = DW.remix,
      n = R.d.bricks.length;
    let done = true;
    R.d.bricks.forEach((p, i) => {
      const f = R.from[i],
        k0 = (now - R.t0 - i * R.gap) / 900;
      if (k0 < 1) done = false;
      const k = Math.max(0, Math.min(1, k0)),
        e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const tx = L.x0 + p.c * L.u,
        ty = L.gy - (p.r + 1) * L.bh,
        x = f.x + (tx - f.x) * e,
        y = f.y + (ty - f.y) * e - Math.sin(Math.PI * e) * L.u * 7;
      dwx.save();
      dwx.translate(x + (p.w * L.u) / 2, y + L.bh / 2);
      dwx.rotate(f.a * (1 - e) + Math.sin(Math.PI * e) * 1.5);
      drawPiece(
        p.kind === 'b' && f.col && e < 0.55 ? { ...p, col: f.col } : p,
        (-p.w * L.u) / 2,
        -L.bh / 2,
        L
      );
      dwx.restore();
    });
    if (done) {
      DW.d = R.d;
      DW.name = R.name;
      DW.shown = n;
      DW.remix = null;
      DW.spark = performance.now();
      [659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.35, 'triangle', 0.14));
    }
  }
  if (DW.sort) {
    // secret ending: every piece flies into a neat pile of its own colour
    const R = DW.sort;
    let done = true;
    R.items.forEach((it, i) => {
      const k0 = (now - R.t0 - i * R.gap) / 850;
      if (k0 < 1) done = false;
      const k = Math.max(0, Math.min(1, k0)),
        e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const x = it.fx + (it.tx - it.fx) * e,
        y = it.fy + (it.ty - it.fy) * e - Math.sin(Math.PI * e) * L.u * 6,
        sc = 1 + (R.s - 1) * e,
        Lk = { u: L.u * sc, bh: L.bh * sc };
      dwx.save();
      dwx.translate(x, y);
      dwx.rotate(it.a * (1 - e) + Math.sin(Math.PI * e) * 2 * (i % 2 ? 1 : -1));
      drawPiece(it.p, (-it.p.w * Lk.u) / 2, -Lk.bh / 2, Lk);
      dwx.restore();
    });
    if (done && !R.done) {
      R.done = 1;
      DW.spark = performance.now();
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.35, 'triangle', 0.13));
    }
  }
  if (DW.d && !DW.remix && DW.spark && now - DW.spark < 1400) {
    const k = (now - DW.spark) / 1400;
    dwx.fillStyle = `rgba(255,240,140,${1 - k})`;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.28 + k * 2,
        rad = L.u * (4 + k * 7);
      const sx = L.x0 + 8 * L.u + Math.cos(a) * rad * 1.4,
        sy = L.gy - DW.d.rows * L.bh * 0.6 + Math.sin(a) * rad;
      dwx.beginPath();
      dwx.moveTo(sx, sy - L.u * 0.5);
      dwx.lineTo(sx + L.u * 0.15, sy);
      dwx.lineTo(sx, sy + L.u * 0.5);
      dwx.lineTo(sx - L.u * 0.15, sy);
      dwx.fill();
    }
  }
}
function dwLoop() {
  if (theme !== 'dino') {
    DW.raf = 0;
    return;
  }
  // full speed while bricks move; otherwise only the flags and lamps change, so a few times a second will do
  const now = performance.now(),
    busy =
      DBX.on || DW.debris || DW.remix || DW.sort || now - DW.wob < 1000 || now - DW.spark < 1500 || Object.keys(DW.drops).length;
  if (busy || now - (DW.drawn || 0) > 110) {
    DW.drawn = now;
    dwDraw();
  }
  DW.raf = requestAnimationFrame(dwLoop);
}
function dwStart() {
  if (!DW.raf) DW.raf = requestAnimationFrame(dwLoop);
}
const dwCount = good => (DW.d ? Math.round(DW.d.bricks.length * Math.min(1, good / GAME.goal(8))) : 0);
function dwBuildTo(n, animate) {
  const now = performance.now();
  let k = 0;
  for (let i = DW.shown; i < n; i++) {
    if (animate) {
      DW.drops[i] = now + k * 110;
      const f = 740 + k * 70;
      setTimeout(() => tone(f, 0, 0.05, 'square', 0.05), k * 110 + 200);
      k++;
    }
  }
  DW.shown = n;
}
function dinoRoar(big) {
  const a = ac();
  if (!a || !S.sfx) return;
  const t = a.currentTime,
    d = big ? 1.4 : 0.6,
    f0 = big ? 140 : 220,
    g = a.createGain(),
    f = a.createBiquadFilter(),
    l = a.createOscillator(),
    lg = a.createGain();
  f.type = 'lowpass';
  f.frequency.value = big ? 1500 : 2200;
  f.Q.value = 3;
  l.frequency.value = big ? 24 : 30;
  lg.gain.value = f0 * 0.09;
  l.connect(lg);
  [
    [1, 'sawtooth'],
    [1.49, 'square'],
  ].forEach(([m, type]) => {
    const o = a.createOscillator();
    o.type = type;
    lg.connect(o.frequency);
    o.frequency.setValueAtTime(f0 * m * 1.3, t);
    o.frequency.linearRampToValueAtTime(f0 * m, t + d * 0.3);
    o.frequency.linearRampToValueAtTime(f0 * m * 0.72, t + d * 0.82);
    o.frequency.linearRampToValueAtTime(f0 * m * 1.7, t + d);
    o.connect(f);
    o.start(t);
    o.stop(t + d + 0.05);
  });
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(big ? 0.3 : 0.18, t + 0.08);
  g.gain.setValueAtTime(big ? 0.26 : 0.15, t + d * 0.8);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  f.connect(g);
  g.connect(a.destination);
  l.start(t);
  l.stop(t + d + 0.05);
  noiseBurst(d * 0.8, big ? 0.07 : 0.035);
}
function stompSfx() {
  tone(62, 0, 0.4, 'sine', 0.5, 34);
  tone(95, 0, 0.15, 'triangle', 0.25, 50);
  noiseBurst(0.14, 0.18);
}
function ratchet() {
  for (let i = 0; i < 12; i++) noiseBurst(0.012, 0.16, i * 0.055);
}
function dwShake() {
  retrigger(dwEl, 'shake', 340);
}
function dinoTo(css, ms, ease) {
  dinoEl.style.transition = `transform ${ms}ms ${ease || 'cubic-bezier(.4,.1,.4,1)'}`;
  dinoEl.style.transform = css;
}
function dwSmash() {
  const L = DW.lay || dwLayout(),
    r = dinoEl.getBoundingClientRect(),
    cr = dwC.getBoundingClientRect(),
    hx = r.right - cr.left;
  DW.debris = DW.d.bricks.slice(0, DW.shown).map(p => {
    const x = L.x0 + (p.c + p.w / 2) * L.u,
      y = L.gy - (p.r + 0.5) * L.bh,
      push = 1 + Math.max(0, 1 - (x - hx) / (L.u * 16));
    return {
      p,
      x,
      y,
      vx: L.u * (Math.random() * 16 - 3) * push,
      vy: -L.u * (14 + Math.random() * 26) * (0.5 + p.r / DW.d.rows),
      va: (Math.random() - 0.5) * 12,
      a: 0,
      clk: 0,
      fl: L.gy - L.bh * 0.5 + Math.random() * L.u * 2.6,
    };
  });
  DW.debrisT = performance.now();
  DW.shown = 0;
  noiseBurst(0.6, 0.3);
  for (let i = 0; i < 22; i++) tone(600 + Math.random() * 1100, Math.random() * 1.3, 0.045, 'square', 0.04);
  dwShake();
}
function dwWhat(txt) {
  const el = $('#dwWhat'),
    r = dinoEl.getBoundingClientRect(),
    w = dwEl.getBoundingClientRect();
  el.textContent = txt;
  el.style.left = Math.min(w.width - 50, r.left - w.left + r.width * 1.02) + 'px';
  el.style.top = Math.max(w.height * 0.14, r.top - w.top + r.height * 0.14) + 'px';
  el.className = '';
  void el.offsetWidth;
  el.className = 'on';
}
function dwRemix() {
  const names = Object.keys(DESIGNS).filter(n => n !== DW.name),
    name = pick(names),
    d = parseDesign(DESIGNS[name]),
    L = DW.lay || dwLayout();
  const src = DW.debris && DW.debris.length ? DW.debris : [{ x: L.x0 + 8 * L.u, y: L.gy, a: 0 }];
  DW.remix = {
    d,
    name,
    t0: performance.now() + 250,
    gap: Math.min(40, 1600 / d.bricks.length),
    from: d.bricks.map((p, i) => {
      const b = src[i % src.length];
      return { x: b.x - (p.w * L.u) / 2, y: b.y - L.bh / 2, a: b.a || 0, col: b.p && b.p.col };
    }),
  };
  DW.debris = null;
  GAME.note('dinoDesign', `${DW.name}, then the bricks rebuilt themselves into a ${name}`);
  dinoEl.classList.add('shock');
  dwWhat('?!');
  sweep(900, 300, 0.6, 'sine', 0.09);
  tone(196, 0.55, 0.25, 'triangle', 0.12);
  const n = d.bricks.length,
    gap = DW.remix.gap;
  for (let i = 0; i < n; i += 3) tone(700 + i * 12, 0.25 + (i * gap + 900) / 1000, 0.04, 'square', 0.04);
}
function dwSort() {
  const L = DW.lay || dwLayout(),
    src = DW.debris || [];
  if (!src.length) return;
  // group by colour (rainbow order); poles, lights, flags and roof tips make one last pile
  const groups = [];
  const key = b => (b.p.kind === 'b' ? b.p.col : 'special');
  [...SORT_ORDER, 'special'].forEach(k => {
    const g = src.filter(b => key(b) === k);
    if (g.length) groups.push(g);
  });
  src.forEach(b => {
    if (!SORT_ORDER.includes(key(b)) && key(b) !== 'special' && !groups.some(g => g.includes(b)))
      groups.push([b]);
  });
  // the piles stand beside the (now giant) dino, or on the grass in front of him on a phone
  const tall = L.H > L.W,
    left = tall ? L.u : L.W * 0.36,
    avail = L.W - L.u - left,
    base = tall ? L.Y(700) : L.gy + L.u * 0.3,
    top = tall ? L.gy : L.H * 0.2;
  // each colour becomes a little pyramid: rows of bricks side by side, one brick narrower per row
  const plan = g => {
    const st = [...g].sort((a, b) => b.p.w - a.p.w),
      T = st.reduce((t, b) => t + b.p.w, 0),
      mw = st[0].p.w;
    let B = Math.max(mw, Math.ceil(Math.sqrt(2 * T) + 1));
    for (; ; B++) {
      const rows = [[]];
      let used = 0,
        ok = true;
      for (const b of st) {
        let cap = B - (rows.length - 1) * 2;
        if (used + b.p.w > cap) {
          rows.push([]);
          used = 0;
          cap = B - (rows.length - 1) * 2;
        }
        if (b.p.w > cap) {
          ok = false;
          break;
        }
        rows[rows.length - 1].push(b);
        used += b.p.w;
      }
      if (ok) return { B, rows };
    }
  };
  const piles = groups.map(plan);
  let s = 0.85;
  for (; s > 0.2; s -= 0.03) {
    const u = L.u * s,
      bh = L.bh * s,
      need = piles.reduce((t, p) => t + (p.B + 1) * u, 0),
      hi = Math.max(...piles.map(p => p.rows.length)) * bh;
    if (need <= avail && hi <= base - top) break;
  }
  const u = L.u * s,
    bh = L.bh * s,
    need = piles.reduce((t, p) => t + (p.B + 1) * u, 0);
  let x = left + (avail - need) / 2;
  const items = [];
  piles.forEach(p => {
    const cx = x + ((p.B + 1) * u) / 2;
    p.rows.forEach((row, j) => {
      const wsum = row.reduce((t, b) => t + b.p.w, 0);
      let rx = cx - (wsum * u) / 2 + (j % 2 ? u * 0.25 : 0);
      row.forEach(b => {
        items.push({
          p: b.p,
          fx: b.x,
          fy: b.y,
          a: b.a || 0,
          tx: rx + (b.p.w * u) / 2,
          ty: base - bh * (j + 0.5),
        });
        rx += b.p.w * u;
      });
    });
    x += (p.B + 1) * u;
  });
  DW.sort = { items, s, t0: performance.now() + 250, gap: Math.min(45, 2000 / items.length) };
  DW.debris = null;
  GAME.note('dinoDesign', `${DW.name}, then the bricks sorted themselves into colour piles`);
  dinoEl.classList.add('shock');
  dwWhat('?!');
  sweep(300, 900, 0.6, 'sine', 0.09);
  for (let i = 0; i < items.length; i += 3)
    tone(500 + (i % 24) * 40, 0.25 + (i * DW.sort.gap + 850) / 1000, 0.04, 'square', 0.035);
}
function growSfx(step) {
  sweep(220 + step * 90, 520 + step * 160, 0.28, 'square', 0.06);
  tone(330 + step * 110, 0.05, 0.18, 'triangle', 0.12);
}
function dinoFinish(perfect, mode) {
  DW.ending = true;
  DW.timers.forEach(clearTimeout);
  DW.timers = [];
  if (!perfect) {
    retrigger(dinoEl, 'hop', 600);
    dinoRoar(false);
    [523, 659, 784].forEach((f, i) => tone(f, i * 0.1, 0.3, 'triangle', 0.14));
    return 900;
  }
  app.classList.add('biting');
  DW.spark = performance.now();
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.4, 'triangle', 0.15));
  dwAt(1000, () => {
    dinoEl.classList.add('fast');
    ratchet();
  });
  // Grow in three bouncy steps, sliding over so the giant stands right next to the city.
  const L = DW.lay || dwLayout(),
    w = dinoEl.offsetWidth,
    l = dinoEl.offsetLeft,
    H = dwEl.clientHeight;
  const big = Math.max(1.4, Math.min(2.3, (H * 1.02) / dinoEl.offsetHeight)); // as tall as the screen, face in view
  const txAt = sc => Math.max(0, L.x0 + L.u * 1.2 - (l + w / 2 + (sc * w) / 2));
  [1, 2, 3].forEach(i =>
    dwAt(1700 + (i - 1) * 520, () => {
      const sc = 1 + ((big - 1) * i) / 3;
      dinoTo(`translateX(${txAt(sc)}px) scale(${sc})`, 380, 'cubic-bezier(.3,1.6,.5,1)');
      growSfx(i);
      dwShake();
    })
  );
  dwAt(3500, () => {
    dinoEl.classList.add('roar');
    dinoRoar(true);
    dwShake();
    setTimeout(dwShake, 500);
  });
  dwAt(5000, () => {
    dinoEl.classList.remove('roar');
    dinoTo(`translateX(${txAt(big) + L.u * 2.5}px) scale(${big}) rotate(9deg)`, 170, 'ease-in');
    setTimeout(dwSmash, 150);
  });
  dwAt(5500, () => {
    dinoTo(`translateX(${txAt(big)}px) scale(${big})`, 320);
    retrigger(dinoEl, 'hop', 600);
    dinoEl.classList.add('clap');
    setTimeout(() => dinoRoar(false), 250);
  });
  if (mode === 'sort') {
    dwAt(6600, () => {
      dinoEl.classList.remove('clap');
      // on a wide screen he steps back to make room for the piles; on a phone they go in front of him
      const back = L.W * 0.36 - (l + w / 2 + (big * w) / 2);
      if (L.W > L.H) dinoTo(`translateX(${back}px) scale(${big})`, 700);
      dwSort();
    });
    dwAt(9800, () => {
      dinoEl.classList.remove('shock');
      retrigger(dinoEl, 'hop', 600);
      dwWhat('!!');
      sweep(400, 1400, 0.5, 'sine', 0.08);
    });
    return 11200;
  }
  if (mode === 'remix') {
    dwAt(6600, () => {
      dinoEl.classList.remove('clap');
      dwRemix();
    });
    dwAt(9400, () => {
      retrigger(dinoEl, 'hop', 600);
      dwWhat('!!');
      sweep(400, 1400, 0.5, 'sine', 0.08);
    });
    return 10800;
  }
  return 7600;
}
function dinoReset() {
  dlClose();
  dvReset();
  DW.timers.forEach(clearTimeout);
  DW.timers = [];
  DW.ending = false;
  DW.debris = null;
  DW.remix = null;
  DW.sort = null;
  dinoEl.classList.remove('shock');
  $('#dwWhat').className = '';
  DW.drops = {};
  DW.shown = 0;
  DW.spark = 0;
  dinoEl.style.transition = 'none';
  dinoEl.style.transform = '';
  dinoEl.className = '';
  dwPick();
}
function dinoSync() {
  if (!DW.d) dwPick();
  GAME.note('dinoDesign', DW.name);
  DW.debris = null;
  DW.sort = null;
  DW.drops = {};
  DW.shown = GAME.playing() ? dwCount(GAME.good()) : 0;
  dwStart();
}
function dinoReward() {
  dlWatch();
  const before = DW.shown;
  whenCardsClear(() => {
    const n = dwCount(GAME.good());
    if (n > before) {
      dwBuildTo(n, true);
      if (n >= DW.d.bricks.length)
        setTimeout(() => {
          DW.spark = performance.now();
          [659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.3, 'triangle', 0.12));
        }, 700);
    } else {
      DW.wob = performance.now();
      tone(700, 0, 0.05, 'square', 0.05);
    }
    retrigger(dinoEl, 'hop', 600);
    retrigger(dinoEl, 'clap', 900);
    if (Math.random() < 0.35) setTimeout(() => dinoRoar(false), 300);
  });
}
dinoEl.addEventListener('pointerdown', () => {
  if (DW.ending) return;
  ac();
  retrigger(dinoEl, 'roar', 650);
  retrigger(dinoEl, 'hop', 600);
  retrigger(dinoEl, 'fast', 900);
  dinoRoar(false);
  if (DBX.on && DBX.list.length)
    setTimeout(() => {
      stompSfx();
      dlTopple();
    }, 380);
  logTap('dino');
});
dwC.addEventListener('pointerdown', e => {
  if (dlLive() && DBX.on) return dlDown(e);
  const L = DW.lay,
    r = dwC.getBoundingClientRect(),
    x = e.clientX - r.left,
    y = e.clientY - r.top;
  const onCity =
    L &&
    DW.d &&
    DW.shown &&
    !(x < L.x0 - L.u || x > L.x0 + 17 * L.u || y > L.gy + L.u || y < L.gy - (DW.d.rows + 1) * L.bh);
  if (!onCity) {
    dvTry(e);
    return;
  }
  if (DW.ending) return;
  ac();
  DW.wob = performance.now();
  [0, 0.06, 0.12].forEach((t, i) => tone(900 + i * 180, t, 0.05, 'square', 0.05));
  logTap('blocks');
});
// ---------- volcanoes: tap a mountain top (once per break between trials) ----------
const DWPEAK = [
  [250, 96],
  [650, 205],
  [905, 150],
];
const DV = { once: '', fx: [], raf: 0 };
const dvFx = $('#dwFx'),
  dvx = dvFx.getContext('2d');
function dvPeakPx(i) {
  const m = $('#dwM' + i).getScreenCTM(),
    p = new DOMPoint(...DWPEAK[i]).matrixTransform(m),
    w = dwEl.getBoundingClientRect();
  return { x: p.x - w.left, y: p.y - w.top, k: m.a * 1.3 };
}
function dvHit(cx, cy) {
  return DWPEAK.findIndex(([x, y], i) => {
    const m = $('#dwM' + i).getScreenCTM();
    if (!m) return false;
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return Math.abs(p.x - x) < 70 && p.y > y - 34 && p.y < y + 62;
  });
}
function dvLoop(now) {
  const W = dwEl.clientWidth,
    H = dwEl.clientHeight,
    d = Math.min(2, devicePixelRatio || 1);
  if (dvFx.width !== Math.round(W * d)) {
    dvFx.width = Math.round(W * d);
    dvFx.height = Math.round(H * d);
  }
  const dt = Math.min(0.05, (now - (DV.last || now)) / 1000);
  DV.last = now;
  dvx.setTransform(d, 0, 0, d, 0, 0);
  dvx.clearRect(0, 0, W, H);
  for (let i = DV.fx.length - 1; i >= 0; i--) {
    const p = DV.fx[i];
    p.age += dt;
    if (p.age > p.life) {
      DV.fx.splice(i, 1);
      continue;
    }
    const k = p.age / p.life;
    p.vy += (p.g || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.grow) p.r += p.grow * dt;
    dvx.globalAlpha = p.smoke ? (1 - k) * 0.85 : 1 - k * k;
    dvx.fillStyle = p.c;
    dvx.beginPath();
    if (p.star) {
      const s = p.r;
      for (let j = 0; j < 8; j++) {
        const rr = j % 2 ? s * 0.35 : s;
        dvx.lineTo(p.x + Math.cos(j * 0.785) * rr, p.y + Math.sin(j * 0.785) * rr);
      }
    } else dvx.arc(p.x, p.y, p.r, 0, 6.28);
    dvx.fill();
    if (p.blob && !p.smoke) {
      dvx.globalAlpha *= 0.8;
      dvx.fillStyle = '#fff3b0';
      dvx.beginPath();
      dvx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.35, 0, 6.28);
      dvx.fill();
    }
  }
  dvx.globalAlpha = 1;
  DV.raf = DV.fx.length ? requestAnimationFrame(dvLoop) : 0;
  if (!DV.raf) {
    DV.last = 0;
    dvx.clearRect(0, 0, W, H);
  }
}
function dvAdd(p) {
  DV.fx.push({ age: 0, ...p });
  if (!DV.raf) DV.raf = requestAnimationFrame(dvLoop);
}
function dvErupt(i) {
  const m = $('#dwM' + i),
    P = dvPeakPx(i),
    k = Math.max(0.6, P.k);
  logTap('volcano');
  retrigger(m, 'shake', 600);
  // a soft rumble, then bubbly pops and a happy little run of notes: fun, not scary
  const a = ac();
  if (a && S.sfx && !MUTED) {
    const o = a.createOscillator(),
      g = a.createGain(),
      t = a.currentTime;
    o.type = 'sine';
    o.frequency.setValueAtTime(70, t);
    o.frequency.linearRampToValueAtTime(55, t + 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g);
    g.connect(a.destination);
    o.start(t);
    o.stop(t + 0.75);
  }
  DW.timers.push(
    setTimeout(() => {
      m.classList.add('volcano');
      sweep(200, 900, 0.25, 'sine', 0.1);
      [0, 0.12, 0.24, 0.36, 0.5].forEach((t, j) => sweep(300 + j * 90, 700 + j * 120, 0.09, 'sine', 0.07, t));
      [523, 659, 784, 1047].forEach((f, j) => tone(f, 0.5 + j * 0.09, 0.18, 'triangle', 0.07));
      for (let j = 0; j < 5; j++)
        dvAdd({
          x: P.x + (Math.random() - 0.5) * 20 * k,
          y: P.y - 6 * k,
          vx: (Math.random() - 0.5) * 30,
          vy: -50 - Math.random() * 40,
          r: 14 * k,
          grow: 26 * k,
          life: 1.6,
          c: '#f1f3f7',
          smoke: 1,
        });
      for (let j = 0; j < 16; j++)
        dvAdd({
          x: P.x,
          y: P.y,
          vx: (Math.random() - 0.5) * 260 * k,
          vy: -(220 + Math.random() * 200) * k,
          g: 520 * k,
          r: (5 + Math.random() * 5) * k,
          life: 1.1 + Math.random() * 0.4,
          c: ['#ff8c42', '#ffb347', '#ffd23f', '#ff6b5b'][j % 4],
          blob: 1,
        });
      for (let j = 0; j < 10; j++)
        dvAdd({
          x: P.x + (Math.random() - 0.5) * 60 * k,
          y: P.y - (20 + Math.random() * 60) * k,
          vx: 0,
          vy: -10,
          r: 6 * k,
          life: 0.9,
          c: '#fffbd0',
          star: 1,
        });
      dwWhat('WOW!');
      retrigger(dinoEl, 'hop', 600);
    }, 550)
  );
}
const dvTry = e => {
  const i = dvHit(e.clientX, e.clientY);
  if (i < 0) return false;
  ac();
  const key = GAME.trialKey() || 'c' + Math.floor(Date.now() / 8000);
  if (DV.once === key || DW.ending) {
    retrigger($('#dwM' + i), 'shake', 300);
    tone(120, 0, 0.12, 'sine', 0.05);
    return true;
  }
  DV.once = key;
  dvErupt(i);
  return true;
};
function dvReset() {
  DV.once = '';
  DV.fx.length = 0;
  $$('.dwMtn').forEach(m => m.classList.remove('volcano', 'shake'));
}

// ================= play time: the brick box =================
// Between trials, a tap drops a brick right there: it lands on whatever is below, the city included, so he
// can build his own tower. Hold and drag for a stream of them. Pile it up to the clouds and it topples;
// tap the dino and it stomps everything down. Toy cars drive by to honk at, and the palms drop coconuts.
// His bricks are only for play time: they go when the next trial starts, and the city is as it was.
const DBX = { on: false, list: [], deb: [], watch: 0, col: 0, pid: null, lastT: 0, last: 0, car: 0 };
const dlLive = () => theme === 'dino' && GAME.playTime() && !DW.ending;
const dwCars = $('#dwCars');
const DBX_NOTES = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
// called with every correct answer: play time opens a moment later, and closes when the next trial starts
function dlWatch() {
  const t0 = performance.now();
  clearInterval(DBX.watch);
  DBX.watch = setInterval(() => {
    const live = dlLive();
    if (live && !DBX.on) dlOpen();
    if (!live && DBX.on) dlClose();
    if (!live && !DBX.on && performance.now() - t0 > 20000) clearInterval(DBX.watch);
  }, 80);
}
function dlOpen() {
  DBX.on = true;
  DBX.car = performance.now() + 900;
  dlCarLoop();
}
function dlClose() {
  clearInterval(DBX.watch);
  DBX.on = false;
  DBX.pid = null;
  DBX.list = [];
  DBX.deb = [];
  dwCars.innerHTML = '';
}
// What is under column c: how high it is, and whether a brick can stand on it (not on a roof, flag or light).
function dlUnder(c) {
  let top = 0,
    flat = true;
  const see = p => {
    if (c < p.c || c >= p.c + p.w || p.r + 1 <= top) return;
    top = p.r + 1;
    flat = p.kind === 'b';
  };
  if (DW.d && !DW.debris) DW.d.bricks.slice(0, DW.shown).forEach(see);
  DBX.list.forEach(b => see(b.p));
  return { top, flat };
}
// The row a brick would rest on at column c, or -1 if it wouldn't sit there like a real one: both ends held
// up, or just one stud of a long brick sticking out.
function dlRests(c, w) {
  const u = Array.from({ length: w }, (_, i) => dlUnder(c + i)),
    top = Math.max(...u.map(x => x.top)),
    held = u.map(x => x.top === top);
  if (u.some(x => !x.flat && x.top >= top - 1)) return -1; // a roof's point reaches up into the next row
  const n = held.filter(Boolean).length;
  return (held[0] && held[w - 1]) || (w > 2 && n >= w - 1) ? top : -1;
}
// the nearest good place to where he tapped; a brick too long to fit there comes in a shorter size
function dlSpot(at, want, minC, maxC) {
  for (const [reach, w] of [
    [1, want],
    [1, 2],
    [1, 1],
    [40, 2],
    [40, 1],
  ]) {
    const c0 = Math.round(at - w / 2);
    for (let d = 0; d <= reach; d++)
      for (const c of d ? [c0 - d, c0 + d] : [c0]) {
        const k = Math.max(minC, Math.min(maxC - w, c)),
          r = dlRests(k, w);
        if (r >= 0) return { c: k, w, r };
      }
  }
  return null;
}
function dlDrop(x) {
  const L = DW.lay || dwLayout();
  if (DBX.list.length > 90) return dlTopple();
  const dino = dinoEl.getBoundingClientRect().right - dwEl.getBoundingClientRect().left - L.W * 0.02,
    at = dlSpot(
      (x - L.x0) / L.u,
      pick([2, 2, 3, 4]),
      Math.ceil((dino - L.x0) / L.u),
      Math.floor((L.W - L.x0) / L.u)
    );
  if (!at) return;
  const cols = Object.keys(BRICK_COL).filter(k => k !== 'k' && k !== 'w');
  DBX.col = (DBX.col + 1) % cols.length;
  const p = { ...at, kind: 'b', col: BRICK_COL[cols[DBX.col]] };
  const high = L.gy - (p.r + 1) * L.bh,
    ms = 170 + 260 * Math.sqrt(Math.max(0.05, high / L.gy));
  DBX.list.push({ p, t0: performance.now(), ms });
  DBX.lastT = performance.now();
  setTimeout(() => {
    if (!DBX.on) return;
    tone(DBX_NOTES[Math.min(13, p.r)], 0, 0.14, 'triangle', 0.13);
    noiseBurst(0.03, 0.12);
    if (high < L.H * 0.1 || p.r > 15) setTimeout(dlTopple, 250);
    else if (p.r % 5 === 4) retrigger(dinoEl, 'clap', 700);
  }, ms);
}
// everything he built comes down (the city stays)
function dlTopple() {
  if (!DBX.list.length || !DBX.on) return;
  const L = DW.lay;
  DBX.list.forEach(({ p }) => {
    DBX.deb.push({
      p,
      x: L.x0 + (p.c + p.w / 2) * L.u,
      y: L.gy - (p.r + 0.5) * L.bh,
      vx: L.u * (Math.random() * 24 - 14),
      vy: -L.u * (6 + Math.random() * 18),
      va: (Math.random() - 0.5) * 14,
      a: 0,
      t: 0,
      fl: L.gy + Math.random() * L.u * 2,
    });
  });
  DBX.list = [];
  noiseBurst(0.5, 0.25);
  for (let i = 0; i < 14; i++) tone(500 + Math.random() * 1100, Math.random() * 0.9, 0.045, 'square', 0.04);
  dwShake();
  dwWhat(pick(['CRASH!', 'WOOO!', 'BOOM!']));
  retrigger(dinoEl, 'hop', 600);
  retrigger(dinoEl, 'clap', 900);
}
// drawn on the city canvas, after the city
function dlDraw(L, now) {
  if (!DBX.on) return;
  DBX.list.forEach(b => {
    const k = Math.min(1, (now - b.t0) / b.ms),
      y = L.gy - (b.p.r + 1) * L.bh,
      land = Math.max(0, 1 - (now - b.t0 - b.ms) / 140), // a little squash as it lands
      sq = k >= 1 ? 1 - 0.18 * land : 1;
    dwx.save();
    dwx.translate(L.x0 + b.p.c * L.u, -L.bh * 2 + (y + L.bh * 2) * k * k + L.bh);
    dwx.scale(1, sq);
    drawPiece(b.p, 0, -L.bh, L);
    dwx.restore();
  });
  const dt = Math.min(0.04, (now - (DBX.last || now)) / 1000),
    g = (2600 * L.u) / 14;
  DBX.last = now;
  DBX.deb = DBX.deb.filter(b => {
    b.t += dt;
    b.vy += g * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.a += b.va * dt;
    if (b.y > b.fl) {
      b.y = b.fl;
      b.vy *= -0.42;
      b.vx *= 0.7;
      b.va *= 0.6;
    }
    dwx.save();
    dwx.globalAlpha = Math.max(0, Math.min(1, (2.4 - b.t) * 2));
    dwx.translate(b.x, b.y);
    dwx.rotate(b.a);
    drawPiece(b.p, (-b.p.w * L.u) / 2, -L.bh / 2, L);
    dwx.restore();
    return b.t < 2.4;
  });
}
// ---------- toy cars on the track ----------
const DBX_CAR = c =>
  `<svg viewBox="0 0 120 64"><ellipse cx="60" cy="58" rx="52" ry="5" fill="rgba(0,0,0,.2)"/><path d="M6 46V34Q8 26 24 25L38 10Q41 7 46 7H78Q83 7 86 11L96 25Q114 27 114 38V46Q114 50 110 50H10Q6 50 6 46Z" fill="${c}"/><path d="M6 40H114V46Q114 50 110 50H10Q6 50 6 46Z" fill="rgba(0,0,0,.16)"/><path d="M42 13H58V25H33ZM63 13H78Q81 13 82 15L89 25H63Z" fill="#d6f1ff"/><circle cx="109" cy="33" r="4" fill="#fff3b0"/><g><circle cx="32" cy="49" r="11" fill="#2b2f3a"/><circle cx="32" cy="49" r="5" fill="#cfd6e4"/><circle cx="90" cy="49" r="11" fill="#2b2f3a"/><circle cx="90" cy="49" r="5" fill="#cfd6e4"/></g></svg>`;
function dlCarLoop() {
  if (!DBX.on) return;
  if (performance.now() > DBX.car) {
    DBX.car = performance.now() + 2600 + Math.random() * 1800;
    const d = document.createElement('div'),
      left = Math.random() < 0.5,
      W = dwEl.clientWidth;
    d.className = 'dwCar';
    d.innerHTML = DBX_CAR(pick(['#e63946', '#3a86ff', '#ffd23f', '#b17cf0', '#ff8c42', '#4cc9f0']));
    dwCars.appendChild(d);
    const w = d.offsetWidth,
      f = left ? 1 : -1;
    d.animate(
      [
        { transform: `translateX(${left ? -w : W}px) scaleX(${f})` },
        { transform: `translateX(${left ? W : -w}px) scaleX(${f})` },
      ],
      { duration: 5200, easing: 'linear' }
    ).onfinish = () => d.remove();
  }
  setTimeout(dlCarLoop, 200);
}
function dlHonk(e) {
  const hit = [...dwCars.children].find(c => {
    const r = c.getBoundingClientRect();
    return e.clientX > r.left - 14 && e.clientX < r.right + 14 && e.clientY > r.top - 18 && e.clientY < r.bottom + 14;
  });
  if (!hit) return false;
  const f = pick([392, 440, 494, 523]);
  [0, 0.2].forEach(t => {
    tone(f, t, 0.14, 'square', 0.07);
    tone(f * 1.26, t, 0.14, 'square', 0.05);
  });
  hit.firstElementChild.animate(
    [
      { transform: 'none' },
      { transform: 'translateY(-90%) rotate(-14deg)', offset: 0.4 },
      { transform: 'translateY(0) scaleY(.8)', offset: 0.8 },
      { transform: 'none' },
    ],
    { duration: 620, easing: 'ease-out' }
  );
  logTap('car');
  return true;
}
// ---------- palms: a shake, and a coconut bounces down ----------
function dlPalm(e) {
  const t = $$('.dwPalm').find(p => {
    const r = p.getBoundingClientRect();
    return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
  });
  if (!t) return false;
  retrigger(t, 'shake', 500);
  const n = document.createElement('div'),
    s = (Math.random() < 0.5 ? -1 : 1) * t.offsetWidth * 0.5;
  n.className = 'dwNut';
  t.appendChild(n);
  n.animate(
    [
      { transform: 'translate(0,0)', easing: 'ease-in' },
      { transform: `translate(${s * 0.4}px,${t.offsetHeight * 0.66}px)`, offset: 0.4, easing: 'ease-out' },
      { transform: `translate(${s * 0.8}px,${t.offsetHeight * 0.42}px)`, offset: 0.6, easing: 'ease-in' },
      { transform: `translate(${s * 1.2}px,${t.offsetHeight * 0.66}px)`, offset: 0.8, opacity: 1 },
      { transform: `translate(${s * 1.6}px,${t.offsetHeight * 0.66}px)`, opacity: 0 },
    ],
    { duration: 1300 }
  ).onfinish = () => n.remove();
  noiseBurst(0.15, 0.06);
  tone(420, 0.5, 0.07, 'triangle', 0.18, 300);
  tone(520, 1, 0.06, 'triangle', 0.12, 380);
  logTap('palm tree');
  return true;
}
// a tap in play time: true if it was used here
function dlDown(e) {
  ac();
  if (dlHonk(e) || dlPalm(e)) return;
  DBX.pid = e.pointerId;
  DBX.lastT = performance.now();
  try {
    dwC.setPointerCapture(e.pointerId);
  } catch (_) {}
  if (dvHit(e.clientX, e.clientY) >= 0 && DV.once !== GAME.trialKey()) return void dvTry(e);
  dlDrop(e.clientX - dwC.getBoundingClientRect().left);
  logTap('bricks dropped');
}
dwC.addEventListener('pointermove', e => {
  if (!DBX.on || e.pointerId !== DBX.pid || performance.now() - DBX.lastT < 130) return;
  dlDrop(e.clientX - dwC.getBoundingClientRect().left);
});
['pointerup', 'pointercancel'].forEach(t => dwC.addEventListener(t, () => (DBX.pid = null)));

heliEl.addEventListener('pointerdown', () => {
  ac();
  retrigger(heliEl, 'spin', 850);
  sweep(260, 620, 0.8, 'sawtooth', 0.035, 0, 28, 60);
  logTap('helicopter');
});

registerChannel('dino', {
  name: 'Dino',
  thumb: `<defs><linearGradient id="dtS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb3da"/><stop offset=".6" stop-color="#ffedbd"/></linearGradient></defs><rect width="160" height="100" fill="url(#dtS)"/><circle cx="92" cy="42" r="10" fill="#fffbe6"/><path d="M-8 62Q26 52 34 16H46Q56 52 92 62Z" fill="#8f86b8"/><path d="M46 16Q56 52 92 62H50Q50 40 42 16Z" fill="#776da3"/><path d="M36 17q-2 10-8 16M43 17q2 8 6 13" stroke="#ff7a2f" stroke-width="3.5" stroke-linecap="round" fill="none"/><ellipse cx="40" cy="16" rx="6.5" ry="2" fill="#5d4d78"/><g fill="#fff6e6"><circle cx="38" cy="9" r="4"/><circle cx="44" cy="4" r="5"/></g><path d="M0 60Q12 52 24 58T52 58T80 62T112 58T140 58T160 58V72H0Z" fill="#5aa85a"/><rect y="66" width="160" height="34" fill="#86c855"/><path d="M0 84Q60 78 160 86V100H0Z" fill="#4da353"/><ellipse cx="130" cy="82" rx="32" ry="4" fill="rgba(30,80,40,.35)"/><path d="M99 77h62l2 4H97z" fill="#f3dcae"/><path d="M105 64.5h3.5v3h-3.5zM110.5 64.5h3.5v3h-3.5z" fill="#ff8790"/><rect x="103" y="67" width="13" height="10" rx="1.2" fill="#e63946"/><path d="M104 68.4h11" stroke="#ff8790" stroke-width="1.4"/><path d="M103 75.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#b52a36"/><path d="M118 64.5h3.5v3h-3.5zM123.5 64.5h3.5v3h-3.5z" fill="#ff8790"/><rect x="116" y="67" width="13" height="10" rx="1.2" fill="#e63946"/><path d="M117 68.4h11" stroke="#ff8790" stroke-width="1.4"/><path d="M116 75.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#b52a36"/><path d="M131 64.5h3.5v3h-3.5zM136.5 64.5h3.5v3h-3.5z" fill="#ff8790"/><rect x="129" y="67" width="13" height="10" rx="1.2" fill="#e63946"/><path d="M130 68.4h11" stroke="#ff8790" stroke-width="1.4"/><path d="M129 75.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#b52a36"/><path d="M144 64.5h3.5v3h-3.5zM149.5 64.5h3.5v3h-3.5z" fill="#ff8790"/><rect x="142" y="67" width="13" height="10" rx="1.2" fill="#e63946"/><path d="M143 68.4h11" stroke="#ff8790" stroke-width="1.4"/><path d="M142 75.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#b52a36"/><path d="M105 53.5h3.5v3h-3.5zM110.5 53.5h3.5v3h-3.5z" fill="#fff0a8"/><rect x="103" y="56" width="13" height="10" rx="1.2" fill="#ffd23f"/><path d="M104 57.4h11" stroke="#fff0a8" stroke-width="1.4"/><path d="M103 64.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#d9a520"/><path d="M118 53.5h3.5v3h-3.5zM123.5 53.5h3.5v3h-3.5z" fill="#fff0a8"/><rect x="116" y="56" width="13" height="10" rx="1.2" fill="#ffd23f"/><path d="M117 57.4h11" stroke="#fff0a8" stroke-width="1.4"/><path d="M116 64.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#d9a520"/><path d="M131 53.5h3.5v3h-3.5zM136.5 53.5h3.5v3h-3.5z" fill="#9cc3ff"/><rect x="129" y="56" width="13" height="10" rx="1.2" fill="#3a86ff"/><path d="M130 57.4h11" stroke="#9cc3ff" stroke-width="1.4"/><path d="M129 64.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#2763c4"/><path d="M144 53.5h3.5v3h-3.5zM149.5 53.5h3.5v3h-3.5z" fill="#fff0a8"/><rect x="142" y="56" width="13" height="10" rx="1.2" fill="#ffd23f"/><path d="M143 57.4h11" stroke="#fff0a8" stroke-width="1.4"/><path d="M142 64.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#d9a520"/><path d="M111.5 42.5h3.5v3h-3.5zM117.0 42.5h3.5v3h-3.5z" fill="#fff0a8"/><rect x="109.5" y="45" width="13" height="10" rx="1.2" fill="#ffd23f"/><path d="M110.5 46.4h11" stroke="#fff0a8" stroke-width="1.4"/><path d="M109.5 53.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#d9a520"/><path d="M124.5 42.5h3.5v3h-3.5zM130.0 42.5h3.5v3h-3.5z" fill="#d6f6ff"/><rect x="122.5" y="45" width="13" height="10" rx="1.2" fill="#4cc9f0"/><path d="M123.5 46.4h11" stroke="#d6f6ff" stroke-width="1.4"/><path d="M122.5 53.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#2f9dc0"/><path d="M137.5 42.5h3.5v3h-3.5zM143.0 42.5h3.5v3h-3.5z" fill="#fff0a8"/><rect x="135.5" y="45" width="13" height="10" rx="1.2" fill="#ffd23f"/><path d="M136.5 46.4h11" stroke="#fff0a8" stroke-width="1.4"/><path d="M135.5 53.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#d9a520"/><path d="M118 31.5h3.5v3h-3.5zM123.5 31.5h3.5v3h-3.5z" fill="#ff8790"/><rect x="116" y="34" width="13" height="10" rx="1.2" fill="#e63946"/><path d="M117 35.4h11" stroke="#ff8790" stroke-width="1.4"/><path d="M116 42.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#b52a36"/><path d="M131 31.5h3.5v3h-3.5zM136.5 31.5h3.5v3h-3.5z" fill="#ff8790"/><rect x="129" y="34" width="13" height="10" rx="1.2" fill="#e63946"/><path d="M130 35.4h11" stroke="#ff8790" stroke-width="1.4"/><path d="M129 42.6h13v.4q0 1-1 1h-11q-1 0-1-1z" fill="#b52a36"/><g transform="translate(6 22) scale(.36)"><path d="M88 104L66 92 74 122ZM98 66L76 58 90 90ZM112 34L96 20 96 50Z" fill="#ff9a3d"/><path d="M70 144C58 166 44 172 32 170C18 168 12 154 14 138C0 152-4 172 10 190C26 210 62 212 96 197Z" fill="#45b45e"/><path d="M126 168H160V198Q172 200 172 208Q172 212 166 212H132Q124 212 125 204Z" fill="#2f9853"/><circle cx="152" cy="38" r="23" fill="#7bd76a"/><circle cx="184" cy="42" r="16" fill="#7bd76a"/><path d="M58 168C52 140 70 118 88 102C96 92 96 78 98 66C102 36 124 18 150 18C172 18 186 30 191 46C208 50 218 64 216 82C214 102 196 112 174 113C166 118 162 124 162 132C166 150 164 172 152 186C136 202 84 204 68 190C62 184 59 176 58 168Z" fill="#62cb66"/><path d="M162 132C168 160 164 180 152 188C134 200 110 190 106 168C104 146 122 124 146 120Z" fill="#fdf6c4"/><path d="M78 176H116V196Q130 199 130 208Q130 213 124 213H84Q76 213 77 204Z" fill="#45b45e"/><path d="M158 88Q184 108 212 84" stroke="#1f6a3f" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="153" cy="46" r="18" fill="#fff"/><circle cx="185" cy="46" r="13" fill="#fff"/><circle cx="159" cy="49" r="10" fill="#1d2b36"/><circle cx="189" cy="48" r="8" fill="#1d2b36"/><path d="M134 134Q150 132 160 148" stroke="#35a35a" stroke-width="15" stroke-linecap="round" fill="none"/></g>`,
  label: 'Dino cam 3',
  lead: 'Listen carefully and help the dino build!',
  win: 'ROAR! The giant dino smashed the city!',
  soso: 'Nice building!',
  again: 'Build again',
  endings: [
    ['plain', 'Grow + roar + smash'],
    ['remix', 'Bricks rebuild themselves'],
    ['sort', 'Bricks sort into colour piles'],
  ],
  reset() {
    dinoReset();
  },
  sync() {
    dinoSync();
  },
  idle() {
    dinoSync();
  },
  reward() {
    dinoReward();
  },
  music() {
    return playSong(DINO_MARCH);
  },
  pickEnding(perfect) {
    if (!perfect) return '';
    const r = Math.random();
    return r < 0.1 ? 'remix' : r < 0.35 ? 'sort' : 'plain';
  },
  finish(perfect, mode) {
    return dinoFinish(perfect, mode);
  },
});
window.__dino = { DW, parse: parseDesign, DESIGNS, finish: dinoFinish }; // for tests
