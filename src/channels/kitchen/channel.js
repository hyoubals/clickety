// ================= kitchen channel: the magic kitchen =================
// Overhead view of a cutting board. Nobody is cooking: the tools come alive and do it
// themselves (the knife chops, the spoon scoops, the masher mashes, the shaker shakes).
// Ten steps make chips and guacamole; each first-try correct answer does round(10*good/n) of them,
// so a perfect game always finishes. Everything is drawn to one scale (see KPLACE), light from the upper left.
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
// Food and tools, all in a 100-wide box unless noted. The colours come from the gradients in scene.html (kg...).
const kSpec = (x, y, rx, ry, a) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".6" transform="rotate(${a} ${x} ${y})"/>`;
const kPear = 'M50 6C66 6 72 26 79 46C90 76 74 95 50 95S10 76 21 46C28 26 34 6 50 6Z';
const kPearIn = 'M50 14C62 14 67 31 73 49C82 73 69 88 50 88S18 73 27 49C33 31 38 14 50 14Z';
const kShell = `<path d="${kPear}" fill="url(#kgAvo)"/>`;
const kWedgeP = 'M50 92L19.4 18.1A80 80 0 0 1 80.6 18.1Z';
const kTomFace = cx =>
  `<circle cx="${cx}" cy="51" r="24.5" fill="#a5201a"/><circle cx="${cx}" cy="50" r="24" fill="#ee4236"/><circle cx="${cx}" cy="50" r="19.5" fill="#ff8171"/>${[0, 72, 144, 216, 288].map(a => `<g transform="rotate(${a} ${cx} 50)"><path d="M${cx - 6} 42Q${cx - 7} 33 ${cx} 32.500Q${cx + 7} 33 ${cx + 6} 42Q${cx} 46 ${cx - 6} 42Z" fill="#e2352b"/><g fill="#ffdc8a"><ellipse cx="${cx - 2.4}" cy="37" rx="1.1" ry="1.9"/><ellipse cx="${cx + 2.4}" cy="39.5" rx="1.1" ry="1.9"/></g></g>`).join('')}<circle cx="${cx}" cy="50" r="4" fill="#ffc2b5"/>`;
const kOniFace = cx =>
  `<circle cx="${cx}" cy="51" r="24.5" fill="#5b2458"/><circle cx="${cx}" cy="50" r="24" fill="#a5509b"/>` +
  [21.5, 17, 12.5, 8, 4]
    .map(
      (r, i) =>
        `<circle cx="${cx}" cy="50" r="${r}" fill="${i % 2 ? '#f1d9ee' : '#fdf6fc'}" stroke="#c07ab8" stroke-width="1.2"/>`
    )
    .join('');
const kPile = (n, fn) =>
  Array.from({ length: n }, (_, i) => {
    const a = i * 2.4,
      r = 6 + Math.sqrt(i) * 7.5;
    return fn(50 + Math.cos(a) * r, 50 + Math.sin(a) * r * 0.85, i);
  }).join('');
// a cilantro leaf, about 20 across
const kLeafP = 'M0 11Q-3 7-9 8Q-13 4-9 0Q-12-6-6-7Q-4-13 0-10Q4-13 6-7Q12-6 9 0Q13 4 9 8Q3 7 0 11Z';
const kHandle = (x, y, w, h, g) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="url(#${g})"/><rect x="${x + w * 0.2}" y="${y + w * 0.35}" width="${w * 0.16}" height="${h - w}" rx="${w * 0.08}" fill="#fff" opacity=".45"/><circle cx="${x + w / 2}" cy="${y + h - w * 0.65}" r="${w * 0.17}" fill="#fff" opacity=".75"/>`;
const KA = {
  avo: `${kShell}<g fill="#8fbf5c" opacity=".55"><circle cx="38" cy="30" r="1.6"/><circle cx="48" cy="22" r="1.4"/><circle cx="33" cy="46" r="1.7"/><circle cx="45" cy="40" r="1.5"/><circle cx="58" cy="34" r="1.5"/><circle cx="30" cy="62" r="1.7"/><circle cx="44" cy="58" r="1.6"/><circle cx="60" cy="52" r="1.6"/><circle cx="38" cy="76" r="1.6"/><circle cx="55" cy="72" r="1.6"/><circle cx="68" cy="66" r="1.5"/><circle cx="50" cy="86" r="1.5"/></g><path d="M46 8Q44-1 49-3L54-2Q51 3 54 8Z" fill="#7d5a34"/>${kSpec(37, 34, 5, 13, 16)}`,
  half: pit =>
    `${kShell}<path d="${kPearIn}" fill="url(#kgFlesh)"/>` +
    (pit
      ? '<ellipse cx="51" cy="63" rx="17.5" ry="18" fill="#a9b757" opacity=".7"/><circle cx="50" cy="61" r="16" fill="url(#kgPit)"/><ellipse cx="44" cy="54" rx="5" ry="3.5" fill="#fff" opacity=".55" transform="rotate(-35 44 54)"/>'
      : '<circle cx="50" cy="61" r="16" fill="#c9cf72"/><path d="M34 61a16 16 0 0 1 32 0a16.5 14 0 0 0-32 0z" fill="#a3ad4f"/><ellipse cx="53" cy="70" rx="7" ry="3" fill="#f3f3b4" opacity=".8"/>') +
    kSpec(38, 34, 3, 9, 16),
  skin: `${kShell}<path d="${kPearIn}" fill="#8aa945"/><path d="M50 18C60 18 65 33 70 50C78 71 66 84 50 84S22 71 30 50C35 33 40 18 50 18Z" fill="#5f8433"/><path d="M34 50C37 36 41 24 47 21C42 31 39 42 37 56Z" fill="#46682a"/>`,
  pit: '<circle cx="50" cy="50" r="44" fill="url(#kgPit)"/>' + kSpec(35, 32, 11, 7, -35),
  lime:
    '<path d="M8 50Q10 43 16 41Q24 15 50 14Q78 15 85 41Q94 45 94 50Q94 55 85 59Q78 86 50 87Q24 86 16 59Q10 57 8 50Z" fill="url(#kgLime)"/><g fill="#4a922a" opacity=".45"><circle cx="40" cy="52" r="1.5"/><circle cx="54" cy="42" r="1.5"/><circle cx="62" cy="58" r="1.5"/><circle cx="48" cy="68" r="1.5"/><circle cx="70" cy="44" r="1.5"/><circle cx="33" cy="64" r="1.5"/></g>' +
    kSpec(36, 34, 11, 6, -35),
  limeHalf:
    '<circle cx="50" cy="51" r="35" fill="#3f7f22"/><circle cx="50" cy="50" r="34.5" fill="#6db53a"/><circle cx="50" cy="50" r="31" fill="#f6fbd8"/>' +
    [0, 45, 90, 135, 180, 225, 270, 315]
      .map(
        a =>
          `<path d="M50 46Q40 34 41 25Q50 19 59 25Q60 34 50 46Z" fill="${a % 90 ? '#b7dc55' : '#c8e76e'}" transform="rotate(${a} 50 50)"/>`
      )
      .join('') +
    kSpec(37, 35, 7, 3.5, -35),
  limeRind:
    '<circle cx="50" cy="51" r="35" fill="#3f7f22"/><circle cx="50" cy="50" r="34.5" fill="#6db53a"/><circle cx="50" cy="50" r="30" fill="#e6f1ba"/><path d="M20 50a30 30 0 0 1 60 0a31 26 0 0 0-60 0z" fill="#b3c97c"/><path d="M50 30V72M30 50H70M36 36L64 64M64 36L36 64" stroke="#f8fce0" stroke-width="2.5" stroke-linecap="round"/>',
  tom:
    '<path d="M50 15Q66 9 78 22Q91 34 87 54Q84 82 60 87Q50 90 40 87Q16 82 13 54Q9 34 22 22Q34 9 50 15Z" fill="url(#kgTom)"/><g fill="#8f1d18" opacity=".22"><path d="M50 26Q74 30 80 60Q68 36 50 30Q32 36 20 60Q26 30 50 26Z"/></g>' +
    '<g transform="translate(50 34)">' +
    [8, 80, 152, 224, 296].map(a => `<path d="M0 0Q-7-10-2-24Q8-13 5-2Z" fill="#3f8f35" transform="rotate(${a})"/>`).join('') +
    [20, 92, 164, 236, 308].map(a => `<path d="M0 0Q-3-8 0-17Q5-9 3-2Z" fill="#6bbd4d" transform="rotate(${a})"/>`).join('') +
    '<circle r="4.5" fill="#2f6f28"/><circle cx="-1" cy="-1" r="2.5" fill="#9ad06d"/></g>' +
    kSpec(28, 46, 6, 11, 28),
  tomHalves: kTomFace(25) + kTomFace(75),
  tomDice: kPile(
    12,
    (x, y, i) =>
      `<g transform="translate(${x} ${y}) rotate(${i * 23})"><rect x="-7.5" y="-6.5" width="15" height="15" rx="3.5" fill="#a5201a"/><rect x="-7.5" y="-7.5" width="15" height="14" rx="3.5" fill="${i % 3 ? '#f0493c' : '#dd372c'}"/><rect x="-5" y="-5.5" width="8" height="5" rx="2.2" fill="#ff9c8b"/><ellipse cx="2.5" cy="3" rx="1.3" ry="2" fill="#ffdc8a"/></g>`
  ),
  onion:
    '<path d="M50 88Q14 86 13 54Q14 24 44 18L50 6L56 18Q86 24 87 54Q86 86 50 88Z" fill="url(#kgOni)"/><g stroke="#e6b3df" stroke-width="1.8" fill="none" opacity=".6" stroke-linecap="round"><path d="M47 20Q22 40 32 80M50 18Q44 50 48 87M53 20Q80 42 68 80"/></g><path d="M44 19Q46 8 42 1M50 17V-1M56 19Q54 8 59 2" stroke="#d9b98a" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M42 21Q50 14 58 21Q50 26 42 21Z" fill="#c99b67"/>' +
    kSpec(28, 46, 5, 11, 26),
  onionHalves: kOniFace(25) + kOniFace(75),
  onionDice: kPile(
    14,
    (x, y, i) =>
      `<g transform="translate(${x} ${y}) rotate(${i * 37})"><path d="M-7 5Q-7-7 6-7V0Q0 0 0 5Z" fill="${i % 3 ? '#fdf6fc' : '#f1d9ee'}" stroke="#a5509b" stroke-width="1.7" stroke-linejoin="round"/></g>`
  ),
  cil:
    '<g stroke-width="3" stroke-linecap="round" fill="none"><path d="M46 98Q48 70 40 44M52 99Q50 70 52 36M57 98Q54 72 66 46M50 98Q46 74 26 52M54 98Q58 76 78 56" stroke="#5f9f3c"/><path d="M49 98Q49 70 46 40M55 98Q54 74 60 42" stroke="#8cc95a"/></g>' +
    [
      [22, 52, -50, 0],
      [80, 54, 48, 0],
      [30, 34, -30, 0],
      [70, 32, 26, 0],
      [50, 20, 0, 0],
      [36, 48, -18, 1],
      [65, 48, 20, 1],
      [40, 26, -14, 1],
      [60, 24, 14, 1],
      [50, 40, 4, 1],
      [18, 36, -60, 1],
      [82, 38, 58, 1],
      [50, 10, 4, 1],
    ]
      .map(
        ([x, y, a, up]) =>
          `<g transform="translate(${x} ${y}) rotate(${a}) scale(${up ? 1.05 : 1.2})"><path d="${kLeafP}" fill="${up ? '#4fae4c' : '#2f8a3c'}"/><path d="M0 9V-6M0 3L-5 0M0 3L5 0" stroke="${up ? '#9bdc80' : '#5fb45a'}" stroke-width="1.3" fill="none" stroke-linecap="round"/></g>`
      )
      .join('') +
    '<path d="M41 76Q52 82 62 75L61 82Q52 88 42 83Z" fill="#f0695a"/><path d="M41 76Q52 82 62 75L62 78Q52 84 41 79Z" fill="#ff9486"/>',
  cilChop: kPile(
    22,
    (x, y, i) =>
      `<path d="${kLeafP}" fill="${['#4fae4c', '#2f8a3c', '#6cc25e'][i % 3]}" transform="translate(${x} ${y}) rotate(${i * 67}) scale(${0.42 + (i % 3) * 0.1})"/>`
  ),
  tort: '<circle cx="50" cy="50" r="40" fill="#d9a552"/><circle cx="49.5" cy="49" r="39.5" fill="url(#kgTort)"/><g fill="#c98a3c" opacity=".5"><path d="M34 40q7-5 11 2q-5 7-11-2ZM60 30q8-1 8 6q-8 2-8-6ZM56 62q8-6 13 2q-7 7-13-2ZM30 62q6-4 9 2q-5 5-9-2ZM48 24q5-3 7 1q-4 4-7-1ZM70 52q5-2 6 3q-5 2-6-3Z"/></g><g fill="#fffbe6" opacity=".6"><ellipse cx="42" cy="54" rx="4" ry="2.5"/><ellipse cx="64" cy="46" rx="3.5" ry="2.2"/><ellipse cx="46" cy="72" rx="4" ry="2.2"/></g>',
  wedge: `<path d="${kWedgeP}" fill="#d9a552" transform="translate(1 2)"/><path d="${kWedgeP}" fill="url(#kgTort)" stroke="#edc67f" stroke-width="2" stroke-linejoin="round"/><g fill="#c98a3c" opacity=".5"><path d="M40 40q7-5 11 2q-5 7-11-2ZM54 26q7-2 9 4q-7 3-9-4ZM46 64q5-4 8 1q-4 5-8-1Z"/></g>`,
  chip: `<path d="${kWedgeP}" fill="#b8701a" transform="translate(1.5 3)" stroke="#b8701a" stroke-width="3" stroke-linejoin="round"/><path d="${kWedgeP}" fill="url(#kgChip)" stroke="#f6bb48" stroke-width="3" stroke-linejoin="round"/><path d="M26 22Q50 12 74 22Q50 20 26 22Z" fill="#fff0b0"/><g fill="#d98a22" opacity=".6"><ellipse cx="40" cy="38" rx="6" ry="4"/><ellipse cx="60" cy="32" rx="4.5" ry="3"/><ellipse cx="53" cy="58" rx="4.5" ry="3.5"/></g><g fill="#ffe9a0"><ellipse cx="39" cy="36.5" rx="4.5" ry="2.4"/><ellipse cx="59.5" cy="31" rx="3" ry="1.6"/><ellipse cx="52" cy="56.5" rx="3" ry="1.8"/></g><g fill="#fff"><rect x="50" y="42" width="3.2" height="3.2"/><rect x="62" y="44" width="2.8" height="2.8"/><rect x="45" y="68" width="2.8" height="2.8"/><rect x="33" y="27" width="2.8" height="2.8"/></g>`,
  // tools, lying flat; the handles match, except the knife's: that one means business
  knife:
    '<path d="M9 102V30Q10 10 24 3Q32 26 32 54V102Z" fill="url(#kgSteel)"/><path d="M9 102V30Q10 12 21 5Q13 28 14 54V102Z" fill="#fff"/><path d="M14 102V54Q13 30 20 10" stroke="#b9c6d4" stroke-width="1" fill="none"/><path d="M28 102V50Q28 30 25 14" stroke="#8fa0b3" stroke-width="1.4" fill="none" opacity=".7"/><path d="M8 100H33V108Q33 111 30 111H13Q10 111 9 108Z" fill="#93a4b7"/><path d="M8 100H33V103H8Z" fill="#dbe4ec"/><path d="M11 110H31Q32 130 33 146Q33 158 22 158T10 146Q10 130 11 110Z" fill="url(#kgNavy)"/><path d="M14 114Q13 134 14 148" stroke="#8fa3c9" stroke-width="2.5" stroke-linecap="round" fill="none"/><g fill="#d9e2ec"><circle cx="22" cy="120" r="2.6"/><circle cx="22" cy="133" r="2.6"/><circle cx="22" cy="146" r="2.6"/></g>',
  spoon: `<path d="M17 46h6l2.5 20h-11z" fill="#c3cfdb"/><ellipse cx="20" cy="26" rx="18" ry="24" fill="#93a4b7"/><ellipse cx="20" cy="25" rx="17.5" ry="23.5" fill="#f2f6fa"/><ellipse cx="20" cy="27" rx="14" ry="19.5" fill="url(#kgSpoon)"/><path d="M10 14Q14 7 21 6" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/><g class="blob"><ellipse cx="20" cy="28" rx="13" ry="17" fill="#a9ce50"/><ellipse cx="21" cy="26" rx="10" ry="13" fill="#d3e78a"/><ellipse cx="16" cy="20" rx="3" ry="5" fill="#fff" opacity=".7"/></g>${kHandle(12.5, 62, 15, 56, 'kgTeal')}`,
  masher: `<path d="M9 30Q9 48 19 50V60H25V50Q35 48 35 30" fill="none" stroke="#b3c0ce" stroke-width="5" stroke-linecap="round"/><rect x="2" y="4" width="40" height="30" rx="9" fill="#93a4b7"/><rect x="2" y="3" width="40" height="28" rx="9" fill="#e9eff5"/><rect x="5" y="5" width="34" height="4" rx="2" fill="#fff"/><g fill="#8496aa"><rect x="8" y="12" width="6" height="6" rx="1.5"/><rect x="19" y="12" width="6" height="6" rx="1.5"/><rect x="30" y="12" width="6" height="6" rx="1.5"/><rect x="8" y="21" width="6" height="6" rx="1.5"/><rect x="19" y="21" width="6" height="6" rx="1.5"/><rect x="30" y="21" width="6" height="6" rx="1.5"/></g>${kHandle(14, 58, 16, 60, 'kgTeal')}`,
  shaker:
    '<path d="M7 24H33L36 66Q36 78 26 78H14Q4 78 4 66Z" fill="#cfe2ee"/><path d="M6 44H34L36 66Q36 78 26 78H14Q4 78 4 66Z" fill="#fff"/><path d="M29 26L32 66Q32 72 28 75Q35 75 35 66L32 26Z" fill="#a9c4d6" opacity=".7"/><path d="M11 28L9 64" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><g fill="#d5dfe8"><circle cx="14" cy="54" r="1.3"/><circle cx="23" cy="60" r="1.3"/><circle cx="17" cy="68" r="1.3"/><circle cx="26" cy="70" r="1.3"/><circle cx="21" cy="50" r="1.3"/></g><path d="M6 24V14Q6 2 20 2T34 14V24Z" fill="#f0695a"/><path d="M27 4Q34 7 34 14V24H28V13Q28 8 27 4Z" fill="#c8443a"/><path d="M10 20V13Q10 7 16 5" stroke="#ffb0a4" stroke-width="3" stroke-linecap="round" fill="none"/><rect x="4" y="21" width="32" height="6" rx="3" fill="#c8443a"/><g fill="#7d211b"><circle cx="15" cy="10" r="1.5"/><circle cx="20" cy="7" r="1.5"/><circle cx="25" cy="10" r="1.5"/><circle cx="20" cy="13" r="1.5"/></g>',
};
KA.chipDip =
  KA.chip +
  '<path d="M22 28Q28 10 44 14Q58 4 68 16Q82 20 76 34Q74 50 56 52Q50 60 42 51Q22 48 22 28Z" fill="#7dae34"/><path d="M23 26Q29 10 44 14Q58 5 67 16Q80 20 74 32Q71 46 55 47Q49 54 42 46Q24 44 23 26Z" fill="url(#kgGuac)"/><rect x="35" y="24" width="8" height="8" rx="2" fill="#f0493c" transform="rotate(14 39 28)"/><rect x="56" y="30" width="7" height="7" rx="2" fill="#f0493c" transform="rotate(-20 59 33)"/><path d="M48 34Q48 27 55 27V31Q52 31 52 34Z" fill="#fdf6fc" stroke="#a5509b" stroke-width="1"/><path d="' +
  kLeafP +
  '" fill="#2f8a3c" transform="translate(60 22) scale(.4)"/>' +
  kSpec(36, 19, 6, 2.5, -14);
