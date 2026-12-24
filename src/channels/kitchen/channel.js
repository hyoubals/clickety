// ================= kitchen channel: the magic kitchen =================
// Overhead view of a cutting board. Nobody is cooking: the tools come alive and do it
// themselves (the knife chops, the spoon scoops, the masher mashes, the shaker shakes).
// Ten steps make chips and guacamole; each first-try correct answer does round(10*good/n) of them,
// so a perfect game always finishes. Art rule: one base colour, one shadow shape, one highlight.
const kW = $('#kitchenWorld'),
  kBoard = $('#kBoard'),
  kBowl = $('#kBowl'),
  kPan = $('#kPan'),
  kBasket = $('#kBasket'),
  kScrap = $('#kScrap'),
  kFx = $('#kFx');
const KT = {
  done: 0,
  to: 0,
  busy: 0,
  tok: 0,
  ending: false,
  final: false,
  gen: 0,
  it: {},
  timers: [],
  rec: Math.random() < 0.5 ? 'guac' : 'pbj',
  prepRec: '',
};
const kAt = (ms, fn) => KT.timers.push(setTimeout(fn, ms / (KT.busy ? kSpd() : 1)));
const kTarget = () => Math.round(10 * GAME.progress());
const kSvg = (inner, vb) => `<svg viewBox="${vb || '0 0 100 100'}">${inner}</svg>`;

// ---------- art ----------
const kShell =
  '<path d="M50 8c15 0 22 20 27 40 8 28-9 42-27 42S15 76 23 48C28 28 35 8 50 8z" fill="#3f7a2c"/>';
const kWedgeP = 'M50 92L19.4 18.1A80 80 0 0 1 80.6 18.1Z';
const kTomFace = cx =>
  `<circle cx="${cx}" cy="50" r="25" fill="#d93a2f"/><circle cx="${cx}" cy="50" r="21" fill="#ff6f61"/>${[0, 120, 240].map(a => `<ellipse cx="${cx}" cy="39" rx="6.5" ry="8" fill="#ffb0a5" transform="rotate(${a} ${cx} 50)"/><g transform="rotate(${a} ${cx} 50)" fill="#ffd36b"><circle cx="${cx - 2}" cy="37" r="1.7"/><circle cx="${cx + 2}" cy="41" r="1.7"/></g>`).join('')}<circle cx="${cx}" cy="50" r="4.5" fill="#ff8f80"/>`;
const kOniFace = cx =>
  `<circle cx="${cx}" cy="50" r="25" fill="#86407e"/>` +
  [22, 17, 12, 7]
    .map(
      (r, i) =>
        `<circle cx="${cx}" cy="50" r="${r}" fill="${i % 2 ? '#e8c6e4' : '#f8eef7'}" stroke="#c98ac2" stroke-width="1.4"/>`
    )
    .join('');
const kPile = (n, fn) =>
  Array.from({ length: n }, (_, i) => {
    const a = i * 2.4,
      r = 6 + Math.sqrt(i) * 7.5;
    return fn(50 + Math.cos(a) * r, 50 + Math.sin(a) * r * 0.85, i);
  }).join('');
const KA = {
  avo: `<path d="M50 6c17 0 25 22 31 44 9 32-10 46-31 46S10 82 19 50C25 28 33 6 50 6z" fill="#3f7a2c"/><path d="M74 40c6 26-6 46-24 50 22 2 36-14 31-40-2-8-4-14-7-10z" fill="#2c5a1f"/><ellipse cx="38" cy="34" rx="6" ry="13" fill="#7fb24a" transform="rotate(14 38 34)"/><circle cx="36" cy="20" r="3" fill="#a8d46a"/><path d="M50 6l-2-6 6 2" stroke="#6b4a2b" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  half: pit =>
    kShell +
    `<path d="M50 14c12 0 17 17 21 34 6 22-6 34-21 34S24 70 29 48C33 31 38 14 50 14z" fill="#b5d65a"/><path d="M50 22c9 0 13 13 16 27 4 17-5 26-16 26S30 66 34 49C37 35 41 22 50 22z" fill="#eef1a0"/>` +
    (pit
      ? '<circle cx="50" cy="54" r="13" fill="#8a5a2b"/><path d="M60 50a13 13 0 0 1-17 15a13 13 0 0 0 17-15z" fill="#6e4520"/><ellipse cx="45" cy="48" rx="4" ry="3" fill="#c48a55"/>'
      : '<circle cx="50" cy="54" r="13" fill="#d6e486"/><path d="M38 50a13 13 0 0 1 24 0a13 10 0 0 0-24 0z" fill="#c2d46c"/>') +
    '<ellipse cx="38" cy="30" rx="4" ry="9" fill="#fff" opacity=".45" transform="rotate(14 38 30)"/>',
  skin:
    kShell +
    '<path d="M50 14c12 0 17 17 21 34 6 22-6 34-21 34S24 70 29 48C33 31 38 14 50 14z" fill="#9cbf4e"/><path d="M50 18c10 0 14 15 18 30 5 20-5 30-18 30S28 68 32 48C35 33 40 18 50 18z" fill="#6d9a34"/><path d="M33 46c3-14 8-24 14-27-5 8-8 18-10 28z" fill="#5a8429"/>',
  pit: '<circle cx="50" cy="50" r="44" fill="#8a5a2b"/><path d="M84 36a44 44 0 0 1-60 50a44 44 0 0 0 60-50z" fill="#6e4520"/><ellipse cx="36" cy="32" rx="12" ry="9" fill="#c48a55"/>',
  lime: '<circle cx="50" cy="50" r="36" fill="#7cc242"/><path d="M82 34a36 36 0 0 1-50 47a36 36 0 0 0 50-47z" fill="#5fa32c"/><ellipse cx="37" cy="35" rx="10" ry="6" fill="#b8e27a" transform="rotate(-35 37 35)"/><ellipse cx="87" cy="50" rx="5" ry="4" fill="#5fa32c"/><ellipse cx="13" cy="50" rx="4" ry="3" fill="#5fa32c"/>',
  limeHalf:
    '<circle cx="50" cy="50" r="34" fill="#5fa32c"/><circle cx="50" cy="50" r="29" fill="#eef7c2"/><circle cx="50" cy="50" r="25" fill="#c9e66b"/><g stroke="#eef7c2" stroke-width="3" stroke-linecap="round"><path d="M50 27v46M27 50h46M34 34l32 32M66 34L34 66"/></g><circle cx="50" cy="50" r="5" fill="#eef7c2"/><ellipse cx="38" cy="36" rx="7" ry="4" fill="#fff" opacity=".5" transform="rotate(-35 38 36)"/>',
  limeRind:
    '<circle cx="50" cy="50" r="34" fill="#5fa32c"/><circle cx="50" cy="50" r="28" fill="#d9ec9c"/><circle cx="50" cy="50" r="22" fill="#b9d873"/>',
  tom:
    '<circle cx="50" cy="52" r="36" fill="#ef4b3f"/><path d="M84 40a36 36 0 0 1-55 43a36 36 0 0 0 55-43z" fill="#c9342a"/><ellipse cx="35" cy="38" rx="10" ry="6" fill="#ff8c7f" transform="rotate(-35 35 38)"/><g fill="#4f9a3a">' +
    [0, 72, 144, 216, 288]
      .map(a => `<ellipse cx="50" cy="15" rx="4" ry="9" transform="rotate(${a} 50 24)"/>`)
      .join('') +
    '</g><circle cx="50" cy="24" r="4" fill="#3d7e2c"/>',
  tomHalves: kTomFace(26) + kTomFace(74),
  tomDice: kPile(
    11,
    (x, y, i) =>
      `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" rx="3.5" fill="${i % 3 ? '#ef4b3f' : '#d93a2f'}" transform="rotate(${i * 23} ${x} ${y})"/><rect x="${x - 4.5}" y="${y - 4.5}" width="8" height="7" rx="2" fill="#ff8c7f" transform="rotate(${i * 23} ${x} ${y})"/><circle cx="${x + 1}" cy="${y + 1}" r="1.6" fill="#ffd36b"/>`
  ),
  onion:
    '<circle cx="50" cy="52" r="36" fill="#a8579f"/><path d="M84 40a36 36 0 0 1-55 43a36 36 0 0 0 55-43z" fill="#86407e"/><g stroke="#c97fc1" stroke-width="2" fill="none" opacity=".8"><path d="M50 18q-18 34 0 70"/><path d="M50 18q18 34 0 70"/></g><ellipse cx="35" cy="38" rx="10" ry="6" fill="#d99bd2" transform="rotate(-35 35 38)"/><path d="M50 17l-4-9M50 17l1-11M50 17l5-9" stroke="#e0c79a" stroke-width="3" stroke-linecap="round"/>',
  onionHalves: kOniFace(26) + kOniFace(74),
  onionDice: kPile(
    13,
    (x, y, i) =>
      `<rect x="${x - 5.5}" y="${y - 5}" width="11" height="10" rx="2.5" fill="#f8eef7" stroke="#b86fb0" stroke-width="1.8" transform="rotate(${i * 31} ${x} ${y})"/>`
  ),
  cil:
    '<g stroke="#5c9a3a" stroke-width="3" stroke-linecap="round" fill="none"><path d="M50 94L46 52M50 94L30 40M50 94L68 36M50 94L58 26M50 94L38 24"/></g><rect x="44" y="76" width="12" height="7" rx="3" fill="#ef9a5a"/>' +
    [
      [46, 48],
      [28, 38],
      [68, 32],
      [58, 22],
      [38, 20],
      [22, 54],
      [76, 50],
    ]
      .map(
        ([x, y]) =>
          `<g><circle cx="${x}" cy="${y}" r="9" fill="#4fa04a"/><circle cx="${x + 6}" cy="${y + 5}" r="6" fill="#3c8a3a"/><circle cx="${x - 6}" cy="${y + 4}" r="6" fill="#4fa04a"/><circle cx="${x - 2}" cy="${y - 3}" r="2.6" fill="#7cc46a"/></g>`
      )
      .join(''),
  cilChop:
    kPile(
      18,
      (x, y, i) =>
        `<circle cx="${x}" cy="${y}" r="${4 + (i % 3)}" fill="${['#4fa04a', '#3c8a3a', '#5bb055'][i % 3]}"/>`
    ) + kPile(6, (x, y) => `<circle cx="${x - 1}" cy="${y - 1}" r="1.6" fill="#7cc46a"/>`),
  tort: '<circle cx="50" cy="50" r="40" fill="#f4d48f"/><path d="M86 34a40 40 0 0 1-61 47a40 40 0 0 0 61-47z" fill="#e8bf6e"/><g fill="#d9a45a" opacity=".55"><circle cx="38" cy="46" r="3"/><circle cx="60" cy="38" r="2.5"/><circle cx="56" cy="64" r="3"/><circle cx="34" cy="64" r="2.2"/><circle cx="68" cy="54" r="2"/></g><ellipse cx="34" cy="30" rx="12" ry="6" fill="#fff6d8" opacity=".7" transform="rotate(-35 34 30)"/>',
  tortStack:
    '<circle cx="54" cy="54" r="40" fill="#e8bf6e"/><circle cx="50" cy="50" r="40" fill="#f4d48f"/><g fill="#d9a45a" opacity=".55"><circle cx="38" cy="46" r="3"/><circle cx="60" cy="38" r="2.5"/><circle cx="56" cy="64" r="3"/></g><ellipse cx="34" cy="30" rx="12" ry="6" fill="#fff6d8" opacity=".7" transform="rotate(-35 34 30)"/>',
  wedge: `<path d="${kWedgeP}" fill="#f4d48f" stroke="#e2b968" stroke-width="3" stroke-linejoin="round"/><g fill="#d9a45a" opacity=".55"><circle cx="44" cy="46" r="3"/><circle cx="58" cy="30" r="2.4"/><circle cx="52" cy="68" r="2.4"/></g>`,
  chip: `<path d="${kWedgeP}" fill="#f5b942" stroke="#d98f1e" stroke-width="3" stroke-linejoin="round"/><path d="M47 80L30 28" stroke="#ffd877" stroke-width="5" stroke-linecap="round"/><g fill="#fff"><rect x="56" y="36" width="3.4" height="3.4"/><rect x="44" y="52" width="3.4" height="3.4"/><rect x="60" y="58" width="3.4" height="3.4"/><rect x="50" y="26" width="3" height="3"/></g>`,
  // tools, drawn lying flat on the counter
  knife:
    '<path d="M10 100V34Q10 10 22 4Q30 26 30 52V100Z" fill="#e9eef5"/><path d="M10 100V34Q10 12 20 6Q16 30 16 52V100Z" fill="#fff"/><path d="M26 100V48Q26 28 24 14Q30 30 30 52V100Z" fill="#c9d3df"/><rect x="7" y="98" width="26" height="8" rx="4" fill="#9fb0c2"/><rect x="9" y="104" width="22" height="52" rx="11" fill="#2a9d8f"/><rect x="9" y="104" width="8" height="52" rx="4" fill="#4fc0b2"/><circle cx="20" cy="120" r="3" fill="#e9eef5"/><circle cx="20" cy="140" r="3" fill="#e9eef5"/>',
  spoon:
    '<ellipse cx="20" cy="26" rx="17" ry="23" fill="#dfe6ee"/><ellipse cx="20" cy="28" rx="13" ry="18" fill="#c3cfdb"/><ellipse cx="14" cy="18" rx="4" ry="8" fill="#fff"/><g class="blob"><ellipse cx="20" cy="28" rx="12" ry="16" fill="#b5d65a"/><ellipse cx="22" cy="31" rx="8" ry="11" fill="#d9e98c"/><ellipse cx="15" cy="22" rx="3" ry="5" fill="#fff" opacity=".6"/></g><path d="M17 48h6l3 64q0 6-6 6t-6-6z" fill="#f2a6c0"/><path d="M20 48h3l3 64q0 6-6 6z" fill="#e08aa8"/>',
  masher:
    '<rect x="4" y="4" width="36" height="26" rx="9" fill="#dfe6ee"/><rect x="4" y="18" width="36" height="12" rx="6" fill="#c3cfdb"/><g fill="#9fb0c2"><circle cx="13" cy="12" r="3"/><circle cx="22" cy="12" r="3"/><circle cx="31" cy="12" r="3"/><circle cx="13" cy="22" r="3"/><circle cx="22" cy="22" r="3"/><circle cx="31" cy="22" r="3"/></g><rect x="8" y="6" width="10" height="3" rx="1.5" fill="#fff"/><rect x="19" y="30" width="6" height="28" fill="#c3cfdb"/><rect x="19" y="30" width="3" height="28" fill="#dfe6ee"/><rect x="14" y="56" width="16" height="60" rx="8" fill="#ffb347"/><rect x="14" y="56" width="6" height="60" rx="3" fill="#ffd08a"/><circle cx="22" cy="106" r="3" fill="#e08f2a"/>',
  shaker:
    '<rect x="6" y="20" width="28" height="56" rx="10" fill="#e3f2fb"/><rect x="6" y="42" width="28" height="34" rx="10" fill="#fff"/><g fill="#dfe6ee"><circle cx="14" cy="52" r="1.4"/><circle cx="24" cy="58" r="1.4"/><circle cx="17" cy="66" r="1.4"/><circle cx="27" cy="68" r="1.4"/><circle cx="22" cy="48" r="1.4"/></g><rect x="25" y="23" width="6" height="50" rx="3" fill="#c7dfee" opacity=".8"/><rect x="10" y="25" width="4" height="44" rx="2" fill="#fff"/><path d="M8 22V12q0-9 12-9t12 9v10z" fill="#c9d3df"/><path d="M24 4q8 2 8 8v10h-6V12q0-5-2-8z" fill="#a9b7c6"/><rect x="5" y="18" width="30" height="6" rx="3" fill="#9fb0c2"/><g fill="#6f7d8d"><circle cx="15" cy="10" r="1.6"/><circle cx="20" cy="7" r="1.6"/><circle cx="25" cy="10" r="1.6"/></g>',
};
KA.chipDip =
  KA.chip +
  '<path d="M28 30q22-16 44 0q4 16-22 22q-26-6-22-22z" fill="#9ccb48"/><path d="M50 52q20-4 22-22q2 14-22 22z" fill="#86b83a"/><rect x="40" y="30" width="6" height="6" rx="1.5" fill="#ef4b3f"/><rect x="55" y="36" width="5" height="5" rx="1.5" fill="#f8eef7"/><ellipse cx="40" cy="26" rx="7" ry="3" fill="#fff" opacity=".5"/>';