KA.tortStack = `<g transform="translate(4 6)">${KA.tort}</g><g transform="translate(1 3) rotate(50 50 50)">${KA.tort}</g><g transform="rotate(130 50 50)">${KA.tort}</g>`;
const PREP = [KA.avo, KA.lime, null, KA.tom, KA.onion, KA.cil, KA.tortStack]; // slot 2 is where the shaker stands
const PREP_STEP = [1, 3, 99, 6, 7, 8, 9]; // an ingredient is gone once this many steps are done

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
// Where everything stands, in scene units: a wide screen shows at least 1000 x 620, a tall one 620 x 1202.
// S is the scale of it all: an avocado is one S long, on the counter and on the board alike. Circles are
// [centre x, centre y, radius]; ingredients [x, y, size in S, turn]; tools [x, y, turn].
const KPLACE = {
  wide: {
    box: [1000, 620],
    board: [250, 156, 484, 354],
    scrap: [838, 494, 80],
    sponge: [950, 568, 86],
    guac: {
      pan: [116, 266, 110],
      basket: [118, 498, 104],
      bowl: [872, 264, 124],
      prep: [
        [196, 80, 1, 74],
        [327, 86, 0.56, -12],
        [785, 78, 0.6, 16],
        [424, 78, 0.66, 0],
        [533, 84, 0.66, 0],
        [660, 78, 0.8, 78],
        [118, 498, 1.05, 0],
      ],
      cloth: [232, 530, 520, 82],
      masher: [368, 572, -90],
      spoon: [628, 572, -90],
    },
    pbj: {
      plate: [872, 264, 124],
      prep: [
        [142, 112, 1.36, 0],
        [368, 78, 0.72, 0],
        [514, 78, 0.72, 0],
        [702, 74, 1.1, 0],
      ],
      cloth: [16, 214, 216, 262],
      spreader: [76, 346, 0],
      spoon: [172, 346, 0],
      lids: [
        [66, 548],
        [192, 548],
      ],
    },
  },
  tall: {
    box: [620, 1202],
    board: [16, 452, 588, 352],
    scrap: [530, 958, 80],
    sponge: [545, 1130, 100],
    guac: {
      pan: [142, 318, 112],
      basket: [98, 958, 96],
      bowl: [468, 318, 124],
      prep: [
        [96, 136, 1, 74],
        [208, 158, 0.56, -12],
        [588, 132, 0.6, 10],
        [292, 126, 0.66, 0],
        [388, 150, 0.66, 0],
        [492, 130, 0.8, 78],
        [98, 958, 1, 0],
      ],
      cloth: [206, 834, 232, 160],
      masher: [324, 876, -90],
      spoon: [324, 950, -90],
    },
    pbj: {
      plate: [472, 318, 122],
      prep: [
        [146, 138, 1.32, 0],
        [82, 330, 0.72, 0],
        [226, 330, 0.72, 0],
        [452, 120, 1.15, 0],
      ],
      cloth: [16, 834, 266, 160],
      spreader: [150, 876, -90],
      spoon: [150, 950, -90],
      lids: [
        [366, 906],
        [84, 1064],
      ],
    },
  },
};
const kCirc = ([x, y, r], px) => ({ x: px.X(x - r), y: px.Y(y - r), w: 2 * r * px.k, h: 2 * r * px.k });
// put the still things where they belong on this screen
function kPlaceAll() {
  const W = kW.offsetWidth,
    H = kW.offsetHeight,
    P = H > W ? KPLACE.tall : KPLACE.wide,
    A = kPBJ() ? P.pbj : P.guac,
    [bw, bh] = P.box,
    k = Math.min(W / bw, H / bh),
    side = (W / k - bw) / 2, // how much more than the box a wide screen shows on each side
    out = x => (x < 240 ? -1 : x > 745 ? 1 : 0) * (P === KPLACE.wide ? Math.min(60, side * 0.35) : 0), // the side columns spread out
    X = v => W / 2 + (v + out(v) - bw / 2) * k,
    X0 = v => W / 2 + (v - bw / 2) * k,
    Y = v => H / 2 + (v - bh / 2) * k,
    px = { k, X: X0, Y },
    circ = c => kCirc([c[0] + out(c[0]), c[1], c[2]], px),
    put = (el, b) => ['left', 'top', 'width', 'height'].forEach((n, i) => (el.style[n] = [b.x, b.y, b.w, b.h][i] + 'px'));
  $('#kitchenWorld .kScene').setAttribute('viewBox', `0 0 ${bw} ${bh}`);
  const [x, y, w, h] = P.board;
  put(kBoard, { x: X0(x), y: Y(y), w: w * k, h: h * k });
  $('#kBoardArt').innerHTML = kBoardArt(x, y, w, h);
  const [cx, cy, cw, ch] = A.cloth;
  $('#kCloth').innerHTML =
    `<g transform="translate(${cx + (cw < 300 ? out(cx) : 0)} ${cy})"><rect x="6" y="9" width="${cw}" height="${ch}" rx="7" fill="#17395a" opacity=".22"/><rect width="${cw}" height="${ch}" rx="7" fill="url(#kgCloth)"/><rect x="5" y="5" width="${cw - 10}" height="${ch - 10}" rx="4" fill="none" stroke="#d99a24" stroke-width="2" stroke-dasharray="7 5" opacity=".7"/></g>`;
  $$('#kitchenWorld .kFarL,#kitchenWorld .kFarR').forEach(g => (g.style.display = P === KPLACE.wide ? '' : 'none'));
  if (A.pan) put(kPan, circ(A.pan));
  if (A.basket) put(kBasket, circ(A.basket));
  if (A.bowl) put(kBowl, circ(A.bowl));
  if (A.plate) put($('#kPlate'), circ(A.plate));
  put(kScrap, circ(P.scrap));
  const [sx, sy, sw] = P.sponge;
  put(kSponge, { x: X(sx) - (sw / 2) * k, y: Y(sy) - (sw / 3) * k, w: sw * k, h: (sw * k * 2) / 3 });
  A.prep.forEach(([a, b, z], i) => {
    const d = z * 200 * k;
    kDishEl(i) && put(kDishEl(i), { x: X(a) - d / 2, y: Y(b) - d / 2, w: d, h: d });
  });
  const spot = t => t && { x: X(t[0]), y: Y(t[1]), r: t[2] || 0, s: 1 };
  return { S: 200 * k, A, spot };
}
const kBoardArt = (x, y, w, h) =>
  `<g transform="translate(${x} ${y})"><rect x="9" y="22" width="${w}" height="${h}" rx="30" fill="#17395a" opacity=".26"/><rect y="13" width="${w}" height="${h}" rx="30" fill="#a86b34"/><rect y="9" width="${w}" height="${h}" rx="30" fill="#c98a4c"/><rect width="${w}" height="${h}" rx="30" fill="url(#kgBoard)"/>
    <path d="M72 44q79 -8 242 0M113 86q90 -8 161 0M29 128q61 7 220 0M86 176q111 -8 178 0M145 222q94 7 185 0M56 268q112 -8 183 0M66 306q120 -8 256 0" stroke="#d9a062" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".6" transform="scale(${w / 484} ${h / 354})"/>
    <rect x="15" y="15" width="${w - 30}" height="${h - 30}" rx="20" fill="none" stroke="#cf9455" stroke-width="7"/><rect x="16.5" y="18" width="${w - 33}" height="${h - 34}" rx="19" fill="none" stroke="#fbe0b8" stroke-width="2.5"/>
    <path d="M32 3.500H${w - 32}" stroke="#fff3da" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>`;