const PREP = [KA.avo, KA.lime, null, KA.tom, KA.onion, KA.cil, KA.tortStack]; // straight on the counter above the board; slot 2 is where the shaker lies
const PREP_STEP = [1, 3, 99, 6, 7, 8, 9]; // a dish is empty once this many steps are done

// ---------- particles (canvas) ----------
const KP = [];
let kpRaf = 0,
  kctx = null;
function kpSize() {
  const r = kW.getBoundingClientRect(),
    d = window.devicePixelRatio || 1;
  kFx.width = Math.round(r.width * d);
  kFx.height = Math.round(r.height * d);
  kctx = kFx.getContext('2d');
  kctx.setTransform(d, 0, 0, d, 0, 0);
}
function kpSpawn(type, x, y, n, o) {
  o = o || {};
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283,
      s = (o.speed || 60) * (0.4 + Math.random() * 0.8);
    KP.push({
      type,
      x: x + (Math.random() - 0.5) * (o.spread || 10),
      y: y + (Math.random() - 0.5) * (o.spread || 10),
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s + (o.vy || 0),
      life: 0,
      max: (o.life || 0.7) * (0.7 + Math.random() * 0.6),
      size: (o.size || 4) * (0.6 + Math.random() * 0.8),
      color: o.colors ? o.colors[i % o.colors.length] : o.color || '#fff',
      rot: Math.random() * 6,
    });
  }
  if (!kpRaf) {
    kpSize();
    let last = performance.now();
    const step = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      kctx.clearRect(0, 0, kFx.width, kFx.height);
      for (let i = KP.length - 1; i >= 0; i--) {
        const p = KP[i];
        p.life += dt;
        if (p.life >= p.max) {
          KP.splice(i, 1);
          continue;
        }
        const k = p.life / p.max;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.type !== 'heart') {
          p.vx *= 0.92;
          p.vy *= 0.92;
        }
        kctx.globalAlpha = Math.max(0, 1 - k);
        kctx.fillStyle = p.color;
        if (p.type === 'drop') {
          kctx.beginPath();
          kctx.ellipse(p.x, p.y, p.size * (1 - k * 0.6), p.size * 1.3 * (1 - k * 0.6), 0, 0, 6.283);
          kctx.fill();
        } else if (p.type === 'ring') {
          kctx.strokeStyle = p.color;
          kctx.lineWidth = 1.6;
          kctx.beginPath();
          kctx.arc(p.x, p.y, p.size * (0.3 + k * 1.4), 0, 6.283);
          kctx.stroke();
        } else if (p.type === 'steam') {
          kctx.globalAlpha = 0.35 * (1 - k);
          kctx.beginPath();
          kctx.arc(p.x, p.y - k * 40, p.size * (1 + k * 2), 0, 6.283);
          kctx.fill();
        } else if (p.type === 'heart') {
          const s = p.size;
          kctx.save();
          kctx.translate(p.x, p.y);
          kctx.beginPath();
          kctx.moveTo(0, s * 0.35);
          kctx.bezierCurveTo(-s, -s * 0.3, -s * 0.4, -s * 0.9, 0, -s * 0.35);
          kctx.bezierCurveTo(s * 0.4, -s * 0.9, s, -s * 0.3, 0, s * 0.35);
          kctx.fill();
          kctx.restore();
        } else if (p.type === 'spark') {
          const s = p.size * (1 - Math.abs(k - 0.5) * 1.6);
          kctx.save();
          kctx.translate(p.x, p.y);
          kctx.rotate(p.rot);
          kctx.beginPath();
          for (let j = 0; j < 8; j++) {
            const r = j % 2 ? s * 0.3 : s;
            kctx.lineTo(Math.cos(j * 0.785) * r, Math.sin(j * 0.785) * r);
          }
          kctx.fill();
          kctx.restore();
        } else {
          kctx.save();
          kctx.translate(p.x, p.y);
          kctx.rotate(p.rot + k * 3);
          kctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.8);
          kctx.restore();
        }
      }
      kctx.globalAlpha = 1;
      if (KP.length) kpRaf = requestAnimationFrame(step);
      else {
        kpRaf = 0;
        kctx.clearRect(0, 0, kFx.width, kFx.height);
      }
    };
    kpRaf = requestAnimationFrame(step);
  }
}
const kSparkle = (el, n) => {
  const [x, y] = kPt(el, 0.5, 0.45);
  kpSpawn('spark', x, y, n || 6, {
    spread: el.offsetWidth * 0.6,
    speed: 8,
    life: 0.9,
    size: 9,
    colors: ['#fff', '#fffbd0'],
  });
};

// ---------- positions ----------
function kPt(el, fx, fy) {
  const r = el.getBoundingClientRect(),
    w = kW.getBoundingClientRect();
  return [r.left - w.left + r.width * fx, r.top - w.top + r.height * fy];
}
const kRect = el => {
  const r = el.getBoundingClientRect(),
    w = kW.getBoundingClientRect();
  return {
    x: r.left - w.left,
    y: r.top - w.top,
    w: r.width,
    h: r.height,
    cx: r.left - w.left + r.width / 2,
    cy: r.top - w.top + r.height / 2,
  };
};
const kDishEl = i => $('#kPrep').children[i];
let KL = null;
function kLayout() {
  const b = kRect(kBoard),
    S = Math.min(b.w * 0.5, b.h * 0.66),
    pan = kRect(kPan);
  KL = {
    S,
    b,
    C: { x: b.cx, y: b.y + b.h * 0.5 },
    bowl: kRect(kBowl),
    scrap: kRect(kScrap),
    basket: kRect(kBasket),
    pan: { cx: pan.x + (pan.w * 88) / 140, cy: pan.cy, r: (pan.w * 34) / 140 },
    knife: { x: b.x + b.w * 0.93, y: b.y + b.h * 0.56, r: 0 },
  }; // upright along the right edge: handle toward you, edge facing out
  // the chef's knife has the board to itself; the masher and spreader rest on the counter below it
  KL.masher = { x: b.cx, y: b.y + b.h + S * 0.27, r: -90 };
  // the plate waits off screen until the last step, so measure where it will land, not where it is now
  const pe = $('#kPlate');
  KL.plate = {
    x: pe.offsetLeft,
    y: pe.offsetTop,
    w: pe.offsetWidth,
    h: pe.offsetHeight,
    cx: pe.offsetLeft + pe.offsetWidth / 2,
    cy: pe.offsetTop + pe.offsetHeight / 2,
  };
  KL.spreaderRest = KL.masher;
  // the spoon rests on the counter: right of the board (landscape) or between the pan and the bowl (portrait)
  const bw = KL.bowl,
    sc = KL.scrap;
  KL.spoon =
    kW.offsetWidth > kW.offsetHeight
      ? { x: (b.x + b.w + sc.x) / 2 + sc.w * 0.05, y: (bw.y + bw.h + sc.y) / 2 + bw.h * 0.12, r: 12 }
      : { x: (pan.x + pan.w + bw.x) / 2, y: bw.cy + bw.h * 0.05, r: 12 };
  // sandwich: no bowl or pan, so the spreader and spoon lie on the counter below the board
  if (kPBJ()) {
    const land = kW.offsetWidth > kW.offsetHeight;
    KL.spreaderRest = land
      ? { x: b.x + b.w * 0.25, y: b.y + b.h + S * 0.27, r: -90 }
      : { x: b.x + b.w * 0.32, y: b.y + b.h + S * 0.27, r: -90 };
    KL.spoon = land
      ? { x: b.x + b.w * 0.78, y: b.y + b.h + S * 0.27, r: -90 }
      : { x: b.x + b.w * 0.32, y: b.y + b.h + S * 0.62, r: -90 };
  }
}
// where to put a mover so that the point `off` px along its own axis (down = +) lands on (x,y)
function kAnchor(x, y, off, r) {
  const a = (r * Math.PI) / 180;
  return { x: x + off * Math.sin(a), y: y - off * Math.cos(a), r };
}

// ---------- sounds ----------
const kChopS = () => {
  noiseBurst(0.035, 0.16);
  tone(150, 0, 0.07, 'sine', 0.14, 80);
};
const kThud = () => {
  tone(180, 0, 0.12, 'sine', 0.16, 80);
  noiseBurst(0.03, 0.06);
};
const kSquish = t => {
  noiseBurst(0.12, 0.05, t || 0);
  sweep(320, 180, 0.12, 'sine', 0.04, t || 0);
};
const kPlop = () => {
  sweep(420, 160, 0.12, 'sine', 0.08);
  noiseBurst(0.06, 0.05);
};
const kPopS = () => sweep(500, 900, 0.12, 'sine', 0.1);
const kWakeS = () => {
  tone(1320, 0, 0.1, 'sine', 0.045);
  tone(1760, 0.07, 0.12, 'sine', 0.04);
  tone(2200, 0.14, 0.14, 'sine', 0.03);
};
const kWhoosh = () => noiseBurst(0.18, 0.025);
const kClink = () => {
  tone(2400, 0, 0.15, 'triangle', 0.04);
  tone(3100, 0, 0.1, 'sine', 0.025);
};
const kCrunch = t => {
  for (let k = 0; k < 4; k++) noiseBurst(0.05, 0.16, (t || 0) + k * 0.075);
};
function kSizzle(sec) {
  for (let k = 0; k < sec * 8; k++) noiseBurst(0.16, 0.03, k * 0.125);
}

// ---------- movers ----------
const kSH0 = 'drop-shadow(3px 5px 0 rgba(90,60,30,.22))',
  kSH1 = 'drop-shadow(16px 22px 0 rgba(90,60,30,.13))',
  kSPRING = 'cubic-bezier(.34,1.56,.64,1)';
const kT = p => `translate(${p.x}px,${p.y}px) translate(-50%,-50%) rotate(${p.r}deg) scale(${p.s})`;
function kMk(art, w, h, vb, cls) {
  const m = document.createElement('div');
  m.className = 'kMv ' + (cls || '');
  m.style.width = w + 'px';
  m.style.height = h + 'px';
  m.innerHTML = `<div class="kArt"><div class="kEdge">${kSvg(art, vb)}</div></div>`;
  kW.insertBefore(m, kFx);
  m.art = m.firstChild;
  m.edge = m.art.firstChild;
  m.vb = vb;
  return m;
}
const kSet = (m, art) => {
  m.edge.innerHTML = kSvg(art, m.vb);
};
function kPut(m, p) {
  m.p = { x: 0, y: 0, r: 0, s: 1, ...m.p, ...p };
  m.style.transform = kT(m.p);
  return m;
}
const kBg = p => {
  p && p.catch && p.catch(() => {});
  return p;
};
const kWait = ms => new Promise(r => setTimeout(r, ms / kSpd()));
// cook faster while more than one step is waiting (5-trial games queue two steps per answer)
const kSpd = () => (KT.to - KT.done > 1 ? 1.7 : 1);
(function kSpeedLoop() {
  requestAnimationFrame(kSpeedLoop);
  if (!KT.busy) return;
  const v = kSpd();
  kW.getAnimations({ subtree: true }).forEach(a => {
    if (a.playbackRate !== v) a.playbackRate = v;
  });
})();
// every await in a recipe step goes through g(): if the scene was reset meanwhile, the step stops
const kGuard = tok => async p => {
  const v = await p;
  if (tok !== KT.tok) throw 'kstop';
  return v;
};
function kHop(m, to, dur, o) {
  o = o || {};
  dur = dur || 520;
  const a = { ...m.p },
    b = { ...a, ...to },
    d = Math.hypot(b.x - a.x, b.y - a.y);
  const mid = {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2 - d * (o.arc == null ? 0.15 : o.arc),
    r: (a.r + b.r) / 2,
    s: Math.max(a.s, b.s) * (o.lift || 1.16),
  };
  m.p = b;
  m.style.transform = kT(b);
  m.classList.add('fly');
  const tr =
    o.trail === false
      ? 0
      : setInterval(() => {
          const [x, y] = kPt(m, 0.5, 0.5);
          kpSpawn('spark', x, y, 1, { speed: 20, life: 0.5, size: 6, colors: ['#fff', '#fffbd0'] });
        }, 90);
  if (d > 80 && !o.quiet) kWhoosh();
  m.art.animate([{ filter: kSH0 }, { filter: kSH1 }, { filter: kSH0 }], {
    duration: dur,
    easing: 'ease-in-out',
  });
  return m
    .animate([{ transform: kT(a) }, { transform: kT(mid), offset: 0.5 }, { transform: kT(b) }], {
      duration: dur,
      easing: 'cubic-bezier(.45,0,.55,1)',
    })
    .finished.finally(() => {
      clearInterval(tr);
      m.classList.remove('fly');
    });
}
function kSlide(m, to, dur, ease) {
  const a = { ...m.p },
    b = { ...a, ...to };
  m.p = b;
  m.style.transform = kT(b);
  return m.animate([{ transform: kT(a) }, { transform: kT(b) }], {
    duration: dur || 460,
    easing: ease || kSPRING,
  }).finished;
}
const kLand = m =>
  kBg(
    m.art.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.13,.87)' },
        { transform: 'scale(.95,1.05)' },
        { transform: 'scale(1.02,.98)' },
        { transform: 'scale(1)' },
      ],
      { duration: 400, easing: 'ease-out' }
    ).finished
  );
const kWiggle = (m, deg, dur) =>
  m.art.animate(
    [0, 1, -1, 0.6, -0.3, 0].map(k => ({ transform: `rotate(${k * (deg || 9)}deg)` })),
    { duration: dur || 460, easing: 'ease-in-out' }
  ).finished;
const kWobble = el =>
  kBg(
    el.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.08,.93)' },
        { transform: 'scale(.96,1.04)' },
        { transform: 'scale(1)' },
      ],
      { duration: 440, easing: 'ease-out' }
    ).finished
  );
function kWake(m) {
  kWakeS();
  const [x, y] = kPt(m, 0.5, 0.5);
  kpSpawn('spark', x, y, 6, {
    spread: m.offsetWidth * 0.6,
    speed: 30,
    life: 0.7,
    size: 8,
    colors: ['#fff', '#fffbd0'],
  });
  return m.art.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.12) rotate(-6deg)' },
      { transform: 'scale(.97) rotate(4deg)' },
      { transform: 'scale(1)' },
    ],
    { duration: 380, easing: 'ease-out' }
  ).finished;
}
const kBurst = (x, y, colors, n, size) =>
  kpSpawn('bit', x, y, n || 12, { speed: 150, size: size || 5, colors, life: 0.5 });
const kTwinkle = (x, y, n) =>
  kpSpawn('spark', x, y, n || 8, { spread: 40, speed: 40, life: 0.8, size: 9, colors: ['#fff', '#fffbd0'] });

// ---------- the tools ----------
function kTools() {
  const S = KL.S,
    it = KT.it,
    d = kRect(kDishEl(2));
  it.knife = kPut(kMk(KA.knife, S * 0.3, S * 1.2, '0 0 40 160', 'tool'), KL.knife);
  it.spoon = kPut(kMk(KA.spoon, S * 0.37, S * 1.1, '0 0 40 120', 'tool'), KL.spoon);
  if (kPBJ()) {
    it.spreader = kPut(kMk(KB.spreader, S * 0.3, S * 1.1, '0 0 40 150', 'tool'), KL.spreaderRest);
    it.spoon
      .querySelectorAll('.blob ellipse')
      .forEach((e, k) => e.setAttribute('fill', ['#8e3fa8', '#c27ad8', '#fff'][k]));
  } else {
    it.masher = kPut(kMk(KA.masher, S * 0.4, S * 1.1, '0 0 44 120', 'tool'), KL.masher);
    it.shaker = kPut(kMk(KA.shaker, S * 0.3, S * 0.6, '0 0 40 80', 'tool'), {
      x: d.cx,
      y: d.cy,
      r: 28,
      s: (d.w * 1.05) / (S * 0.6),
    });
    it.shaker.rest = { ...it.shaker.p };
  }
  [it.knife, it.spoon, it.masher, it.shaker, it.spreader].filter(Boolean).forEach(m =>
    m.addEventListener('pointerdown', e => {
      e.stopPropagation();
      ac();
      if (!m.classList.contains('fly') && !kToolTrick(m)) {
        kBg(kWiggle(m, 12));
        kWakeS();
      }
      logTap('tool');
    })
  );
}
const kKnifePos = (x, y, r) => kAnchor(x, y, -0.175 * KL.S * 1.2, r); // blade middle on (x,y)
const kSpoonPos = (x, y, r) => kAnchor(x, y, -0.28 * KL.S * 1.1, r); // bowl of the spoon on (x,y)
const kMasherPos = (x, y, r) => kAnchor(x, y, -0.36 * KL.S * 1.1, r); // masher head on (x,y)
async function kKnifeTo(g, x, y, r, wake) {
  const k = KT.it.knife;
  if (wake !== false) await g(kWake(k));
  await g(kHop(k, kKnifePos(x, y, r || 0), 500));
}
async function kStand(g, on) {
  const k = KT.it.knife;
  if (on)
    await g(
      k.edge.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.2)' }], {
        duration: 240,
        easing: 'ease-in-out',
        fill: 'forwards',
      }).finished
    );
  else {
    await g(
      k.edge.animate([{ transform: 'scaleX(.2)' }, { transform: 'scaleX(1)' }], {
        duration: 220,
        easing: 'ease-in-out',
        fill: 'forwards',
      }).finished
    );
    k.edge.getAnimations().forEach(a => a.cancel());
  }
}
// lift (bigger, shadow far away) then chop (shadow meets the blade); onHit runs at the moment of impact
async function kChop(g, onHit) {
  const k = KT.it.knife,
    UP = 'drop-shadow(20px 24px 0 rgba(90,60,30,.14))',
    DN = 'drop-shadow(1px 1px 0 rgba(90,60,30,.3))';
  await g(
    k.art.animate(
      [
        { transform: 'scale(1)', filter: kSH0 },
        { transform: 'scale(1.12)', filter: UP },
      ],
      { duration: 220, easing: 'ease-out', fill: 'forwards' }
    ).finished
  );
  await g(
    k.art.animate(
      [
        { transform: 'scale(1.12)', filter: UP },
        { transform: 'scale(.97)', filter: DN },
      ],
      { duration: 100, easing: 'ease-in', fill: 'forwards' }
    ).finished
  );
  kChopS();
  onHit && onHit();
  await g(
    k.art.animate(
      [
        { transform: 'scale(.97)', filter: DN },
        { transform: 'scale(1)', filter: kSH0 },
      ],
      { duration: 160, easing: 'ease-out', fill: 'forwards' }
    ).finished
  );
  k.art.getAnimations().forEach(a => a.cancel());
}
async function kHome(g, m, rest) {
  await g(kHop(m, rest, 520));
  kLand(m);
}
async function kKnifeHome(g) {
  await kStand(g, false);
  await kHome(g, KT.it.knife, KL.knife);
}

// ---------- things that stay put between steps (rebuilt the same way by kApply) ----------
function kScrapSlot(k) {
  const s = KL.scrap,
    a = [-2.3, -0.5, 1.3, 2.8, 0.4][k],
    rr = [0.1, 0.17, 0.15, 0.16, 0.02][k];
  return {
    x: s.cx + Math.cos(a) * s.w * rr,
    y: s.cy + Math.sin(a) * s.w * rr * 0.9,
    r: [30, -40, 150, 70, -20][k],
  };
}
const kScrapSize = { pit: 0.2, skin: 0.44, lime: 0.3, peel: 0.86 };
function kToScrap(g, m, k, kind, size) {
  const s = KL.scrap;
  return g(
    kHop(m, { ...kScrapSlot(k), s: (s.w * kScrapSize[kind]) / size }, 660, { lift: 1.5, arc: 0.3 })
  ).then(() => {
    kThud();
    kWobble(kScrap);
  });
}
function kScrapPut(name, art, size, k, kind) {
  const s = KL.scrap;
  KT.it[name] = kPut(kMk(art, size, size), { ...kScrapSlot(k), s: (s.w * kScrapSize[kind]) / size });
}
const kHalfPos = side => ({ x: KL.C.x + side * KL.S * 0.36, y: KL.C.y, r: side * 12 });
// tortilla wedges: wedge k is a 45 degree slice; its box centre sits .42 box above the slice's tip
const kWB = () => KL.S * 0.4;
function kWedgePos(k, spread) {
  const th = k * 45 + 22.5,
    a = (th * Math.PI) / 180,
    d = kWB() * 0.42 + (spread ? KL.S * 0.07 : 0);
  return { x: KL.C.x + Math.sin(a) * d, y: KL.C.y - Math.cos(a) * d, r: th, s: 1 };
}
function kBasketSlot(k) {
  const b = KL.basket,
    a = k * 0.785 + 0.3,
    rr = k % 2 ? 0.17 : 0.08;
  return {
    x: b.cx + Math.cos(a) * b.w * rr,
    y: b.cy + Math.sin(a) * b.w * rr,
    r: k * 47 + 20,
    s: (b.w * 0.42) / kWB(),
  };
}