function kLayout() {
  const { S, A, spot } = kPlaceAll(),
    b = kRect(kBoard),
    pan = kRect(kPan),
    pe = $('#kPlate');
  KL = {
    S,
    b,
    C: { x: b.cx - S * 0.12, y: b.cy }, // a little left of the middle: the knife lies on the right
    bowl: kRect(kBowl),
    scrap: kRect(kScrap),
    basket: kRect(kBasket),
    pan: { cx: pan.cx, cy: pan.cy, r: pan.w * 0.39 },
    // upright near the right edge: handle toward you, edge facing out
    knife: { x: b.x + b.w - S * 0.27, y: b.cy, r: 0, s: 1 },
    masher: spot(A.masher),
    spoon: spot(A.spoon),
    spreaderRest: spot(A.spreader),
    lids: A.lids && A.lids.map(spot),
    prep: A.prep,
    // the plate waits off screen until the last step, so measure where it will land, not where it is now
    plate: {
      x: pe.offsetLeft,
      y: pe.offsetTop,
      w: pe.offsetWidth,
      h: pe.offsetHeight,
      cx: pe.offsetLeft + pe.offsetWidth / 2,
      cy: pe.offsetTop + pe.offsetHeight / 2,
    },
  };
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
const kSH0 = 'drop-shadow(3px 5px 0 rgba(28,42,66,.26))',
  kSH1 = 'drop-shadow(16px 22px 0 rgba(28,42,66,.15))',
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
// how long each one is, in S
const KSZ = { knife: 1.5, spoon: 1.24, masher: 1.24, spreader: 1.2 };
function kTools() {
  const S = KL.S,
    it = KT.it;
  it.knife = kPut(kMk(KA.knife, S * KSZ.knife * 0.25, S * KSZ.knife, '0 0 40 160', 'tool'), KL.knife);
  it.spoon = kPut(kMk(KA.spoon, (S * KSZ.spoon) / 3, S * KSZ.spoon, '0 0 40 120', 'tool'), KL.spoon);
  if (kPBJ()) {
    it.spreader = kPut(
      kMk(KB.spreader, (S * KSZ.spreader * 40) / 150, S * KSZ.spreader, '0 0 40 150', 'tool'),
      KL.spreaderRest
    );
    it.spoon
      .querySelectorAll('.blob ellipse')
      .forEach((e, k) => e.setAttribute('fill', ['#8e3fa8', '#c27ad8', '#fff'][k]));
  } else {
    const d = kRect(kDishEl(2));
    it.masher = kPut(kMk(KA.masher, (S * KSZ.masher * 44) / 120, S * KSZ.masher, '0 0 44 120', 'tool'), KL.masher);
    it.shaker = kPut(kMk(KA.shaker, S * 0.3, S * 0.6, '0 0 40 80', 'tool'), {
      x: d.cx,
      y: d.cy,
      r: KL.prep[2][3],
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
const kKnifePos = (x, y, r) => kAnchor(x, y, -0.175 * KL.S * KSZ.knife, r); // blade middle on (x,y)
const kSpoonPos = (x, y, r) => kAnchor(x, y, -0.28 * KL.S * KSZ.spoon, r); // bowl of the spoon on (x,y)
const kMasherPos = (x, y, r) => kAnchor(x, y, -0.36 * KL.S * KSZ.masher, r); // masher head on (x,y)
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
    UP = 'drop-shadow(20px 24px 0 rgba(28,42,66,.16))',
    DN = 'drop-shadow(1px 1px 0 rgba(28,42,66,.34))';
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
const kScrapSize = { pit: 0.32, skin: 0.7, lime: 0.44, peel: 0.98 };
function kToScrap(g, m, k, kind, size) {
  const s = KL.scrap;
  return g(
    kHop(m, { ...kScrapSlot(k), s: (s.w * kScrapSize[kind]) / size }, 660, { lift: 1.12, arc: 0.3 })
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
const kWB = () => KL.S * 0.55;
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
  kPut(m, { x: d.cx, y: d.cy, r: KL.prep[i][3], s: d.w / size });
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
    L = S * 0.56;
  const lime = await kFetch(g, 1, KA.lime, S * 0.56);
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
      kHop(la, { x: b.cx - b.w * 0.18, y: b.cy - b.w * 0.05, s: (b.w * 0.46) / L }, 560),
      kHop(lb, { x: b.cx + b.w * 0.18, y: b.cy - b.w * 0.05, s: (b.w * 0.46) / L }, 560),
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
    UP = 'drop-shadow(18px 22px 0 rgba(28,42,66,.16))';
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
  const z = S * (c.size || 0.66),
    it = await kFetch(g, c.dish, c.whole, z);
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
  const to = { x: b.cx, y: b.cy, s: (b.w * 0.5) / z };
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
  const t = await kFetch(g, 6, KA.tort, S * 1.1);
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
              s: (P.r * 0.9) / kWB(),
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
  g => sDice(g, { dish: 5, size: 0.8, whole: KA.cil, dice: KA.cilChop, bits: ['#4fa04a', '#3c8a3a'], cls: 'd8' }),
  sTort,
  sFry,
];

// ================= second recipe: peanut butter, jelly and banana sandwich =================
// Same magic kitchen and step engine; its own art, steps, end state and endings.
let kUid = 0;
const kCrustP = 'M15 36Q9 9 33 7Q50 0 67 7Q91 9 85 36L83 88Q83 96 75 96H25Q17 96 17 88Z',
  kCrumbP = 'M21 37Q17 15 35 13.500Q50 7 65 13.500Q83 15 79 37L77 85Q77 90 72 90H28Q23 90 23 85Z',
  kSpreadP = 'M26 38Q23 20 37 19Q50 13 63 19Q77 20 74 38L73 60Q75 72 72 82Q66 87 58 84Q48 88 38 85Q30 87 28 81Q25 70 27 58Z';
const kPores =
  '<g fill="#e3bd80"><ellipse cx="37" cy="30" rx="2.6" ry="1.8"/><ellipse cx="58" cy="25" rx="2" ry="1.5"/><ellipse cx="66" cy="44" rx="2.6" ry="1.8"/><ellipse cx="45" cy="50" rx="2.2" ry="1.6"/><ellipse cx="32" cy="66" rx="2.4" ry="1.7"/><ellipse cx="58" cy="68" rx="2.8" ry="1.9"/><ellipse cx="42" cy="80" rx="2" ry="1.4"/><ellipse cx="70" cy="78" rx="1.8" ry="1.3"/></g>';
const kBread = `<path d="${kCrustP}" fill="#8a5122" transform="translate(1 2.5)"/><path d="${kCrustP}" fill="url(#kgCrust)"/><path d="${kCrumbP}" fill="url(#kgCrumb)"/>${kPores}<path d="M20 26Q22 13 36 11.5" stroke="#ffe2b0" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".8"/>`;
const KB = {
  slice: o => {
    o = o || {};
    return (
      kBread +
      (o.pb
        ? `<g class="pb"><path d="${kSpreadP}" fill="#8f5420" transform="translate(0 1.5)"/><path d="${kSpreadP}" fill="url(#kgPB)"/><path d="M34 34Q46 24 64 31M33 48Q50 38 67 46M34 62Q50 52 68 61M36 75Q50 67 65 74" stroke="#e9b574" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M34 37Q46 28 64 34M33 51Q50 42 67 49M34 65Q50 56 68 64" stroke="#8f5420" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".5"/></g>`
        : '') +
      (o.jelly
        ? `<g class="jam"><path d="${kSpreadP}" fill="#54196f" transform="translate(0 1.5)"/><path d="${kSpreadP}" fill="url(#kgJam)"/><g fill="#5f1d7d" opacity=".55"><circle cx="58" cy="40" r="5"/><circle cx="38" cy="54" r="4.5"/><circle cx="62" cy="66" r="5"/><circle cx="44" cy="74" r="3.5"/></g><path d="M33 32Q38 24 50 23" stroke="#f0c6ff" stroke-width="4" stroke-linecap="round" fill="none"/><ellipse cx="60" cy="54" rx="6" ry="2.5" fill="#e3a9f7" opacity=".7"/><ellipse cx="36" cy="66" rx="4" ry="2" fill="#e3a9f7" opacity=".6"/></g>`
        : '')
    );
  },
  sandwich: `<path d="${kCrustP}" fill="#8a5122" transform="translate(5 7)"/><path d="${kCrustP}" fill="#e9c48c" transform="translate(4.5 5.5)"/><path d="${kCrustP}" fill="#8e3fa8" transform="translate(3.5 4)"/><path d="${kCrustP}" fill="#b8752f" transform="translate(2.2 2.2)"/>${kBread}`,
  // one half of the sandwich, cut corner to corner: k 0 is the lower left half, k 1 the upper right.
  // The cut side shows the layers and slices of banana.
  half: (k, bites) => {
    const id = 'kb' + kUid++;
    return `<defs><clipPath id="${id}c"><path d="${k ? 'M12-20H130V108L4-18Z' : 'M-30-20L-4-4L98 98L112 130H-30Z'}"/></clipPath><mask id="${id}"><rect x="-20" y="-20" width="140" height="140" fill="#fff"/>${(bites || []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000"/>`).join('')}</mask></defs>
    <g mask="url(#${id})">${
      k
        ? `<g clip-path="url(#${id}c)">${KB.sandwich}</g><path d="M26 7L85 66" stroke="#fff3d6" stroke-width="2.5" stroke-linecap="round"/>`
        : `<path d="M22 13L88 79L86 90Q85 97 77 98L19 40Z" fill="#8a5122"/><path d="M22 12L88 78L83 84L18 19Z" fill="#fbe5bb"/><path d="M21 15.500L86.5 81" stroke="#8e3fa8" stroke-width="3.5"/><path d="M19 18.500L84 83.5" stroke="#b8752f" stroke-width="3.5"/><g fill="#fffbe0" stroke="#dcc684" stroke-width="1"><ellipse cx="36" cy="33" rx="7" ry="3.4" transform="rotate(45 36 33)"/><ellipse cx="52" cy="49" rx="7" ry="3.4" transform="rotate(45 52 49)"/><ellipse cx="68" cy="65" rx="7" ry="3.4" transform="rotate(45 68 65)"/></g><g clip-path="url(#${id}d)">${KB.sandwich}</g><path d="M19 23L79 83" stroke="#fff3d6" stroke-width="2.5" stroke-linecap="round"/><defs><clipPath id="${id}d"><path d="M-30-26L110 114V130H-30Z"/></clipPath></defs>`
    }</g>`;
  },
  // a loaf with its first slices already cut
  loaf: `<path d="M8 50Q6 22 30 21H62Q74 20 75 34V68Q74 81 62 80H30Q6 79 8 50Z" fill="#8a5122" transform="translate(1 3)"/><path d="M8 50Q6 22 30 21H62Q74 20 75 34V68Q74 81 62 80H30Q6 79 8 50Z" fill="url(#kgLoaf)"/><g fill="none" stroke-linecap="round"><path d="M24 32Q32 50 24 69M40 30Q49 50 40 71M56 30Q65 50 56 71" stroke="#8a5122" stroke-width="5" opacity=".55"/><path d="M26 33Q34 50 26 68M42 31Q51 50 42 70M58 31Q67 50 58 70" stroke="#ffe2b0" stroke-width="2.4"/></g>${[76, 84.5]
    .map(
      (x, i) =>
        `<g transform="translate(${x} ${51 + i}) rotate(${4 + i * 7})"><rect x="-3.5" y="-29" width="8" height="58" rx="4" fill="#8a5122" transform="translate(1 2)"/><rect x="-3.5" y="-29" width="8" height="58" rx="4" fill="#c98444"/><rect x="-1" y="-26" width="5.5" height="52" rx="2.7" fill="#fbe5bb"/></g>`
    )
    .join('')}<path d="M16 34Q20 27 30 26" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".5"/>`,
  // a jar from above; the picture on the lid says what is in it
  jar: (kind, inner, shine) =>
    `<circle cx="50" cy="51.5" r="42" fill="#9db4c6"/><circle cx="50" cy="50" r="42" fill="#e8f2f8"/><circle cx="50" cy="50" r="37.5" fill="#b9cfdd"/><circle cx="50" cy="50.5" r="35" fill="url(#${inner})"/><path d="M50 50a7 7 0 1 0-7 8a15 15 0 1 0 6-24a23 23 0 1 0 22 19" stroke="${shine}" stroke-width="5" stroke-linecap="round" fill="none" opacity=".85"/><path d="M12 42Q17 22 36 14" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/><g class="lid">${KB.lid(kind)}</g>`,
  lid: kind => {
    const [c, d, l] = kind === 'pb' ? ['#f0544a', '#b5322b', '#ff9a8e'] : ['#8e45b0', '#5f2580', '#c99be0'];
    return (
      `<circle cx="50" cy="52" r="44" fill="${d}"/><circle cx="50" cy="50" r="44" fill="${c}"/><circle cx="50" cy="50" r="42" fill="none" stroke="${d}" stroke-width="4" stroke-dasharray="3.2 3.4" opacity=".7"/><circle cx="50" cy="50" r="36" fill="${d}" opacity=".45"/><circle cx="50" cy="51" r="34.5" fill="${c}"/><circle cx="50" cy="50" r="24" fill="#fff6e2"/>` +
      (kind === 'pb'
        ? '<g transform="rotate(-32 50 50)"><path d="M50 32Q60 33 59 42Q56 49 60 56Q63 68 50 69Q37 68 40 56Q44 49 41 42Q40 33 50 32Z" fill="#d99a4e"/><path d="M46 38v6M54 38v6M50 46v7M45 57v6M55 57v6M50 59v5" stroke="#a8672a" stroke-width="2.2" stroke-linecap="round"/></g>'
        : '<g fill="#7a34a0"><circle cx="42" cy="45" r="6"/><circle cx="54" cy="44" r="6"/><circle cx="64" cy="47" r="5"/><circle cx="47" cy="54" r="6"/><circle cx="58" cy="54" r="6"/><circle cx="52" cy="63" r="6"/></g><g fill="#c99be0"><circle cx="40" cy="43" r="1.8"/><circle cx="52" cy="42" r="1.8"/><circle cx="45" cy="52" r="1.8"/><circle cx="56" cy="52" r="1.8"/><circle cx="50" cy="61" r="1.8"/></g><path d="M52 39Q51 33 56 30" stroke="#5f9f3c" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M55 35Q63 28 68 35Q61 40 55 35Z" fill="#6bbd4d"/>') +
      `<path d="M13 40Q18 21 37 13" stroke="${l}" stroke-width="5" stroke-linecap="round" fill="none"/>`
    );
  },
  banana: `<path d="M8 35C14 62 40 78 68 72C83 69 93 59 96 47Q95 42 90 43C82 52 70 56 58 55C38 54 23 45 16 31Q11 30 8 35Z" fill="#b8851a" transform="translate(0 2.5)"/><path d="M8 35C14 62 40 78 68 72C83 69 93 59 96 47Q95 42 90 43C82 52 70 56 58 55C38 54 23 45 16 31Q11 30 8 35Z" fill="url(#kgBan)"/><path d="M12 38C22 58 44 68 68 64C80 61 88 55 94 47" stroke="#d99a1c" stroke-width="2.2" fill="none" opacity=".7"/><path d="M20 42C30 53 44 59 60 59" stroke="#fffbd0" stroke-width="3.6" stroke-linecap="round" fill="none"/><path d="M8 36Q3 26 8 20L15 21Q12 27 17 32Z" fill="#a8862c"/><path d="M8 20L15 21L14 24L7 23Z" fill="#5a3d1c"/><path d="M91 43Q97 43 97 48Q95 51 92 50Z" fill="#5a3d1c"/><g fill="#a8702a" opacity=".6"><ellipse cx="36" cy="62" rx="3" ry="1.5" transform="rotate(20 36 62)"/><ellipse cx="66" cy="67" rx="3.5" ry="1.6"/></g>`,
  naked: `<path d="M14 40C22 60 42 72 66 67C80 64 88 57 91 50Q90 45 85 47C78 53 68 56 58 55C40 54 28 46 21 36Q16 35 14 40Z" fill="#d9c47e" transform="translate(0 2)"/><path d="M14 40C22 60 42 72 66 67C80 64 88 57 91 50Q90 45 85 47C78 53 68 56 58 55C40 54 28 46 21 36Q16 35 14 40Z" fill="url(#kgBanIn)"/><path d="M20 46C32 60 48 65 66 62" stroke="#e6d290" stroke-width="2" fill="none"/><path d="M27 48C36 56 46 59 58 59" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  peel: `<g transform="translate(50 52)">${[
    [-38, 1],
    [52, 0],
    [142, 1],
    [232, 0],
  ]
    .map(
      ([a, up]) =>
        `<g transform="rotate(${a})"><path d="M-8 0Q-17-22-10-38Q0-50 8-37Q16-22 8 0Z" fill="#b8851a" transform="translate(1 2)"/><path d="M-8 0Q-17-22-10-38Q0-50 8-37Q16-22 8 0Z" fill="${up ? 'url(#kgBan)' : '#fff3bd'}"/><path d="M0-4Q-3-22-1-38" stroke="${up ? '#d99a1c' : '#ecd58a'}" stroke-width="2" fill="none"/></g>`
    )
    .join('')}<circle r="9" fill="#e0a41c"/><path d="M-4-4L4-5L5 4L-3 5Z" fill="#5a3d1c"/></g>`,
  coin: `<circle cx="50" cy="55" r="44" fill="#d9c47e"/><circle cx="50" cy="49" r="44" fill="#fff8d8"/><circle cx="50" cy="49" r="33" fill="#fbecb4"/><g fill="#c9ad62"><ellipse cx="50" cy="38" rx="3" ry="5.5"/><ellipse cx="41" cy="54" rx="3" ry="5.5" transform="rotate(-120 41 54)"/><ellipse cx="59" cy="54" rx="3" ry="5.5" transform="rotate(120 59 54)"/></g><path d="M16 38Q22 20 40 13" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/>`,
  spreader: `<path d="M12 94V24Q12 5 21 3Q29 6 29 24V94Z" fill="url(#kgSteel)"/><path d="M12 94V24Q12 8 18 4Q17 24 17 94Z" fill="#fff"/><g class="blob"><ellipse cx="20" cy="24" rx="9.5" ry="18" fill="#b8752f"/><ellipse cx="18" cy="19" rx="3.5" ry="8" fill="#e9b574"/></g><rect x="10" y="90" width="21" height="7" rx="3" fill="#93a4b7"/>${kHandle(12, 95, 17, 53, 'kgTeal')}`,
};
KB.peeled = `<g transform="translate(4 8) scale(.92) rotate(10 50 50)">${KB.peel}</g>${KB.naked}`;
// where the banana's five slices are cut from, in its own box
const KCUT = [
  [22, 49],
  [36, 57],
  [51, 61],
  [66, 60],
  [80, 55],
];
KB.coins = KCUT.map(
  ([x, y]) => `<g transform="translate(${x - 9} ${y - 9}) scale(.18)">${KB.coin}</g>`
).join('');
const PREP_PBJ = [KB.loaf, KB.jar('pb', 'kgPB', '#e9b574'), KB.jar('jam', 'kgJam', '#d79af0'), KB.banana];
const PREP_PBJ_STEP = [99, 99, 99, 6];
// sizes on the board, in S
const KBZ = { slice: 0.9, sandwich: 0.9, banana: 1.1, coin: 0.198 };
const kPBJ = () => KT.rec === 'pbj';
// positions on the board
const kSlicePos = side => ({ x: KL.C.x + side * KL.S * 0.4, y: KL.C.y - KL.S * 0.29, r: side * 4 });
const kBananaPos = () => ({ x: KL.C.x, y: KL.C.y + KL.S * 0.48, r: 0 });
const KCOIN = [
  [-0.14, -0.16],
  [0.14, -0.16],
  [0, 0.02],
  [-0.14, 0.2],
  [0.14, 0.2],
];
const kCoinPos = k => {
  const L = kSlicePos(-1);
  return { x: L.x + KCOIN[k][0] * KL.S, y: L.y + KCOIN[k][1] * KL.S + KL.S * 0.03, r: k * 40 };
};
const kHalfPlate = k => {
  const p = KL.plate;
  return { x: p.cx + (k ? 0.03 : -0.03) * p.w, y: p.cy + (k ? -0.03 : 0.03) * p.w, r: k ? 8 : -4, s: 0.94 };
};
const kSpreaderPos = (x, y, r) => kAnchor(x, y, -0.36 * KL.S * KSZ.spreader, r); // blade tip area on (x,y)
const kLidSpot = i => ({ ...KL.lids[i - 1], r: i === 1 ? -14 : 18 });
const kLidSize = () => kRect(kDishEl(1)).w;

async function pbBread(g) {
  const { S } = KL,
    it = KT.it,
    d = kRect(kDishEl(0));
  for (const side of [-1, 1]) {
    const m = kMk(KB.slice(), S * KBZ.slice, S * KBZ.slice);
    kPut(m, { x: d.cx + d.w * 0.3, y: d.cy, r: 80, s: 0.7 });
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
  const lid = kMk(KB.lid(i === 1 ? 'pb' : 'jam'), d.w, d.w);
  kPut(lid, { x: d.cx, y: d.cy });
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
    tool === 'spoon' ? kSpoonPos(P.x + dx * S * 1.3, P.y + dy * S * 1.4, r) : kSpreaderPos(P.x + dx * S * 1.3, P.y + dy * S * 1.4, r);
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
    B = S * KBZ.banana;
  const d = kRect(kDishEl(3)),
    b = kMk(KB.banana, B, B);
  kPut(b, { x: d.cx, y: d.cy, s: d.w / B });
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
  kPut(peel, { ...b.p, r: 10, s: 0.92 });
  kSet(b, KB.naked);
  await kToScrap(g, peel, 4, 'peel', B);
  it.peel = peel;
  it.ban = b;
}
async function pbSlice(g) {
  const { S } = KL,
    it = KT.it,
    k = it.knife,
    P = kBananaPos();
  const cut = n => kKnifePos(P.x + (n - 1) * S * 0.2, P.y + S * (n === 1 ? 0.1 : 0.05), 0);
  await g(kWake(k));
  await g(kHop(k, cut(0), 500));
  await kStand(g, true);
  for (let n = 0; n < 3; n++) {
    if (n)
      await g(kSlide(k, cut(n), 200, 'ease-in-out'));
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
    const c = kMk(KB.coin, S * KBZ.coin, S * KBZ.coin),
      [u, v] = KCUT[k];
    kPut(c, { x: P.x + (u / 100 - 0.5) * S * KBZ.banana, y: P.y + (v / 100 - 0.5) * S * KBZ.banana });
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
  it.sw = kPut(kMk(KB.sandwich, S * KBZ.sandwich, S * KBZ.sandwich), { ...L });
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
    const H = S * KBZ.sandwich;
    it.h0 = kPut(kMk(KB.half(0), H, H), { ...P });
    it.h1 = kPut(kMk(KB.half(1), H, H), { ...P });
    kBg(kSlide(it.h0, { x: P.x - S * 0.06, y: P.y + S * 0.06 }, 420));
    kBg(kSlide(it.h1, { x: P.x + S * 0.06, y: P.y - S * 0.06 }, 420));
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
    H = S * KBZ.sandwich,
    B = S * KBZ.banana,
    lid = kLidSize();
  if (n >= 2) it.lid1 = kPut(kMk(KB.lid('pb'), lid, lid), kLidSpot(1));
  if (n >= 4) it.lid2 = kPut(kMk(KB.lid('jam'), lid, lid), kLidSpot(2));
  if (n >= 1 && n < 9) {
    it.sL = kPut(kMk(KB.slice({ pb: n >= 3 }), S * KBZ.slice, S * KBZ.slice), kSlicePos(-1));
    it.sR = kPut(kMk(KB.slice({ jelly: n >= 5 }), S * KBZ.slice, S * KBZ.slice), kSlicePos(1));
  }
  if (n >= 6) kScrapPut('peel', KB.peel, B, 4, 'peel');
  if (n === 6) it.ban = kPut(kMk(KB.naked, B, B), kBananaPos());
  if (n === 7) it.ban = kPut(kMk(KB.coins, B, B), kBananaPos());
  if (n === 8)
    for (let k = 0; k < 5; k++)
      it['coin' + k] = kPut(kMk(KB.coin, S * KBZ.coin, S * KBZ.coin), kCoinPos(k));
  if (n === 9) it.sw = kPut(kMk(KB.sandwich, H, H), kSlicePos(-1));
  if (n >= 10) {
    it.h1 = kPut(kMk(KB.half(1), H, H), kHalfPlate(1));
    it.h0 = kPut(kMk(KB.half(0), H, H), kHalfPlate(0));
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
    kHop(h, { x: W * 0.5, y: Hh * 0.42, r: -20, s: (Math.min(W, Hh) * 0.62) / (KL.S * KBZ.sandwich) }, 700, {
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
    kSet(h, KB.half(0, bites));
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
    .map((art, i) => {
      const turn = KPLACE.wide[KT.rec].prep[i][3];
      return `<i>${kSvg(art ? `<g transform="rotate(${turn} 50 50)"><g class="kDI">${art}</g></g>` : '')}</i>`;
    })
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
    kScrapPut('limeA', KA.limeRind, S * 0.56, 3, 'lime');
    kScrapPut('limeB', KA.limeRind, S * 0.56, 4, 'lime');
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
function kitchenReward() {
  kPlayWatch();
  const to = kTarget();
  whenCardsClear(() => {
    if (to > KT.done) kRun(to);
    else {
      kSparkle(kBowl, 6);
      tone(988, 0, 0.12, 'sine', 0.07);
    }
  });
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
    cx = KL.C.x,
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
        .then(() => kHop(m, { x, y, r: k * 47 + 180, s: (R * 7.5) / B }, 560, { quiet: 1, trail: k % 3 === 0 }))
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
const KPANCAKE = `<circle cx="50" cy="53" r="45" fill="#8f5420"/><circle cx="50" cy="50" r="45" fill="#f0bd77"/><circle cx="50" cy="50" r="40" fill="#d98f45"/><g fill="#b9702c" opacity=".6"><ellipse cx="32" cy="38" rx="7" ry="5"/><ellipse cx="66" cy="32" rx="6" ry="4"/><ellipse cx="72" cy="60" rx="6" ry="5"/><ellipse cx="38" cy="70" rx="6" ry="4"/><ellipse cx="56" cy="76" rx="4" ry="3"/></g><path d="M30 44Q34 30 52 34Q72 32 70 50Q74 66 56 64Q48 74 40 64Q26 62 30 44Z" fill="#c9771c" opacity=".55"/><rect x="38" y="42" width="25" height="20" rx="4" fill="#e0b03a" transform="rotate(12 50 50)"/><rect x="38" y="39" width="25" height="20" rx="4" fill="#ffe680" transform="rotate(12 50 50)"/><path d="M42 43h17" stroke="#fffbe0" stroke-width="4" stroke-linecap="round" transform="rotate(12 50 50)"/>`;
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
  const up = Math.max(1.35, Math.min(2.3, (KL.S * 1.75) / d.offsetWidth));
  d.style.zIndex = 8;
  d.animate(
    [
      { transform: 'none', easing: 'ease-out' },
      { transform: 'scale(1.15,.8)', offset: 0.12, easing: 'cubic-bezier(.2,.7,.4,1)' },
      { transform: `translateY(${i % 2 ? 40 : 60}%) scale(${up}) rotate(${i % 2 ? 200 : -200}deg)`, offset: 0.5, easing: 'ease-in' },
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
      kBurst(x, y, ['#fff', '#f0c48c', '#ffd23f'], 16, 8);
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
  thumb: `<rect width="160" height="100" fill="#d8eaf3"/><path d="M1.5 -7h20v20h-20zM1.5 16h20v20h-20zM1.5 39h20v20h-20zM1.5 62h20v20h-20zM1.5 85h20v20h-20zM24.5 -7h20v20h-20zM24.5 16h20v20h-20zM24.5 39h20v20h-20zM24.5 62h20v20h-20zM24.5 85h20v20h-20zM47.5 -7h20v20h-20zM47.5 16h20v20h-20zM47.5 39h20v20h-20zM47.5 62h20v20h-20zM47.5 85h20v20h-20zM70.5 -7h20v20h-20zM70.5 16h20v20h-20zM70.5 39h20v20h-20zM70.5 62h20v20h-20zM70.5 85h20v20h-20zM93.5 -7h20v20h-20zM93.5 16h20v20h-20zM93.5 39h20v20h-20zM93.5 62h20v20h-20zM93.5 85h20v20h-20zM116.5 -7h20v20h-20zM116.5 16h20v20h-20zM116.5 39h20v20h-20zM116.5 62h20v20h-20zM116.5 85h20v20h-20zM139.5 -7h20v20h-20zM139.5 16h20v20h-20zM139.5 39h20v20h-20zM139.5 62h20v20h-20zM139.5 85h20v20h-20z" fill="#93c5e0"/><rect x="38" y="28" width="82" height="66" rx="9" fill="#b0743a"/><rect x="38" y="24" width="82" height="66" rx="9" fill="#efc088"/><rect x="42.5" y="28.5" width="73" height="57" rx="6" fill="none" stroke="#cf9455" stroke-width="2"/><circle cx="146" cy="38" r="25" fill="#f28f52"/><circle cx="146" cy="38" r="20.5" fill="#9cc848"/><path d="M134 32q6-7 13-2M140 48q8 5 14-3" stroke="#d6ec85" stroke-width="4" stroke-linecap="round" fill="none"/><rect x="142" y="35" width="6" height="6" rx="1.5" fill="#f0493c"/><circle cx="13" cy="42" r="25" fill="#ee5a4a"/><circle cx="13" cy="42" r="20.5" fill="#f8eddb"/><g transform="translate(43 27) scale(.52)"><path d="M50 6C66 6 72 26 79 46C90 76 74 95 50 95S10 76 21 46C28 26 34 6 50 6Z" fill="#35662a"/><path d="M50 14C62 14 67 31 73 49C82 73 69 88 50 88S18 73 27 49C33 31 38 14 50 14Z" fill="#dfe78a"/><circle cx="50" cy="61" r="16" fill="#8a5429"/><ellipse cx="44" cy="55" rx="5" ry="3.5" fill="#d9a878"/></g><path d="M98 78V44Q99 34 106 31Q110 42 110 54V78Z" fill="#eef3f8"/><path d="M98 78V44Q99 35 104 32Q101 44 101 56V78Z" fill="#fff"/><rect x="98.5" y="76" width="11" height="22" rx="5.5" fill="#35476b"/><circle cx="60" cy="10" r="11" fill="#ee4236"/><path d="M60 5l3 4 5 0-4 3 1 5-5-3-5 3 1-5-4-3 5 0z" fill="#4f9f3f"/><circle cx="86" cy="12" r="10" fill="#a5509b"/><circle cx="110" cy="10" r="8" fill="#7fc243"/>`,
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
  reward() {
    kitchenReward();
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