// ---------- the recipe: ten steps ----------
async function kFetch(g, i, art, size) {
  const d = kRect(kDishEl(i)),
    m = kMk(art, size, size);
  kPut(m, { x: d.cx, y: d.cy, s: (d.w * 0.95) / size });
  kDishEl(i).classList.add('used');
  kPopS();
  await g(kHop(m, { x: KL.C.x, y: KL.C.y, r: 0, s: 1 }, 560, { lift: 1.25, arc: 0.25 }));
  kThud();
  kLand(m);
  await g(kWait(150));
  return m;
}
async function sAvoCut(g) {
  const { S, C } = KL,
    it = KT.it;
  const avo = await kFetch(g, 0, KA.avo, S);
  await kKnifeTo(g, C.x, C.y, 0);
  await kStand(g, true);
  await kChop(g, () => {
    kBurst(C.x, C.y, ['#b5d65a', '#eef1a0', '#3f7a2c']);
    avo.remove();
    it.hA = kPut(kMk(KA.half(true), S, S), { x: C.x, y: C.y });
    it.hB = kPut(kMk(KA.half(false), S, S), { x: C.x, y: C.y });
    kBg(kSlide(it.hA, kHalfPos(-1), 520));
    kBg(kSlide(it.hB, kHalfPos(1), 520));
  });
  await g(kWait(300));
  kTwinkle(C.x, C.y - S * 0.2);
  kWakeS();
  await kKnifeHome(g);
}
async function kScoop(g, half, first) {
  const sp = KT.it.spoon,
    b = KL.bowl,
    blob = sp.querySelector('.blob'),
    gu = kBowl.querySelector('.kGuac');
  await g(kHop(sp, kSpoonPos(half.p.x, half.p.y + KL.S * 0.04, -14), 420, { arc: 0.08 }));
  noiseBurst(0.25, 0.05);
  await g(kWiggle(sp, 7, 380));
  kSet(half, KA.skin);
  blob.style.opacity = 1;
  kWobble(half.art);
  await g(kHop(sp, kSpoonPos(b.cx, b.cy, 24), 540));
  blob.style.opacity = 0;
  kSquish();
  kPlop();
  kBurst(b.cx, b.cy, ['#9ccb48', '#c9e77a', '#86b83a'], 14, 6);
  const from = first ? 0 : 0.72,
    to = first ? 0.72 : 1;
  await g(
    gu.animate(
      [
        { transform: `scale(${from})` },
        { transform: `scale(${to * 1.15})` },
        { transform: `scale(${to * 0.93})` },
        { transform: `scale(${to})` },
      ],
      { duration: 520, easing: 'ease-out', fill: 'forwards' }
    ).finished
  );
}
async function sAvoScoop(g) {
  const { S } = KL,
    it = KT.it,
    sp = it.spoon;
  await g(kWake(sp));
  // the spoon digs under the pit and flicks it out: the kid-safe way
  const px = it.hA.p.x,
    py = it.hA.p.y + S * 0.04;
  await g(kHop(sp, kSpoonPos(px, py + S * 0.07, -8), 520));
  noiseBurst(0.25, 0.05);
  await g(
    sp.art.animate(
      [
        { transform: 'rotate(0)' },
        { transform: 'rotate(-14deg) translateY(4px)' },
        { transform: 'rotate(8deg) translateY(-6px)' },
      ],
      { duration: 400, easing: 'ease-in-out' }
    ).finished
  );
  kSet(it.hA, KA.half(false));
  it.pit = kPut(kMk(KA.pit, S * 0.27, S * 0.27), { x: px, y: py });
  kPopS();
  kClink();
  kTwinkle(px, py, 6);
  await kToScrap(g, it.pit, 0, 'pit', S * 0.27);
  await kScoop(g, it.hA, true);
  await kScoop(g, it.hB, false);
  kBowl
    .querySelector('.kGuac')
    .getAnimations()
    .forEach(a => a.cancel());
  kW.classList.add('d2');
  kTwinkle(KL.bowl.cx, KL.bowl.cy, 10);
  kPopS();
  kBg(kHome(g, sp, KL.spoon));
  await kToScrap(g, it.hA, 1, 'skin', S);
  await kToScrap(g, it.hB, 2, 'skin', S);
  it.skinA = it.hA;
  it.skinB = it.hB;
  delete it.hA;
  delete it.hB;
}
async function sLime(g) {
  const { S, C } = KL,
    it = KT.it,
    b = KL.bowl,
    L = S * 0.55;
  const lime = await kFetch(g, 1, KA.lime, S * 0.6);
  await kKnifeTo(g, C.x, C.y, 0);
  await kStand(g, true);
  let la, lb;
  await kChop(g, () => {
    kBurst(C.x, C.y, ['#c9e66b', '#eef7c2'], 10, 4);
    lime.remove();
    la = kPut(kMk(KA.limeHalf, L, L), { x: C.x, y: C.y });
    lb = kPut(kMk(KA.limeHalf, L, L), { x: C.x, y: C.y });
    kBg(kSlide(la, { x: C.x - S * 0.24, r: -20 }, 480));
    kBg(kSlide(lb, { x: C.x + S * 0.24, r: 20 }, 480));
  });
  await g(kWait(250));
  kBg(kKnifeHome(g));
  // both halves float over the bowl and squeeze themselves
  await g(
    Promise.all([
      kHop(la, { x: b.cx - b.w * 0.14, y: b.cy - b.w * 0.05, s: (b.w * 0.36) / L }, 560),
      kHop(lb, { x: b.cx + b.w * 0.14, y: b.cy - b.w * 0.05, s: (b.w * 0.36) / L }, 560),
    ])
  );
  for (let k = 0; k < 3; k++) {
    const sq = [{ transform: 'scale(1)' }, { transform: 'scale(1.16,.78)' }, { transform: 'scale(1)' }];
    la.art.animate(sq, { duration: 300, easing: 'ease-in-out' });
    await g(lb.art.animate(sq, { duration: 300, easing: 'ease-in-out' }).finished);
    for (const m of [la, lb])
      kpSpawn('drop', m.p.x, m.p.y + b.w * 0.08, 3, {
        speed: 25,
        vy: 50,
        size: 4,
        color: 'rgba(214,240,140,.95)',
        life: 0.6,
      });
    tone(1500 - k * 120, 0, 0.06, 'sine', 0.04);
  }
  kW.classList.add('d3');
  kTwinkle(b.cx, b.cy, 6);
  kSet(la, KA.limeRind);
  kSet(lb, KA.limeRind);
  await kToScrap(g, la, 3, 'lime', L);
  await kToScrap(g, lb, 4, 'lime', L);
  it.limeA = la;
  it.limeB = lb;
}
async function sSalt(g) {
  const sh = KT.it.shaker,
    b = KL.bowl,
    h = KL.S * 0.6;
  await g(kWake(sh));
  // fly over the bowl with the cap pointing into it, then shake
  const tx = b.cx + b.w * 0.05,
    ty = b.cy - b.w * 0.05,
    r = -135,
    a = (r * Math.PI) / 180,
    dx = Math.sin(a),
    dy = -Math.cos(a);
  await g(kHop(sh, { x: tx - dx * h * 0.42, y: ty - dy * h * 0.42, r, s: 1 }, 560));
  for (let k = 0; k < 5; k++) {
    await g(
      sh.art.animate(
        [
          { transform: 'translateY(0)' },
          { transform: 'translateY(-10px)' },
          { transform: 'translateY(4px)' },
          { transform: 'translateY(0)' },
        ],
        { duration: 190 }
      ).finished
    );
    noiseBurst(0.07, 0.06);
    kpSpawn('bit', tx, ty, 5, { speed: 40, vy: 30, size: 3, color: '#ffffff', life: 0.55, spread: 16 });
  }
  kW.classList.add('d4');
  kTwinkle(b.cx, b.cy, 5);
  await kHome(g, sh, sh.rest);
}
async function sMash(g) {
  const m = KT.it.masher,
    b = KL.bowl,
    UP = 'drop-shadow(18px 22px 0 rgba(90,60,30,.14))';
  await g(kWake(m));
  for (let k = 0; k < 5; k++) {
    const x = b.cx + [0, -0.1, 0.1, -0.05, 0.06][k] * b.w,
      y = b.cy + [0, 0.06, -0.06, -0.08, 0.08][k] * b.w;
    await g(kHop(m, kMasherPos(x, y, -20), k ? 200 : 520, { arc: k ? 0 : 0.15, trail: !k, quiet: k > 0 }));
    await g(
      m.art.animate(
        [
          { transform: 'scale(1.1)', filter: UP },
          { transform: 'scale(.94)', filter: kSH0 },
        ],
        { duration: 150, easing: 'ease-in' }
      ).finished
    );
    kSquish();
    kBurst(x, y, ['#9ccb48', '#c9e77a'], 6, 4);
    kWobble(kBowl);
    if (k === 2) kW.classList.add('d5');
  }
  kTwinkle(b.cx, b.cy, 6);
  await kHome(g, m, KL.masher);
}
// tomato, onion, cilantro: chop in place, then the knife scoops the pile into the bowl
async function sDice(g, c) {
  const { S, C } = KL,
    b = KL.bowl,
    k = KT.it.knife;
  const it = await kFetch(g, c.dish, c.whole, S * 0.66);
  await kKnifeTo(g, C.x, C.y, 0);
  await kStand(g, true);
  const cuts = c.halves
    ? [
        [0, 0],
        [-0.13, 90],
        [0.13, 90],
        [0, 0],
      ]
    : [
        [-0.12, 0],
        [0, 0],
        [0.12, 0],
      ];
  for (let n = 0; n < cuts.length; n++) {
    const [dx, r] = cuts[n];
    if (n) await g(kSlide(k, kKnifePos(C.x + dx * S, C.y, r), 200, 'ease-in-out'));
    await kChop(g, () => {
      kBurst(C.x + dx * S, C.y, c.bits, 8, 5);
      kWobble(it.art);
      if (n === 0 && c.halves) kSet(it, c.halves);
      if (n === cuts.length - 1) kSet(it, c.dice);
    });
  }
  await kStand(g, false);
  // knife slides under the pile, flat, and carries it to the bowl
  await g(kHop(k, kKnifePos(C.x, C.y + S * 0.04, -90), 300, { arc: 0.05, trail: false, quiet: 1 }));
  it.style.zIndex = 7;
  const to = { x: b.cx, y: b.cy, s: (b.w * 0.5) / (S * 0.66) };
  await g(Promise.all([kHop(it, to, 560), kHop(k, kKnifePos(b.cx, b.cy + S * 0.04, -90), 560)]));
  it.remove();
  kPlop();
  kBurst(b.cx, b.cy, c.bits, 14, 5);
  kWobble(kBowl);
  kW.classList.add(c.cls);
  kTwinkle(b.cx, b.cy, 5);
  await kHome(g, k, KL.knife);
}
async function sTort(g) {
  const { S, C } = KL,
    k = KT.it.knife,
    it = KT.it;
  const t = await kFetch(g, 6, KA.tort, S * 0.8);
  await kKnifeTo(g, C.x, C.y, 0);
  await kStand(g, true);
  for (let n = 0; n < 4; n++) {
    if (n) await g(kSlide(k, kKnifePos(C.x, C.y, n * 45), 240, 'ease-in-out'));
    await kChop(g, () => {
      kBurst(C.x, C.y, ['#f4d48f', '#e2b968'], 6, 4);
    });
  }
  t.remove();
  for (let n = 0; n < 8; n++) {
    it['w' + n] = kPut(kMk(KA.wedge, kWB(), kWB()), kWedgePos(n, false));
    kBg(kSlide(it['w' + n], kWedgePos(n, true), 460));
  }
  kTwinkle(C.x, C.y, 8);
  kWakeS();
  await kKnifeHome(g);
}
async function sFry(g) {
  const it = KT.it,
    P = KL.pan,
    ws = [...Array(8)].map((_, n) => it['w' + n]);
  kW.classList.add('frying');
  await g(
    Promise.all(
      ws.map((w, n) =>
        kWait(n * 90).then(() => {
          const a = n * 0.785,
            rr = n % 2 ? 0.55 : 0.25;
          return kHop(
            w,
            {
              x: P.cx + Math.cos(a) * P.r * rr,
              y: P.cy + Math.sin(a) * P.r * rr,
              r: w.p.r + 40,
              s: (P.r * 0.95) / kWB(),
            },
            520,
            { quiet: n > 0 }
          );
        })
      )
    )
  );
  kSizzle(1.6);
  for (let k = 0; k < 10; k++)
    kAt(k * 150, () => {
      kpSpawn('ring', P.cx + (Math.random() - 0.5) * P.r * 1.2, P.cy + (Math.random() - 0.5) * P.r * 1.2, 2, {
        speed: 4,
        size: 7,
        color: 'rgba(255,250,220,.9)',
        life: 0.7,
      });
      kpSpawn('steam', P.cx, P.cy - 10, 1, { speed: 10, size: 8, color: '#fff', life: 1.2 });
    });
  await g(kWait(900));
  ws.forEach(w => {
    kSet(w, KA.chip);
    kWobble(w.art);
  });
  kTwinkle(P.cx, P.cy, 8);
  tone(988, 0, 0.12, 'sine', 0.06);
  await g(kWait(600));
  kW.classList.remove('frying');
  await g(
    Promise.all(ws.map((w, n) => kWait(n * 80).then(() => kHop(w, kBasketSlot(n), 520, { quiet: n > 0 }))))
  );
  kCrunch();
  kWobble(kBasket);
  kTwinkle(KL.basket.cx, KL.basket.cy, 6);
  ws.forEach((w, n) => {
    it['c' + n] = w;
    delete it['w' + n];
  });
}
const KSTEPS = [
  sAvoCut,
  sAvoScoop,
  sLime,
  sSalt,
  sMash,
  g =>
    sDice(g, {
      dish: 3,
      whole: KA.tom,
      halves: KA.tomHalves,
      dice: KA.tomDice,
      bits: ['#ef4b3f', '#ff8c7f'],
      cls: 'd6',
    }),
  g =>
    sDice(g, {
      dish: 4,
      whole: KA.onion,
      halves: KA.onionHalves,
      dice: KA.onionDice,
      bits: ['#f8eef7', '#b86fb0'],
      cls: 'd7',
    }),
  g => sDice(g, { dish: 5, whole: KA.cil, dice: KA.cilChop, bits: ['#4fa04a', '#3c8a3a'], cls: 'd8' }),
  sTort,
  sFry,
];

// ================= second recipe: peanut butter, jelly and banana sandwich =================
// Same magic kitchen and step engine; its own art, steps, end state and endings.
let kUid = 0;
const KB = {
  slice: o => {
    o = o || {};
    return (
      `<path d="M16 34Q12 10 34 8Q50 0 66 8Q88 10 84 34L82 88Q82 95 75 95H25Q18 95 18 88Z" fill="#c98a45"/><path d="M23 36Q21 17 37 16Q50 10 63 16Q79 17 77 36L75 84Q75 89 70 89H30Q25 89 25 84Z" fill="#f6deb0"/>` +
      `<g fill="#e8c78f"><circle cx="38" cy="40" r="2"/><circle cx="58" cy="56" r="2.2"/><circle cx="44" cy="70" r="1.8"/><circle cx="64" cy="34" r="1.6"/><circle cx="34" cy="60" r="1.5"/></g>` +
      (o.pb
        ? `<g class="pb"><path d="M27 38Q26 22 39 21Q50 16 61 21Q74 22 73 38L71 81Q71 85 67 85H33Q29 85 29 81Z" fill="#b8752f"/><path d="M34 34q14-8 30 0M32 52q18-8 36 0M33 70q16-8 32 0" stroke="#d79a55" stroke-width="4" fill="none" stroke-linecap="round"/></g>`
        : '') +
      (o.jelly
        ? `<g class="jam"><path d="M27 38Q26 22 39 21Q50 16 61 21Q74 22 73 38L71 81Q71 85 67 85H33Q29 85 29 81Z" fill="#8e3fa8"/><ellipse cx="40" cy="36" rx="8" ry="4" fill="#c27ad8" opacity=".8"/><ellipse cx="60" cy="62" rx="6" ry="3" fill="#c27ad8" opacity=".6"/></g>`
        : '') +
      `<path d="M24 22Q30 13 40 13" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".5"/>`
    );
  },
  sandwich: `<path d="M19 37Q15 13 37 11Q53 3 69 11Q91 13 87 37L85 91Q85 98 78 98H28Q21 98 21 91Z" fill="#8e3fa8"/><path d="M15 33Q12 10 33 8Q49 1 65 8Q86 10 83 33L81 87Q81 93 75 93H25Q18 93 18 87Z" fill="#c98a45"/><path d="M22 35Q20 16 36 15Q49 9 62 15Q78 16 76 35L74 83Q74 88 69 88H29Q24 88 24 83Z" fill="#eccb94"/><g fill="#dcb578"><circle cx="38" cy="40" r="2"/><circle cx="58" cy="56" r="2.2"/><circle cx="44" cy="70" r="1.8"/></g><path d="M24 22Q30 13 40 13" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".5"/>`,
  // a sandwich half, cut corner to corner; the cut edge shows jelly, peanut butter and a banana coin
  half: bites => {
    const id = 'kb' + kUid++;
    return `<defs><mask id="${id}"><rect x="-10" y="-10" width="120" height="120" fill="#fff"/>${(bites || []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000"/>`).join('')}</mask></defs>
    <g mask="url(#${id})"><path d="M14 16L88 86H14Z" fill="#8e3fa8"/><path d="M12 12L84 82L80 84H18Q12 84 12 78Z" fill="#c98a45"/><path d="M18 22L72 76H22Q18 76 18 72Z" fill="#eccb94"/>
    <path d="M17 17L86 85" stroke="#b8752f" stroke-width="4"/><path d="M19 15L88 83" stroke="#8e3fa8" stroke-width="3.5"/><circle cx="54" cy="52" r="6" fill="#fff3c4"/><circle cx="54" cy="52" r="2" fill="#e8d9a0"/>
    <g fill="#dcb578"><circle cx="30" cy="58" r="2"/><circle cx="26" cy="40" r="1.6"/></g></g>`;
  },
  loaf: `<rect x="10" y="22" width="80" height="58" rx="26" fill="#c98a45"/><rect x="10" y="22" width="80" height="44" rx="22" fill="#e0a65e"/><g stroke="#c98a45" stroke-width="4" stroke-linecap="round"><path d="M30 34q4 10 0 20M48 32q4 12 0 24M66 34q4 10 0 20"/></g><ellipse cx="30" cy="30" rx="10" ry="4" fill="#fff" opacity=".35"/>`,
  jar: (
    lid,
    inner,
    shine
  ) => `<circle cx="50" cy="52" r="40" fill="#dfe7ee"/><circle cx="50" cy="52" r="33" fill="${inner}"/><path d="M30 40q20-14 40 0" stroke="${shine}" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="50" cy="52" r="40" fill="none" stroke="#c3cfdb" stroke-width="4"/>
    <g class="lid"><circle cx="50" cy="52" r="42" fill="${lid}"/><circle cx="50" cy="52" r="42" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="5" stroke-dasharray="4 5"/><circle cx="50" cy="52" r="26" fill="rgba(255,255,255,.18)"/><ellipse cx="36" cy="36" rx="9" ry="5" fill="#fff" opacity=".45" transform="rotate(-35 36 36)"/></g>`,
  lid: c =>
    `<circle cx="50" cy="50" r="42" fill="${c}"/><circle cx="50" cy="50" r="42" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="5" stroke-dasharray="4 5"/><circle cx="50" cy="50" r="26" fill="rgba(255,255,255,.18)"/><ellipse cx="36" cy="34" rx="9" ry="5" fill="#fff" opacity=".45" transform="rotate(-35 36 34)"/>`,
  banana: `<path d="M10 72Q26 30 78 18Q88 16 90 24Q60 32 42 64Q30 84 16 82Q6 80 10 72Z" fill="#ffd84d"/><path d="M42 64Q60 32 90 24Q88 30 80 32Q58 40 46 66Q36 84 22 84Q34 80 42 64z" fill="#e9b92c"/><path d="M88 18l6-4" stroke="#6b4a2b" stroke-width="5" stroke-linecap="round"/><circle cx="12" cy="78" r="3.5" fill="#6b4a2b"/><path d="M24 64Q36 40 66 28" stroke="#fff2a8" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  peeled: `<g fill="#ffd84d"><path d="M50 50L8 30Q4 40 16 46Z"/><path d="M50 50L30 92Q42 94 46 82Z"/><path d="M50 50L94 70Q96 60 84 56Z"/></g><g fill="#e9b92c"><path d="M50 50L16 46Q10 44 8 38Z"/><path d="M50 50L46 82Q44 90 36 92Z"/></g>
    <path d="M14 66Q30 34 80 24Q88 24 86 30Q58 38 42 64Q32 80 20 78Q10 76 14 66Z" fill="#fff3c4"/><path d="M42 64Q58 38 86 30Q84 34 78 35Q58 42 46 66Q38 80 26 80Q36 76 42 64z" fill="#f0e2a8"/>`,
  peel: `<g transform="rotate(-35 50 50)"><ellipse cx="50" cy="26" rx="15" ry="24" fill="#ffd84d" stroke="#c99a1e" stroke-width="2"/><ellipse cx="50" cy="7" rx="5" ry="4" fill="#6b4a2b"/></g><g transform="rotate(55 50 50)"><ellipse cx="50" cy="28" rx="14" ry="22" fill="#f2c43a" stroke="#c99a1e" stroke-width="2"/><ellipse cx="50" cy="11" rx="5" ry="4" fill="#6b4a2b"/></g><g transform="rotate(150 50 50)"><ellipse cx="50" cy="30" rx="14" ry="20" fill="#fff0a8" stroke="#c99a1e" stroke-width="2"/><ellipse cx="50" cy="15" rx="5" ry="4" fill="#6b4a2b"/></g><g transform="rotate(235 50 50)"><ellipse cx="50" cy="27" rx="15" ry="23" fill="#ffd84d" stroke="#c99a1e" stroke-width="2"/><ellipse cx="50" cy="9" rx="5" ry="4" fill="#6b4a2b"/></g><circle cx="50" cy="50" r="10" fill="#e9b92c" stroke="#c99a1e" stroke-width="2"/><rect x="46" y="42" width="8" height="11" rx="3" fill="#6b4a2b"/>`,
  coins: [
    [18, 62],
    [32, 52],
    [46, 44],
    [60, 36],
    [74, 30],
  ]
    .map(
      ([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="9" fill="#fff3c4"/><circle cx="${x + 2}" cy="${y + 2}" r="9" fill="none" stroke="#f0e2a8" stroke-width="3"/><circle cx="${x}" cy="${y}" r="2.4" fill="#e8d9a0"/>`
    )
    .join(''),
  coin: `<circle cx="50" cy="50" r="44" fill="#fff3c4"/><circle cx="54" cy="54" r="40" fill="none" stroke="#f0e2a8" stroke-width="8"/><circle cx="50" cy="50" r="12" fill="#e8d9a0"/><g fill="#d9c58a"><circle cx="40" cy="38" r="3"/><circle cx="62" cy="42" r="3"/><circle cx="56" cy="62" r="3"/></g>`,
  spreader: `<path d="M13 92V22Q13 6 20 4Q27 6 27 22V92Z" fill="#e9eef5"/><path d="M13 92V22Q13 8 18 5Q17 24 17 92Z" fill="#fff"/><path d="M23 92V24Q23 12 21 6Q27 10 27 24V92Z" fill="#c9d3df"/><g class="blob"><ellipse cx="20" cy="22" rx="8" ry="15" fill="#b8752f"/><ellipse cx="18" cy="18" rx="3" ry="6" fill="#d79a55"/></g>
    <rect x="11" y="90" width="18" height="7" rx="3" fill="#9fb0c2"/><rect x="12" y="96" width="16" height="50" rx="8" fill="#ff8fb1"/><rect x="12" y="96" width="6" height="50" rx="3" fill="#ffb3c9"/>`,
  plate: `<circle cx="53" cy="55" r="46" fill="#7fb79c" opacity=".55"/><circle cx="50" cy="50" r="46" fill="#fff"/><circle cx="50" cy="50" r="40" fill="none" stroke="#bfe3f2" stroke-width="3"/><circle cx="50" cy="50" r="32" fill="#f5fbff"/><path d="M20 32q10-14 26-17" stroke="#e3f2fa" stroke-width="5" stroke-linecap="round" fill="none"/>`,
};
const PREP_PBJ = [
  KB.loaf,
  KB.jar('#e63946', '#b8752f', '#d79a55'),
  KB.jar('#8e3fa8', '#8e3fa8', '#c27ad8'),
  KB.banana,
];
const PREP_PBJ_STEP = [99, 99, 99, 6];
const kPBJ = () => KT.rec === 'pbj';
// positions on the board
const kSlicePos = side => ({ x: KL.C.x + side * KL.S * 0.42, y: KL.C.y - KL.S * 0.16, r: side * 4 });
const kBananaPos = () => ({ x: KL.C.x, y: KL.C.y + KL.S * 0.44, r: 0 });
const KCOIN = [
  [-0.13, -0.15],
  [0.13, -0.15],
  [0, 0],
  [-0.13, 0.15],
  [0.13, 0.15],
];
const kCoinPos = k => {
  const L = kSlicePos(-1);
  return { x: L.x + KCOIN[k][0] * KL.S, y: L.y + KCOIN[k][1] * KL.S + KL.S * 0.03, r: k * 40 };
};
const kHalfPlate = k => {
  const p = KL.plate;
  return {
    x: p.cx + (k ? 0.12 : -0.12) * p.w,
    y: p.cy + (k ? 0.1 : -0.1) * p.w,
    r: k ? 185 : 5,
    s: (p.w * 0.4) / (KL.S * 0.5),
  };
};
const kSpreaderPos = (x, y, r) => kAnchor(x, y, -0.36 * KL.S * 1.1, r); // blade tip area on (x,y)
const kLidSpot = i => {
  const d = kRect(kDishEl(i));
  return { x: d.cx + d.w * 0.55, y: d.cy + d.w * 0.62, r: 20, s: (d.w * 0.6) / (KL.S * 0.3) };
};

async function pbBread(g) {
  const { S } = KL,
    it = KT.it,
    d = kRect(kDishEl(0));
  for (const side of [-1, 1]) {
    const m = kMk(KB.slice(), S * 0.72, S * 0.72);
    kPut(m, { x: d.cx, y: d.cy, s: (d.w * 0.8) / (S * 0.72) });
    kPopS();
    await g(kHop(m, { ...kSlicePos(side), s: 1 }, 560, { lift: 1.25, arc: 0.25 }));
    kThud();
    kLand(m);
    it[side < 0 ? 'sL' : 'sR'] = m;
    await g(kWait(120));
  }
}
async function pbOpen(g, i, tool, blobCol) {
  const it = KT.it,
    d = kRect(kDishEl(i)),
    t = it[tool];
  // the lid twists off and lands beside the jar
  const lid = kMk(KB.lid(i === 1 ? '#e63946' : '#8e3fa8'), KL.S * 0.3, KL.S * 0.3);
  kPut(lid, { x: d.cx, y: d.cy, s: (d.w * 0.95) / (KL.S * 0.3) });
  kDishEl(i).classList.add('open');
  await g(
    lid.animate([{ transform: kT(lid.p) }, { transform: kT({ ...lid.p, r: 200 }) }], {
      duration: 420,
      easing: 'ease-in-out',
    }).finished
  );
  noiseBurst(0.1, 0.05);
  tone(700, 0, 0.08, 'sine', 0.06, 1100);
  await g(kHop(lid, kLidSpot(i), 480, { lift: 1.3 }));
  kThud();
  it['lid' + i] = lid;
  // the tool dips in and comes out loaded
  await g(kWake(t));
  const pos = tool === 'spoon' ? kSpoonPos(d.cx, d.cy, -20) : kSpreaderPos(d.cx, d.cy, -20);
  await g(kHop(t, pos, 520));
  noiseBurst(0.2, 0.05);
  await g(kWiggle(t, 8, 380));
  t.querySelectorAll('.blob ellipse').forEach((e, k) => e.setAttribute('fill', k ? blobCol[1] : blobCol[0]));
  t.querySelector('.blob').style.opacity = 1;
  tone(520, 0, 0.1, 'sine', 0.06, 780);
}
async function pbSpread(g, side, tool, layer) {
  const it = KT.it,
    t = it[tool],
    s = it[side < 0 ? 'sL' : 'sR'],
    P = kSlicePos(side),
    S = KL.S;
  const at = (dx, dy, r) =>
    tool === 'spoon' ? kSpoonPos(P.x + dx * S, P.y + dy * S, r) : kSpreaderPos(P.x + dx * S, P.y + dy * S, r);
  await g(kHop(t, at(-0.12, -0.14, -70), 480, { arc: 0.15 }));
  kSet(s, KB.slice(layer === 'pb' ? { pb: 1 } : { pb: side < 0 && KT.done > 2, jelly: 1 }));
  const L = s.querySelector(layer === 'pb' ? '.pb' : '.jam');
  L.style.transformBox = 'fill-box';
  L.style.transformOrigin = '30% 20%';
  L.animate(
    [
      { transform: 'scale(.15)', opacity: 0.6 },
      { transform: 'scale(1)', opacity: 1 },
    ],
    { duration: 1250, easing: 'ease-in-out' }
  );
  t.querySelector('.blob').style.opacity = 0;
  for (const [dx, dy, r] of [
    [0.12, -0.08, -70],
    [-0.12, -0.02, -110],
    [0.12, 0.04, -70],
    [-0.1, 0.1, -110],
    [0.1, 0.14, -70],
  ]) {
    noiseBurst(0.18, 0.045);
    await g(kSlide(t, at(dx, dy, r), 240, 'ease-in-out'));
  }
  kTwinkle(P.x, P.y, 6);
  await kHome(g, t, KL[tool === 'spoon' ? 'spoon' : 'spreaderRest']);
}
async function pbBanana(g) {
  const { S } = KL,
    it = KT.it,
    B = S * 0.6;
  const d = kRect(kDishEl(3)),
    b = kMk(KB.banana, B, B);
  kPut(b, { x: d.cx, y: d.cy, s: (d.w * 0.95) / B });
  kDishEl(3).classList.add('used');
  kPopS();
  await g(kHop(b, { ...kBananaPos(), s: 1 }, 560, { lift: 1.25, arc: 0.25 }));
  kThud();
  kLand(b);
  await g(kWait(150));
  // the peel pops open and flies to the scrap bowl
  await g(
    b.art.animate(
      [0, 1, -1, 1, 0].map(k => ({ transform: `rotate(${k * 6}deg)` })),
      { duration: 360 }
    ).finished
  );
  kSet(b, KB.peeled);
  kPopS();
  kBurst(b.p.x, b.p.y, ['#ffd84d', '#fff3c4'], 8, 4);
  kWobble(b.art);
  await g(kWait(350));
  const peel = kMk(KB.peel, B, B);
  kPut(peel, { ...b.p });
  kSet(b, KB.peeled.replace(/<g fill="#ffd84d">.*?<\/g><g fill="#e9b92c">.*?<\/g>/s, ''));
  await kToScrap(g, peel, 4, 'peel', B);
  it.peel = peel;
  it.ban = b;
}
async function pbSlice(g) {
  const { S } = KL,
    it = KT.it,
    k = it.knife,
    P = kBananaPos();
  await kKnifeTo(g, P.x, P.y, -62);
  await kStand(g, true);
  for (let n = 0; n < 3; n++) {
    if (n)
      await g(
        kSlide(k, kKnifePos(P.x + (n - 1) * S * 0.14, P.y - (n - 1) * S * 0.08, -62), 200, 'ease-in-out')
      );
    await kChop(g, () => {
      kBurst(P.x, P.y, ['#fff3c4', '#ffd84d'], 6, 4);
      kWobble(it.ban.art);
      if (n === 2) kSet(it.ban, KB.coins);
    });
  }
  await kKnifeHome(g);
}
async function pbCoins(g) {
  const { S } = KL,
    it = KT.it,
    P = kBananaPos();
  it.ban.remove();
  delete it.ban;
  for (let k = 0; k < 5; k++) {
    const c = kMk(KB.coin, S * 0.16, S * 0.16);
    kPut(c, { x: P.x + (k - 2) * S * 0.1, y: P.y - (k - 2) * S * 0.06 });
    it['coin' + k] = c;
    kCoinTone(k);
    await g(kHop(c, kCoinPos(k), 380, { arc: 0.4, quiet: k > 0 }));
    kLand(c);
  }
}
const kCoinTone = k => tone([523, 587, 659, 784, 880][k], 0, 0.12, 'triangle', 0.06);
async function pbClose(g) {
  const { S } = KL,
    it = KT.it,
    L = kSlicePos(-1),
    R = it.sR;
  // the jelly slice flips over onto the peanut butter slice
  sweep(300, 700, 0.4, 'sine', 0.05);
  const a = { ...R.p },
    mid = { x: (a.x + L.x) / 2, y: a.y - S * 0.35, r: 0, s: 1.15 };
  R.p = { ...L };
  R.style.transform = kT(L);
  R.art.animate(
    [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)', offset: 0.5 }, { transform: 'scaleX(1)' }],
    { duration: 600 }
  );
  setTimeout(() => kSet(R, KB.slice()), 300);
  await g(
    R.animate([{ transform: kT(a) }, { transform: kT(mid), offset: 0.5 }, { transform: kT(L) }], {
      duration: 600,
      easing: 'ease-in-out',
    }).finished
  );
  kSquish();
  kThud();
  for (let k = 0; k < 5; k++) {
    it['coin' + k].remove();
    delete it['coin' + k];
  }
  it.sL.remove();
  R.remove();
  delete it.sL;
  delete it.sR;
  it.sw = kPut(kMk(KB.sandwich, S * 0.76, S * 0.76), { ...L });
  kLand(it.sw);
  kTwinkle(L.x, L.y, 8);
}
async function pbCut(g) {
  const { S } = KL,
    it = KT.it,
    k = it.knife,
    P = { ...it.sw.p };
  await kKnifeTo(g, P.x, P.y, -45);
  await kStand(g, true);
  await kChop(g, () => {
    kBurst(P.x, P.y, ['#c98a45', '#8e3fa8', '#fff3c4'], 10, 4);
    it.sw.remove();
    delete it.sw;
    const H = S * 0.5;
    it.h0 = kPut(kMk(KB.half(), H, H), { x: P.x - S * 0.04, y: P.y + S * 0.04, r: 0 });
    it.h1 = kPut(kMk(KB.half(), H, H), { x: P.x + S * 0.04, y: P.y - S * 0.04, r: 180 });
    kBg(kSlide(it.h0, { x: P.x - S * 0.12, y: P.y + S * 0.12 }, 420));
    kBg(kSlide(it.h1, { x: P.x + S * 0.12, y: P.y - S * 0.12 }, 420));
  });
  await g(kWait(350));
  kBg(kKnifeHome(g));
  // the plate slides in from off screen
  kW.classList.add('plateIn');
  sweep(300, 700, 0.35, 'sine', 0.05);
  noiseBurst(0.25, 0.03);
  await g(kWait(650));
  kClink();
  for (const n of [0, 1]) {
    await g(kHop(it['h' + n], kHalfPlate(n), 560, { lift: 1.25 }));
    kThud();
    kLand(it['h' + n]);
  }
  kTwinkle(KL.plate.cx, KL.plate.cy, 10);
}
const KSTEPS_PBJ = [
  pbBread,
  g => pbOpen(g, 1, 'spreader', ['#b8752f', '#d79a55']),
  g => pbSpread(g, -1, 'spreader', 'pb'),
  g => pbOpen(g, 2, 'spoon', ['#8e3fa8', '#c27ad8']),
  g => pbSpread(g, 1, 'spoon', 'jam'),
  pbBanana,
  pbSlice,
  pbCoins,
  pbClose,
  pbCut,
];
function kApplyPBJ(n) {
  const { S } = KL,
    it = KT.it,
    H = S * 0.5;
  if (n >= 2) it.lid1 = kPut(kMk(KB.lid('#e63946'), S * 0.3, S * 0.3), kLidSpot(1));
  if (n >= 4) it.lid2 = kPut(kMk(KB.lid('#8e3fa8'), S * 0.3, S * 0.3), kLidSpot(2));
  if (n >= 1 && n < 9) {
    it.sL = kPut(kMk(KB.slice({ pb: n >= 3 }), S * 0.72, S * 0.72), kSlicePos(-1));
    it.sR = kPut(kMk(KB.slice({ jelly: n >= 5 }), S * 0.72, S * 0.72), kSlicePos(1));
  }
  if (n >= 6) kScrapPut('peel', KB.peel, S * 0.6, 4, 'peel');
  if (n === 6)
    it.ban = kPut(
      kMk(KB.peeled.replace(/<g fill="#ffd84d">.*?<\/g><g fill="#e9b92c">.*?<\/g>/s, ''), S * 0.6, S * 0.6),
      kBananaPos()
    );
  if (n === 7) it.ban = kPut(kMk(KB.coins, S * 0.6, S * 0.6), kBananaPos());
  if (n === 8)
    for (let k = 0; k < 5; k++) it['coin' + k] = kPut(kMk(KB.coin, S * 0.16, S * 0.16), kCoinPos(k));
  if (n === 9) it.sw = kPut(kMk(KB.sandwich, S * 0.76, S * 0.76), kSlicePos(-1));
  if (n >= 10) {
    it.h0 = kPut(kMk(KB.half(), H, H), kHalfPlate(0));
    it.h1 = kPut(kMk(KB.half(), H, H), kHalfPlate(1));
  }
}
// endings for the sandwich
async function pbBite(g) {
  const it = KT.it,
    h = it.h0,
    W = kW.offsetWidth,
    Hh = kW.offsetHeight;
  if (!h) return;
  await g(kWake(h));
  await g(
    kHop(h, { x: W * 0.5, y: Hh * 0.42, r: -20, s: (Math.min(W, Hh) * 0.42) / (KL.S * 0.5) }, 700, {
      lift: 1.1,
    })
  );
  for (const bites of [
    [
      [12, 12, 15],
      [26, 6, 11],
      [6, 26, 11],
    ],
    [
      [12, 12, 15],
      [26, 6, 11],
      [6, 26, 11],
      [30, 22, 13],
      [22, 32, 12],
      [40, 12, 10],
    ],
  ]) {
    await g(kWait(380));
    kSet(h, KB.half(bites));
    kCrunch();
    kpSpawn('bit', W * 0.56, Hh * 0.36, 10, {
      speed: 140,
      size: 5,
      colors: ['#c98a45', '#eccb94', '#8e3fa8'],
      life: 0.6,
    });
    kWobble(h.art);
  }
  await g(kWait(300));
  [1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.12, 0.25, 'sine', 0.07));
  kTwinkle(W * 0.5, Hh * 0.42, 10);
}
async function pbHearts(g) {
  const p = KL.plate;
  for (let k = 0; k < 16; k++) {
    kAt(k * 110, () => {
      kpSpawn('heart', p.cx + (Math.random() - 0.5) * p.w * 0.6, p.cy, 1, {
        speed: 20,
        vy: -90,
        size: 16,
        colors: ['#8e3fa8', '#c27ad8', '#ff8fb1'],
        life: 1.8,
      });
      tone(700 + k * 30, 0, 0.08, 'sine', 0.04);
    });
  }
  for (const n of [0, 1]) kBg(kWiggle(KT.it['h' + n], 10, 800));
  await g(kWait(1900));
  await pbBite(g);
}

// ---------- the scene after n steps (used after a reset, a channel switch or a resize) ----------
function kInitPrep() {
  if (KT.prepRec === KT.rec && $('#kPrep').children.length) return;
  KT.prepRec = KT.rec;
  kW.classList.toggle('pbj', kPBJ());
  $('#kPrep').innerHTML = (kPBJ() ? PREP_PBJ : PREP)
    .map(art => `<i>${kSvg(art ? `<g class="kDI">${art}</g>` : '')}</i>`)
    .join('');
}
function kClasses(n) {
  kInitPrep();
  for (let k = 1; k <= 10; k++) kW.classList.toggle('d' + k, k <= n);
  kW.classList.toggle('plateIn', kPBJ() && n >= 10);
  kW.classList.remove('frying');
  (kPBJ() ? PREP_PBJ_STEP : PREP_STEP).forEach((s, i) => {
    const d = kDishEl(i);
    d && d.classList.toggle('used', n >= s);
  });
  if (kPBJ()) {
    kDishEl(1).classList.toggle('open', n >= 2);
    kDishEl(2).classList.toggle('open', n >= 4);
  }
}
function kApply(n) {
  KT.tok++;
  KT.busy = 0;
  KT.timers.forEach(clearTimeout);
  KT.timers = [];
  kW.getAnimations({ subtree: true }).forEach(a => a.cancel());
  $$('#kitchenWorld .kMv').forEach(e => e.remove());
  KT.it = {};
  KT.done = n;
  kClasses(n);
  if (!kW.offsetWidth) return;
  kLayout();
  kTools();
  const { S } = KL,
    it = KT.it;
  if (kPBJ()) return kApplyPBJ(n);
  if (n === 1) {
    it.hA = kPut(kMk(KA.half(true), S, S), kHalfPos(-1));
    it.hB = kPut(kMk(KA.half(false), S, S), kHalfPos(1));
  }
  if (n >= 2) {
    kScrapPut('pit', KA.pit, S * 0.27, 0, 'pit');
    kScrapPut('skinA', KA.skin, S, 1, 'skin');
    kScrapPut('skinB', KA.skin, S, 2, 'skin');
  }
  if (n >= 3) {
    kScrapPut('limeA', KA.limeRind, S * 0.55, 3, 'lime');
    kScrapPut('limeB', KA.limeRind, S * 0.55, 4, 'lime');
  }
  if (n === 9)
    for (let k = 0; k < 8; k++) it['w' + k] = kPut(kMk(KA.wedge, kWB(), kWB()), kWedgePos(k, true));
  if (n >= 10) for (let k = 0; k < 8; k++) it['c' + k] = kPut(kMk(KA.chip, kWB(), kWB()), kBasketSlot(k));
}
function kRun(to) {
  KT.to = Math.max(KT.to, to);
  if (KT.busy || KT.ending || KT.done >= KT.to || !KL) return;
  KT.busy = 1;
  const tok = KT.tok,
    g = kGuard(tok);
  (async () => {
    try {
      while (KT.done < KT.to && !KT.ending) {
        await (kPBJ() ? KSTEPS_PBJ : KSTEPS)[KT.done](g);
        KT.done++;
        kClasses(KT.done);
        tone(784, 0, 0.12, 'sine', 0.06, 1047);
        await g(kWait(250));
      }
    } catch (e) {
      if (e !== 'kstop' && !(e && e.name === 'AbortError')) console.error(e);
    } finally {
      if (tok === KT.tok) KT.busy = 0;
    }
  })();
}
function kitchenReward(tile) {
  kPlayWatch();
  const to = kTarget();
  flyFood(
    tile,
    () => {
      if (to > KT.done) kRun(to);
      else {
        kSparkle(kBowl, 6);
        tone(988, 0, 0.12, 'sine', 0.07);
      }
    },
    {
      svg: `<g transform="translate(20 14) scale(.6)">${KA.chip}</g>`,
      target: () => kBoard.getBoundingClientRect(),
      noMouth: 1,
    }
  );
}

// ---------- music: cozy, slow, warm (soft keys, round bass, brushed beat, vinyl crackle) ----------
function playCozy() {
  const bus = musicBus(0.44);
  if (!bus) return () => {};
  const a = bus.a,
    out = bus.out,
    lp = a.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2400;
  lp.connect(out);
  const dl = a.createDelay(1),
    fb = a.createGain(),
    wet = a.createGain();
  dl.delayTime.value = 0.42;
  fb.gain.value = 0.32;
  wet.gain.value = 0.22;
  dl.connect(fb);
  fb.connect(dl);
  dl.connect(wet);
  wet.connect(lp);
  const nb = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate),
    nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const noise = (t, d, vol, hp) => {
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
    s.start(t, Math.random() * 0.3);
    s.stop(t + d + 0.02);
  };
  const key = (m, t, d, vol) => {
    const f = midi(m);
    [
      [1, 'sine', vol],
      [2, 'sine', vol * 0.18],
      [3, 'triangle', vol * 0.05],
    ].forEach(([h, ty, v]) => {
      const o = a.createOscillator(),
        g = a.createGain();
      o.type = ty;
      o.frequency.value = f * h;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.02);
      g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g);
      g.connect(lp);
      if (h === 1) g.connect(dl);
      o.start(t);
      o.stop(t + d + 0.05);
    });
  };
  const CH = [
    [53, 57, 60, 64],
    [52, 55, 59, 62],
    [50, 53, 57, 60],
    [48, 52, 55, 59],
  ]; // Fmaj7 Em7 Dm7 Cmaj7
  const MEL = [
    [76, 0],
    [74, 1.5],
    [72, 2.5],
    null,
    [71, 0],
    [72, 1],
    [74, 2.5],
    null,
    [72, 0],
    [69, 1.5],
    [67, 2.5],
    null,
    [64, 0.5],
    [67, 1.5],
    [69, 3],
    null,
  ];
  const beat = 60 / 72,
    bar = beat * 4;
  let t0 = a.currentTime + 0.25,
    n = 0,
    alive = true;
  const doBar = (i, t) => {
    const c = CH[i % 4];
    c.forEach((m, k) => key(m, t + k * 0.03, bar * 0.95, 0.045));
    key(c[0] - 12, t, bar * 0.6, 0.09);
    key(c[0] - 12, t + beat * 2.5, beat * 1.2, 0.06);
    [0, 2.5].forEach(b => {
      const o = a.createOscillator(),
        g = a.createGain(),
        tt = t + b * beat;
      o.frequency.setValueAtTime(110, tt);
      o.frequency.exponentialRampToValueAtTime(45, tt + 0.15);
      g.gain.setValueAtTime(0.12, tt);
      g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.25);
      o.connect(g);
      g.connect(lp);
      o.start(tt);
      o.stop(tt + 0.3);
    });
    [1, 3].forEach(b => noise(t + b * beat, 0.18, 0.035, 1800));
    [0.5, 1.5, 2.5, 3.5].forEach(b => noise(t + b * beat, 0.05, 0.012, 6000));
    const m = MEL[i % MEL.length];
    if (m && i >= 4) key(m[0], t + m[1] * beat, beat * 1.6, 0.05);
    for (let k = 0; k < 6; k++) noise(t + Math.random() * bar, 0.01, 0.02 + Math.random() * 0.02, 3000); // vinyl crackle
  };
  const iv = setInterval(() => {
    if (!alive) return;
    const now = a.currentTime;
    while (t0 + n * bar < now + 0.6) {
      doBar(n, t0 + n * bar);
      n++;
    }
  }, 90);
  return () => {
    alive = false;
    clearInterval(iv);
    bus.stop();
  };
}

// ---------- endings ----------
async function kDip(g) {
  const it = KT.it,
    c = it.c7,
    b = KL.bowl,
    W = kW.offsetWidth,
    H = kW.offsetHeight;
  if (!c) return;
  await g(kWake(c));
  await g(kHop(c, { x: b.cx, y: b.cy - b.w * 0.05, r: -10, s: (b.w * 0.55) / kWB() }, 600));
  await g(kWiggle(c, 10, 420));
  kSquish();
  kSet(c, KA.chipDip);
  kTwinkle(b.cx, b.cy, 6);
  await g(kHop(c, { x: W * 0.5, y: H * 0.42, r: 8, s: (Math.min(W, H) * 0.4) / kWB() }, 700, { lift: 1.1 }));
  await g(kWait(350));
  kCrunch();
  kpSpawn('bit', W * 0.5, H * 0.42, 18, {
    speed: 170,
    size: 7,
    colors: ['#f5b942', '#ffd877', '#9ccb48'],
    life: 0.7,
  });
  kTwinkle(W * 0.5, H * 0.42, 10);
  [1047, 1319, 1568].forEach((f, i) => tone(f, 0.15 + i * 0.12, 0.25, 'sine', 0.07));
  await g(c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished);
  c.remove();
  delete it.c7;
}
async function kHeart(g) {
  const b = KL.b,
    cx = b.cx,
    cy = b.y + b.h * 0.46,
    R = Math.min(b.w, b.h) * 0.026,
    bk = KL.basket,
    B = kWB();
  const hs = [];
  for (let k = 0; k < 22; k++) {
    const t = (k / 22) * 6.283,
      x = cx + 16 * Math.pow(Math.sin(t), 3) * R,
      y = cy - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * R;
    const m = kPut(kMk(KA.chip, B, B), { x: bk.cx, y: bk.cy, r: k * 47, s: (bk.w * 0.3) / B });
    hs.push(m);
    kBg(
      kWait(k * 90)
        .then(() => kHop(m, { x, y, r: k * 47 + 180, s: (R * 6) / B }, 560, { quiet: 1, trail: k % 3 === 0 }))
        .then(() => {
          noiseBurst(0.03, 0.05);
          tone(900 + k * 20, 0, 0.05, 'sine', 0.03);
        })
    );
  }
  await g(kWait(22 * 90 + 700));
  kTwinkle(cx, cy, 14);
  [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.1, 0.4, 'sine', 0.07));
  await g(kWait(500));
  await kDip(g);
}
// The last answer can leave recipe steps still cooking (with 5 trials each answer is two steps).
// Let them play out in full, then start the ending; the end screen waits for both.
function kitchenFinish(perfect, mode) {
  const to = Math.max(KT.to, kTarget());
  if (KT.done >= to && !KT.busy) return kEnding(perfect, mode);
  KT.final = true;
  const gen = KT.gen;
  return new Promise(res => {
    const tick = () => {
      if (gen !== KT.gen) return res(0); // a new game started meanwhile
      if (!KT.busy && KT.done < KT.to) kRun(KT.to);
      if (!KT.busy && KT.done >= KT.to) {
        KT.final = false;
        return res(kEnding(perfect, mode) + 300);
      }
      setTimeout(tick, 120);
    };
    kRun(to);
    setTimeout(tick, 120);
  });
}
function kEnding(perfect, mode) {
  KT.ending = true;
  kPlayStop();
  if (!perfect) {
    KT.timers.forEach(clearTimeout);
    const it = KT.it;
    [it.knife, it.spoon, it.masher, it.shaker, it.spreader].forEach(
      (m, i) => m && kAt(i * 120, () => kBg(kWiggle(m, 14, 600)))
    );
    [659, 784, 988].forEach((f, i) => tone(f, i * 0.12, 0.15, 'sine', 0.08));
    return 900;
  }
  app.classList.add('biting');
  kApply(10);
  const g = kGuard(KT.tok);
  kAt(200, () => {
    if (kPBJ()) kSparkle($('#kPlate'), 10);
    else {
      kSparkle(kBowl, 8);
      kSparkle(kBasket, 6);
    }
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.5, 'sine', 0.08));
  });
  kBg(
    kWait(800)
      .then(() =>
        kPBJ() ? (mode === 'heart' ? pbHearts(g) : pbBite(g)) : mode === 'heart' ? kHeart(g) : kDip(g)
      )
      .then(() => kParade(g))
      .then(() => {
        const it = KT.it;
        [it.knife, it.spoon, it.masher, it.shaker, it.spreader].forEach(
          (m, i) =>
            m &&
            kAt(i * 110, () => {
              kBg(kWiggle(m, 14, 600));
              kWakeS();
            })
        );
      })
  );
  return mode === 'heart' ? 9800 : 7600;
}
function kitchenReset() {
  kPlayStop();
  KT.rec = KT.rec === 'guac' ? 'pbj' : 'guac';
  KT.gen++;
  KT.final = false;
  KT.ending = false;
  KT.to = 0;
  kApply(0);
  requestAnimationFrame(() => {
    if (!KL || !KT.it.knife) kApply(0);
  });
}
function kitchenSync() {
  if (KT.ending || KT.final) return;
  const n = kTarget();
  kApply(n);
  KT.to = n;
  requestAnimationFrame(() => {
    if (!KT.it.knife) kApply(n);
  });
}

// ================= play time in the kitchen =================
// Between trials he can draw on the counter with squeeze bottles of sauce (a new colour for every stroke,
// and a sponge to wipe it clean), flip a pancake, and set the food and tools off. The knife only wiggles:
// it is not a toy. The next trial starts with a clean counter.
const KPT = { on: false, watch: 0, pid: null, col: 0, last: null, dist: 0, note: 0, flips: 0, busy: 0 };
const kLive = () => theme === 'kitchen' && GAME.playTime() && !KT.ending;
const kSauceC = $('#kSauce'),
  kSponge = $('#kSponge'),
  kBottle = $('#kBottle');
const KSAUCE = [
  ['#e2372b', '#ff8a7d'],
  ['#f6bd1c', '#ffe58a'],
  ['#6b3d1e', '#a8714a'],
  ['#7a45c9', '#b795ee'],
  ['#4fa83d', '#9bdc82'],
  ['#ff7aa8', '#ffc3d8'],
];
const KSCALE = [392, 440, 523, 587, 659, 784, 880, 1047];
// called with every correct answer: opens with play time, clears up when the next trial starts
function kPlayWatch() {
  const t0 = performance.now();
  clearInterval(KPT.watch);
  KPT.watch = setInterval(() => {
    if (kLive()) {
      if (!KPT.on) kPlayStart();
    } else if (KPT.on) kPlayStop();
    else if (performance.now() - t0 > 20000) clearInterval(KPT.watch);
  }, 80);
}
function kPlayStart() {
  KPT.on = true;
  KPT.flips = 0;
  const d = Math.min(2, window.devicePixelRatio || 1);
  kSauceC.width = kW.offsetWidth * d;
  kSauceC.height = kW.offsetHeight * d;
  KPT.x = kSauceC.getContext('2d');
  KPT.x.setTransform(d, 0, 0, d, 0, 0);
  KPT.x.lineCap = KPT.x.lineJoin = 'round';
  kW.classList.add('playing');
}
function kPlayStop() {
  clearInterval(KPT.watch);
  if (!KPT.on) return;
  KPT.on = false;
  KPT.pid = null;
  kW.classList.remove('playing');
  kBottle.classList.remove('on');
  kSponge.getAnimations().forEach(a => a.cancel());
  $$('#kitchenWorld .kToy').forEach(e => e.remove());
  setTimeout(() => {
    if (!KPT.on) kSauceC.width = 1;
  }, 300);
}
// ---------- drawing with sauce ----------
const kAtFinger = e => {
  const r = kW.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};
const kSauceW = () => Math.max(13, Math.min(26, kW.offsetWidth * 0.019));
function kLine(a, b, w, c, off) {
  const x = KPT.x;
  x.strokeStyle = c;
  x.lineWidth = w;
  x.beginPath();
  x.moveTo(a.x - off, a.y - off);
  x.lineTo(b.x - off, b.y - off);
  x.stroke();
}
function kSquirt(p, first) {
  const [c, hi] = KSAUCE[KPT.col],
    w = kSauceW();
  if (first) {
    KPT.last = KPT.prev = p;
    KPT.dist = 0;
  }
  const a = KPT.last;
  kLine(a, p, w, c, 0);
  // the shine follows one step behind, so the next bit of sauce doesn't cover it
  kLine(KPT.prev, a, w * 0.24, hi, w * 0.2);
  KPT.prev = a;
  KPT.last = p;
  KPT.dist += Math.hypot(p.x - a.x, p.y - a.y);
  if (first || KPT.dist > 46) {
    KPT.dist = 0;
    const k = Math.max(0, Math.min(7, Math.floor((1 - p.y / kW.offsetHeight) * 8)));
    tone(KSCALE[k], 0, 0.16, 'sine', 0.1);
    noiseBurst(0.05, 0.025);
  }
  kBottle.style.transform = `translate(${p.x}px,${p.y}px)`;
}
kW.addEventListener('pointerdown', e => {
  if (!kLive() || !KPT.on || KPT.pid !== null) return;
  if (e.target.closest('.kObj,.kPrep i,.kMv,#kSponge')) return;
  ac();
  KPT.pid = e.pointerId;
  try {
    kW.setPointerCapture(e.pointerId);
  } catch (_) {}
  KPT.col = (KPT.col + 1) % KSAUCE.length;
  kBottle.style.setProperty('--sc', KSAUCE[KPT.col][0]);
  kBottle.classList.add('on');
  const p = kAtFinger(e);
  kSquirt(p, true);
  kSquirt({ x: p.x + 0.1, y: p.y }, false);
  logTap('sauce drawing');
});
kW.addEventListener('pointermove', e => {
  if (!KPT.on || e.pointerId !== KPT.pid) return;
  const p = kAtFinger(e);
  if (Math.hypot(p.x - KPT.last.x, p.y - KPT.last.y) > 5) kSquirt(p, false);
});
['pointerup', 'pointercancel'].forEach(t =>
  kW.addEventListener(t, e => {
    if (e.pointerId !== KPT.pid) return;
    KPT.pid = null;
    kBottle.classList.remove('on');
  })
);
// the sponge sweeps across the counter and wipes as it goes
kSponge.addEventListener('pointerdown', () => {
  if (!kLive() || !KPT.on || performance.now() < KPT.busy) return;
  ac();
  KPT.busy = performance.now() + 1500;
  logTap('sponge');
  const r = kRect(kSponge),
    W = kW.offsetWidth,
    H = kW.offsetHeight,
    pts = [
      [W * 0.9, H * 0.2],
      [W * 0.06, H * 0.26],
      [W * 0.92, H * 0.52],
      [W * 0.06, H * 0.74],
      [W * 0.9, H * 0.94],
    ];
  kSponge.animate(
    [
      { transform: 'none' },
      ...pts.map(([x, y], i) => ({ transform: `translate(${x - r.cx}px,${y - r.cy}px) scale(1.5) rotate(${i % 2 ? -14 : 14}deg)` })),
      { transform: 'none' },
    ],
    { duration: 1350, easing: 'linear' }
  );
  [0, 1, 2, 3, 4].forEach(i => sweep(i % 2 ? 900 : 600, i % 2 ? 600 : 900, 0.16, 'sine', 0.07, i * 0.23));
  const t0 = performance.now(),
    band = H * 0.42,
    wipe = now => {
      if (!KPT.on) return;
      const k = Math.max(0, Math.min(1, (now - t0) / 1300)), // a frame can be stamped just before t0
        s = k * 6,
        i = Math.min(5, Math.floor(s)),
        a = i ? pts[i - 1] : [r.cx, r.cy],
        b = pts[i] || [r.cx, r.cy],
        x = a[0] + (b[0] - a[0]) * (s - i),
        y = a[1] + (b[1] - a[1]) * (s - i);
      KPT.x.clearRect(x - W * 0.1, y - band / 2, W * 0.2, band);
      if (Math.random() < 0.5)
        kpSpawn('ring', x, y, 2, { speed: 30, spread: 60, size: 13, color: 'rgba(255,255,255,.95)', life: 0.7 });
      if (k < 1) requestAnimationFrame(wipe);
      else KPT.x.clearRect(0, 0, W, H);
    };
  requestAnimationFrame(wipe);
});

// ---------- the pancake: every flip goes higher, and the fourth lands on the camera ----------
const KPANCAKE = `<circle cx="51" cy="53" r="45" fill="#b9722f"/><circle cx="50" cy="50" r="45" fill="#e3a052"/><circle cx="50" cy="50" r="37" fill="#f3c27a"/><g fill="#d99548"><circle cx="34" cy="38" r="5"/><circle cx="66" cy="34" r="4"/><circle cx="70" cy="62" r="5"/><circle cx="38" cy="68" r="4"/><circle cx="54" cy="74" r="3"/></g><rect x="38" y="40" width="24" height="20" rx="4" fill="#ffe680" transform="rotate(12 50 50)"/><path d="M40 43h20" stroke="#fff8d0" stroke-width="4" stroke-linecap="round" transform="rotate(12 50 50)"/>`;
function kFlip() {
  if (KT.busy || performance.now() < KPT.busy) return;
  const P = KL.pan,
    s = P.r * 1.7,
    first = !KPT.cake || !KPT.cake.isConnected;
  if (first) {
    KPT.cake = kPut(kMk(KPANCAKE, s, s, '', 'kToy'), { x: P.cx, y: P.cy, r: 0, s: 1 });
    KPT.flips = 0;
    KPT.cake.art.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], 300);
    kSizzle(0.9);
    KPT.busy = performance.now() + 300;
    return;
  }
  const n = ++KPT.flips,
    W = kW.offsetWidth,
    H = kW.offsetHeight,
    base = `translate(${P.cx}px,${P.cy}px) translate(-50%,-50%)`;
  kPan.animate([{ transform: 'none' }, { transform: 'translateY(7%) scale(.96)' }, { transform: 'none' }], 260);
  kWhoosh();
  sweep(300, 700 + n * 200, 0.4, 'sine', 0.12);
  KPT.cake.classList.add('fly');
  if (n % 4) {
    const up = 1.7 + (n % 4) * 0.9,
      ms = 620 + (n % 4) * 170;
    KPT.busy = performance.now() + ms;
    KPT.cake.animate(
      [
        { transform: `${base} scale(1) rotateX(0deg)`, easing: 'ease-out' },
        { transform: `${base} scale(${up}) rotateX(${180 * (n % 4) + 90}deg) rotate(80deg)`, offset: 0.5, easing: 'ease-in' },
        { transform: `${base} scale(1) rotateX(${360 * (n % 4)}deg) rotate(0deg)` },
      ],
      { duration: ms }
    ).onfinish = () => {
      if (!KPT.on) return;
      KPT.cake.classList.remove('fly');
      kThud();
      kSizzle(0.5);
      kpSpawn('steam', P.cx, P.cy, 4, { speed: 10, size: 10, color: '#fff', life: 1.1 });
      [523, 659, 784].slice(0, n % 4).forEach((f, i) => tone(f, i * 0.07, 0.15, 'triangle', 0.1));
    };
    return;
  }
  // splat!
  KPT.busy = performance.now() + 2100;
  const big = (Math.min(W, H) * 0.62) / s,
    mid = `translate(${W * 0.5}px,${H * 0.42}px) translate(-50%,-50%)`;
  KPT.cake.animate(
    [
      { transform: `${base} scale(1)`, easing: 'ease-in' },
      { transform: `${mid} scale(${big}) rotate(300deg)`, offset: 0.22 },
      { transform: `${mid} scale(${big * 1.12},${big * 0.92}) rotate(300deg)`, offset: 0.27 },
      { transform: `${mid} scale(${big}) rotate(300deg)`, offset: 0.55, easing: 'ease-in' },
      { transform: `translate(${W * 0.5}px,${H * 1.5}px) translate(-50%,-50%) scale(${big * 0.95},${big * 1.1}) rotate(310deg)` },
    ],
    { duration: 2050 }
  ).onfinish = () => KPT.cake.remove();
  kAt(450, () => {
    if (!KPT.on) return;
    kSquish();
    tone(120, 0, 0.25, 'sine', 0.3, 60);
    kBurst(W * 0.5, H * 0.42, ['#e3a052', '#f3c27a', '#ffe680'], 26, 11);
  });
  kAt(1300, () => KPT.on && sweep(700, 180, 0.6, 'sine', 0.1));
}
// ---------- food and tools ----------
// an ingredient leaps up at the camera and drops back in its place
function kLeap(d) {
  const i = [...d.parentNode.children].indexOf(d),
    f = [523, 587, 659, 698, 784, 880, 988][i % 7];
  d.style.zIndex = 8;
  d.animate(
    [
      { transform: 'none', easing: 'ease-out' },
      { transform: 'scale(1.15,.8)', offset: 0.12, easing: 'cubic-bezier(.2,.7,.4,1)' },
      { transform: `translateY(${i % 2 ? 40 : 60}%) scale(2.3) rotate(${i % 2 ? 200 : -200}deg)`, offset: 0.5, easing: 'ease-in' },
      { transform: `scale(1.2,.8) rotate(${i % 2 ? 360 : -360}deg)`, offset: 0.88 },
      { transform: `rotate(${i % 2 ? 360 : -360}deg)` },
    ],
    { duration: 850 }
  ).onfinish = () => (d.style.zIndex = '');
  sweep(f, f * 2, 0.3, 'sine', 0.12);
  setTimeout(() => {
    if (!KPT.on) return;
    tone(f, 0, 0.2, 'triangle', 0.14);
    kThud();
    const [x, y] = kPt(d, 0.5, 0.7);
    kTwinkle(x, y, 7);
  }, 740);
}
// true if a tap on a tool was used for a trick
function kToolTrick(m) {
  const it = KT.it;
  if (!kLive() || KT.busy || m === it.knife || m._busy) return false;
  m._busy = true;
  setTimeout(() => (m._busy = false), 1000);
  const [x, y] = kPt(m, 0.5, 0.5),
    W = kW.offsetWidth,
    H = kW.offsetHeight;
  if (m === it.shaker) {
    // a snowstorm of salt
    kBg(kWiggle(m, 26, 700));
    for (let i = 0; i < 7; i++)
      kAt(i * 90, () => {
        noiseBurst(0.05, 0.1);
        kpSpawn('bit', W * Math.random(), H * 0.1 + Math.random() * H * 0.6, 14, {
          spread: W * 0.5,
          speed: 50,
          vy: 160,
          size: 7,
          colors: ['#fff', '#f4fbff'],
          life: 1.1,
        });
      });
    return true;
  }
  if (m === it.masher) {
    // stomp: everything on the counter jumps
    m.art.animate(
      [{ transform: 'none' }, { transform: 'translateX(-14%) scale(1.45)', offset: 0.45, easing: 'ease-in' }, { transform: 'scale(1)' }],
      { duration: 520, easing: 'ease-out' }
    );
    kAt(500, () => {
      if (!KPT.on) return;
      tone(75, 0, 0.35, 'sine', 0.4, 40);
      kThud();
      [kPan, kBowl, kBasket, kScrap, ...$('#kPrep').children].forEach((d, i) =>
        d.animate([{ transform: 'none' }, { transform: `scale(1.16) rotate(${i % 2 ? 8 : -8}deg)` }, { transform: 'none' }], {
          duration: 360,
          delay: i * 22,
          easing: 'ease-out',
        })
      );
      kBurst(x, y, ['#fff', '#f2c48d', '#ffd23f'], 16, 8);
    });
    return true;
  }
  // the spoon and the spreader twirl like batons
  m.art.animate(
    [{ transform: 'none' }, { transform: 'scale(1.7) rotate(540deg)', offset: 0.5 }, { transform: 'scale(1) rotate(1080deg)' }],
    { duration: 950, easing: 'ease-in-out' }
  );
  [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) => tone(f, i * 0.12, 0.18, 'triangle', 0.09));
  kTwinkle(x, y, 10);
  return true;
}

// ---------- the food parade that closes a perfect game ----------
async function kParade(g) {
  const b = KL.b,
    S = KL.S,
    arts = (kPBJ() ? PREP_PBJ : PREP).filter(Boolean),
    n = arts.length * 2,
    rx = b.w * 0.5,
    ry = b.h * 0.5,
    w = Math.min(S * 0.5, kW.offsetHeight * 0.17),
    ms = 3000,
    ring = [];
  for (let k = 0; k < n; k++) {
    const m = kPut(kMk(arts[k % arts.length], w, w, '', 'kToy'), { x: b.cx, y: b.cy });
    m.classList.add('fly');
    const keys = [];
    for (let j = 0; j <= 30; j++) {
      const t = j / 30,
        a = (k / n) * 6.283 + t * 6.283,
        out = Math.min(1, t * 5) * Math.min(1, (1 - t) * 6 + 0.0001),
        hop = Math.abs(Math.sin(t * Math.PI * 9 + k * 1.6));
      keys.push({
        transform: `translate(${b.cx + Math.cos(a) * rx * out}px,${b.cy + Math.sin(a) * ry * out - hop * w * 0.28}px) translate(-50%,-50%) rotate(${Math.sin(t * 28 + k) * 13}deg) scale(${0.2 + 0.8 * out})`,
        opacity: t === 1 ? 0 : 1,
      });
    }
    ring.push(m.animate(keys, { duration: ms, fill: 'both' }).finished.then(() => m.remove()));
  }
  // a little marching tune
  [523, 523, 659, 784, 784, 659, 784, 1047, 880, 784, 659, 784, 1047, 1047].forEach((f, i) =>
    tone(f, i * 0.2, 0.19, 'triangle', 0.11)
  );
  for (let i = 0; i < 14; i++) i % 2 ? noiseBurst(0.04, 0.05, i * 0.2) : tone(98, i * 0.2, 0.12, 'sine', 0.22, 60);
  for (let i = 0; i < 5; i++)
    kAt(300 + i * 520, () =>
      kBurst(b.x + b.w * (0.1 + 0.2 * i), b.y + b.h * (i % 2 ? 0.2 : 0.7), ['#ff6b8b', '#ffd23f', '#43c96a', '#4cc9f0', '#b17cf0'], 22, 10)
    );
  await g(Promise.all(ring));
}

// ---------- taps in play time ----------
$('#kPrep').addEventListener('pointerdown', e => {
  const d = e.target.closest('#kPrep>i');
  if (!d) return;
  ac();
  logTap('ingredient');
  if (kLive() && !d.classList.contains('used')) return kLeap(d);
  retrigger(d, 'jig', 500);
  tone(660 + Math.random() * 300, 0, 0.08, 'sine', 0.06);
  noiseBurst(0.03, 0.05);
});
kPan.addEventListener('pointerdown', () => {
  ac();
  const P = KL ? KL.pan : { cx: 0, cy: 0, r: 20 };
  kSizzle(0.8);
  for (let k = 0; k < 6; k++)
    kpSpawn('ring', P.cx + (Math.random() - 0.5) * P.r, P.cy + (Math.random() - 0.5) * P.r, 1, {
      speed: 3,
      size: 7,
      color: 'rgba(255,250,220,.9)',
      life: 0.7,
    });
  kpSpawn('steam', P.cx, P.cy, 3, { speed: 8, size: 9, color: '#fff', life: 1.2 });
  logTap('pan');
  if (kLive() && KPT.on) kFlip();
});
kBowl.addEventListener('pointerdown', () => {
  ac();
  retrigger(kBowl, 'stir', 600);
  kSquish();
  kSparkle(kBowl, 4);
  logTap('bowl');
  if (kLive()) {
    tone(150, 0, 0.25, 'sine', 0.35, 80);
    const [x, y] = kPt(kBowl, 0.5, 0.5);
    kBurst(x, y, KT.done > 1 ? ['#9ccb48', '#c9e77a', '#ef4b3f'] : ['#ffd23f', '#fff', '#f4a261'], 18, 11);
  }
});
kBasket.addEventListener('pointerdown', () => {
  ac();
  kWobble(kBasket);
  kCrunch();
  logTap('basket');
  if (kLive()) {
    // a spinning plate
    kBasket.animate([{ transform: 'none' }, { transform: 'scale(1.3) rotate(540deg)', offset: 0.5 }, { transform: 'rotate(1080deg)' }], {
      duration: 1000,
      easing: 'ease-in-out',
    });
    [0, 0.12, 0.24, 0.36, 0.48].forEach((t, i) => tone(660 + i * 110, t, 0.12, 'triangle', 0.08));
  }
});
let kRz = 0;
addEventListener('resize', () => {
  clearTimeout(kRz);
  kRz = setTimeout(() => {
    if (theme !== 'kitchen' || KT.ending) return;
    const to = KT.to;
    kApply(KT.done);
    KT.to = to;
    kRun(to);
    if (kpRaf) kpSize();
  }, 150);
});

registerChannel('kitchen', {
  name: 'Kitchen',
  thumb: `<rect width="160" height="100" fill="#bfe3d0"/><circle cx="12" cy="12" r="3" fill="#fff" opacity=".4"/><circle cx="150" cy="90" r="3" fill="#fff" opacity=".4"/><rect x="34" y="26" width="84" height="64" rx="10" fill="#d99a5b"/><rect x="34" y="22" width="84" height="64" rx="10" fill="#f2c48d"/><circle cx="141" cy="22" r="16" fill="#f4a261"/><circle cx="141" cy="22" r="12" fill="#9ccb48"/><circle cx="137" cy="19" r="3" fill="#c9e77a"/><g transform="translate(50 30) scale(.42)">${KA.half(true)}</g><g transform="translate(78 32) scale(.42) rotate(12 50 50)">${KA.half(false)}</g><rect x="74" y="20" width="4" height="40" rx="2" fill="#e9eef5"/><rect x="73.5" y="58" width="5" height="18" rx="2.5" fill="#2a9d8f"/><g transform="translate(8 60) scale(.24)">${KA.lime}</g><g transform="translate(6 30) scale(.26)">${KA.tom}</g>`,
  label: 'Kitchen cam 8',
  lead: 'Listen carefully and help cook!',
  get win() {
    return kPBJ() ? 'Sandwich time! PB, jelly and banana!' : 'Chips and guac are ready!';
  },
  soso: 'Yummy work!',
  again: 'Cook again',
  endings: [
    ['plain', 'The big dip / big bite'],
    ['heart', 'Chip heart / jelly hearts'],
  ],
  init() {
    kInitPrep();
    kClasses(0);
  },
  reset() {
    kitchenReset();
  },
  sync() {
    kitchenSync();
  },
  idle() {
    kitchenSync();
  },
  reward(tile) {
    kitchenReward(tile);
  },
  music() {
    return playCozy();
  },
  pickEnding(perfect) {
    if (!perfect) return '';
    return Math.random() < 0.15 ? 'heart' : 'plain';
  },
  finish(perfect, mode) {
    return kitchenFinish(perfect, mode);
  },
});
window.__kitchen = {
  rec: r => {
    KT.rec = r;
    kApply(KT.done);
  },
  KT,
  run: kRun,
  apply: kApply,
  finish: kitchenFinish,
  target: () => kTarget(),
}; // for tests
