// ================= garden channel: the magic garden =================
// Side view of a raised bed, cut away so the soil, roots and a worm show. Nobody gardens: the tools
// come alive (trowel digs, seed packet sows, watering can waters), the sun shines, a bee pollinates.
// Ten steps grow a tomato plant from seed to harvest; each first-try correct answer does
// round(10*good/n) of them, so a perfect game always reaches the harvest.
// Art rule (same as the kitchen): one base colour, one shadow shape, one highlight; springy motion.
const gdW = $('#gardenWorld'),
  gdS = $('#gdScene'),
  gdFx = $('#gdFx'),
  GDNS = 'http://www.w3.org/2000/svg';
const GD = {
  done: 0,
  to: 0,
  busy: 0,
  tok: 0,
  ending: false,
  final: false,
  gen: 0,
  timers: [],
  tools: {},
  built: false,
  once: {},
  veg: ['tomato', 'jalapeno', 'cayenne', 'carrot', 'leek'][Math.floor(Math.random() * 5)],
  builtVeg: '',
};
const gdTarget = () => Math.round(10 * GAME.progress());
const gdAt = (ms, fn) => GD.timers.push(setTimeout(fn, ms / (GD.busy ? gdSpd() : 1)));
const GDP = { x: 500, y: 404 }; // where the seed goes (soil top)
const GDF = [
  [458, 334],
  [544, 306],
  [456, 262],
  [546, 232],
  [503, 178],
]; // flowers, then tomatoes hang below
const GDL = [
  [372, 0, 1],
  [350, 1, 1],
  [318, 0, 0.95],
  [285, 1, 0.9],
  [248, 0, 0.85],
  [212, 1, 0.75],
]; // leaves: y, right side?, size
const GDHOME = {
  trowel: { x: 292, y: 376, r: 84 }, // stuck in the soil
  packet: { x: 800, y: 436, r: 4 }, // on its stake
  can: { x: 200, y: 532, r: 0 },
  basket: { x: 808, y: 538, r: 0 },
};
// the shadows of the things that stand on the grass: y and half-width. They fade while the tool is away.
const GDSHADE = { can: [583, 58], basket: [580, 62] };
const GDBS = [
  [40, 36],
  [65, 30],
  [90, 36],
  [52, 46],
  [78, 46],
]; // tomato spots in the basket drawing

// ---------- art ----------
const GDBASKET0 = `<path d="M22 44Q65-12 108 44" stroke="#c98d55" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="65" cy="44" rx="50" ry="10" fill="#a86f3d"/>
<path d="M14 44h102l-10 38q-2 6-8 6H32q-6 0-8-6z" fill="#e0a96d"/><path d="M80 44h36l-10 38q-2 6-8 6H86z" fill="#c98d55"/><g stroke="#c98d55" stroke-width="3" fill="none" opacity=".8"><path d="M20 56h90M24 68h82M28 80h74"/></g><rect x="12" y="40" width="106" height="9" rx="4.5" fill="#c98d55"/><rect x="12" y="40" width="106" height="3.5" rx="1.75" fill="#f0c48e"/>`;
const GDPKT =
  '<rect x="4" y="4" width="62" height="82" rx="7" fill="#fff4d6"/><rect x="46" y="4" width="20" height="82" rx="7" fill="#f3e3bc"/><rect x="4" y="4" width="62" height="18" rx="7" fill="#f4a261"/><path d="M8 6l6 4 6-4 6 4 6-4 6 4 6-4 6 4 6-4 6 4" stroke="#fff4d6" stroke-width="2.5" fill="none" stroke-linejoin="round"/><ellipse cx="35" cy="8" rx="22" ry="3" fill="#7a4a1a" opacity=".55"/><path d="M4 18h62" stroke="#e48a45" stroke-width="4"/><g fill="#d9b97a"><ellipse cx="18" cy="78" rx="3.5" ry="2.2"/><ellipse cx="30" cy="78" rx="3.5" ry="2.2"/><ellipse cx="42" cy="78" rx="3.5" ry="2.2"/></g>';
const GDA = {
  trowel: [
    '0 0 130 44',
    '<rect x="2" y="15" width="52" height="14" rx="7" fill="#e0a96d"/><rect x="2" y="23" width="52" height="6" rx="3" fill="#c98d55"/><rect x="8" y="17" width="20" height="3" rx="1.5" fill="#f6cf9a"/><rect x="52" y="13" width="12" height="18" rx="3" fill="#9fb0c2"/><path d="M62 8Q100 4 128 22Q100 40 62 36Z" fill="#dfe6ee"/><path d="M62 22H128Q100 40 62 36Z" fill="#c3cfdb"/><path d="M70 12Q92 9 110 16" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>',
  ],
  packet: ['0 0 70 90', '' + GDPKT + ''],
  bug: [
    '0 0 40 40',
    '<circle cx="20" cy="9" r="7" fill="#2b2b2b"/><circle cx="17" cy="6" r="1.8" fill="#fff"/><circle cx="23" cy="6" r="1.8" fill="#fff"/><circle cx="20" cy="23" r="15" fill="#e63946"/><path d="M31 13a15 15 0 0 1-8 25a15 15 0 0 0 8-25z" fill="#b71f2b"/><path d="M20 9v29" stroke="#2b2b2b" stroke-width="2"/><g fill="#2b2b2b"><circle cx="13" cy="18" r="3"/><circle cx="27" cy="18" r="3"/><circle cx="12" cy="29" r="2.6"/><circle cx="28" cy="29" r="2.6"/></g><ellipse cx="13" cy="13" rx="3" ry="2" fill="#fff" opacity=".5"/>',
  ],
  can: [
    '0 0 150 110',
    '<path d="M38 40q-30 0-30 26" stroke="#5fb3a6" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M96 76L134 26" stroke="#7fd1c3" stroke-width="12" stroke-linecap="round"/><path d="M96 80L134 30" stroke="#5fb3a6" stroke-width="5" stroke-linecap="round"/><ellipse cx="138" cy="22" rx="9" ry="12" fill="#5fb3a6" transform="rotate(38 138 22)"/><ellipse cx="140" cy="20" rx="4" ry="8" fill="#7fd1c3" transform="rotate(38 140 20)"/><rect x="30" y="34" width="72" height="66" rx="18" fill="#7fd1c3"/><path d="M30 74h72v8q0 18-18 18H48q-18 0-18-18z" fill="#5fb3a6"/><path d="M44 34q22-26 44 0" stroke="#5fb3a6" stroke-width="9" fill="none" stroke-linecap="round"/><rect x="40" y="44" width="10" height="26" rx="5" fill="#b6ece2"/><circle cx="66" cy="58" r="10" fill="#ff9fb8"/><circle cx="66" cy="58" r="4" fill="#ffd34d"/>',
  ],
  seed: [
    '0 0 20 14',
    '<ellipse cx="10" cy="7" rx="8" ry="5.5" fill="#f3e0b5"/><path d="M4 8q6 4 12-1" stroke="#d9b97a" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="7" cy="5" rx="2.5" ry="1.4" fill="#fff"/>',
  ],
  bee: [
    '0 0 70 56',
    '<ellipse class="gdWing" cx="30" cy="14" rx="10" ry="13" fill="#fff" opacity=".9"/><ellipse class="gdWing" cx="42" cy="15" rx="8" ry="11" fill="#e8f6ff" opacity=".9"/><ellipse cx="34" cy="34" rx="22" ry="17" fill="#ffd34d"/><path d="M50 26a22 17 0 0 1-30 24a22 17 0 0 0 30-24z" fill="#f2b81f"/><path d="M26 19q-4 15 0 31M38 17q-4 17 0 34" stroke="#5a3a1a" stroke-width="6" fill="none"/><circle cx="52" cy="31" r="10" fill="#5a3a1a"/><circle cx="55" cy="29" r="2.4" fill="#fff"/><path d="M50 36q4 3 8 0" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M12 34l-8 2 8 3z" fill="#5a3a1a"/><path d="M56 22q4-10 10-10" stroke="#5a3a1a" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="66" cy="12" r="2.5" fill="#5a3a1a"/><ellipse cx="28" cy="27" rx="5" ry="3" fill="#fff" opacity=".5"/>',
  ],
  fly: [
    '0 0 60 50',
    '<ellipse class="gdWing" cx="20" cy="18" rx="16" ry="16" fill="#ff8fb1"/><ellipse class="gdWing" cx="40" cy="18" rx="16" ry="16" fill="#ffb3c9"/><ellipse class="gdWing" cx="20" cy="36" rx="11" ry="10" fill="#b98cf0"/><ellipse class="gdWing" cx="40" cy="36" rx="11" ry="10" fill="#cfaef5"/><circle cx="20" cy="18" r="5" fill="#fff" opacity=".6"/><rect x="27" y="12" width="6" height="30" rx="3" fill="#5a3a1a"/><path d="M30 12q-4-8-8-9M30 12q4-8 8-9" stroke="#5a3a1a" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  ],
  basket: ['0 0 130 90', GDBASKET0],
};

const GDLEAF =
  '<path d="M0 0Q-30-30-78-14Q-46 24 0 0Z" fill="#7cd04f"/><path d="M0 0Q-46 24-78-14Q-40 8 0 0z" fill="#5fae38"/><path d="M-6-2Q-36-14-64-12" stroke="#b6ea8a" stroke-width="3" fill="none" stroke-linecap="round"/>';
const GDCAL =
  '<path d="M-6-11q6-4 12 0" stroke="#5fa32c" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M0-12q-1-6 3-9" stroke="#5fa32c" stroke-width="3.5" stroke-linecap="round" fill="none"/>';
const GDJAL =
  '<path d="M-9-10Q-12 14-6 28Q0 36 6 28Q12 14 9-10Q0-15-9-10Z" class="tb"/><path d="M4-11Q12 4 8 22Q6 30 2 32Q10 14 4-11z" class="ts"/><ellipse cx="-4" cy="3" rx="2.4" ry="9" fill="#fff" opacity=".45"/>' +
  GDCAL;
const GDCAY =
  '<path d="M-5-10Q-8 10-4 28Q2 44 12 46Q4 34 4 20Q6 4 5-10Q0-13-5-10Z" class="tb"/><path d="M2-10Q6 6 4 22Q4 36 12 46Q2 40 0 24Q-1 6 2-10z" class="ts"/><ellipse cx="-3" cy="6" rx="1.6" ry="8" fill="#fff" opacity=".45"/>' +
  GDCAL;
// carrot root (top at the soil line, grows down), a carrot frond (grows up), leek shaft, leek leaf, the soil hill for leeks
const GDCAR =
  '<path d="M-24-6Q-26 40-6 150Q0 160 6 150Q26 40 24-6Q0-14-24-6Z" fill="#f28c28"/><path d="M6-10Q26 10 20 60Q14 110 6 150Q16 60 6-10z" fill="#d9731a"/><g stroke="#d9731a" stroke-width="3" stroke-linecap="round"><path d="M-18 30h10M8 55h10M-14 80h9M4 105h8"/></g><path d="M-14 4Q-16 40-8 90" stroke="#ffb15e" stroke-width="5" stroke-linecap="round" fill="none"/>';
const GDFROND =
  '<path d="M0 0Q3-45 0-95" stroke="#5fae38" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  [30, 46, 61, 75]
    .map(
      (y, i) =>
        `<ellipse cx="-10" cy="${-y}" rx="11" ry="5" fill="${i % 2 ? '#5fae38' : '#7cd04f'}" transform="rotate(-28 -10 ${-y})"/><ellipse cx="10" cy="${-y - 6}" rx="11" ry="5" fill="${i % 2 ? '#7cd04f' : '#5fae38'}" transform="rotate(28 10 ${-y - 6})"/>`
    )
    .join('') +
  '<ellipse cx="0" cy="-98" rx="6" ry="9" fill="#7cd04f"/>';
const GDLEEKS =
  '<rect x="-14" y="-50" width="28" height="150" rx="12" fill="#f4f6ea"/><rect x="2" y="-50" width="12" height="150" rx="6" fill="#dfe6cf"/><rect x="-14" y="-50" width="28" height="24" rx="10" fill="#bfe3a0"/><rect x="-9" y="-40" width="5" height="120" rx="2.5" fill="#fff"/><g stroke="#f3e6c8" stroke-width="2.5" stroke-linecap="round" fill="none"><path d="M-8 98q-6 14-14 18M0 100v20M8 98q6 14 14 18"/></g>';
const GDLEEKL =
  '<path d="M-7 0Q-10-90-2-170Q6-176 8-168Q2-90 7 0Z" fill="#6fbf8a"/><path d="M1 0Q-2-90 4-170Q8-172 8-168Q2-90 7 0z" fill="#4f9e6e"/><path d="M-4-20Q-6-90 0-150" stroke="#a6e0b8" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
const GDHILL =
  '<path d="M-56 4Q-46-28 0-28T56 4Z" fill="#a06a48"/><path d="M0-28Q44-28 56 4H22Q24-14 0-28z" fill="#8b5a3c"/><g fill="#74482f"><circle cx="-26" cy="-8" r="3"/><circle cx="16" cy="-16" r="2.5"/></g>';
const GDFLOWER = (c1, c2) =>
  `<g fill="${c1}">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-10" rx="7.5" ry="11" transform="rotate(${a})"/>`).join('')}</g><path d="M4-15a7.5 11 0 0 1 3 14" stroke="${c2}" stroke-width="3" fill="none" opacity=".7"/><circle r="6" fill="#f4a261"/><circle cx="-2" cy="-2" r="2" fill="#ffe0b0"/>`;
const GDTOM =
  '<circle r="15" class="tb"/><path d="M11 -9a15 15 0 0 1-19 21a15 15 0 0 0 19-21z" class="ts"/><ellipse cx="-6" cy="-6" rx="5" ry="3" fill="#fff" opacity=".45" transform="rotate(-30 -6 -6)"/><g fill="#4f9a3a"><path d="M0-14l-7-3 4 5-6 2 7 1-2 5 4-4 4 4-2-5 7-1-6-2 4-5z"/></g>';

const GDVEG = {
  tomato: {
    fruit: 1,
    flower: ['#ffd34d', '#f2b81f'],
    raw: ['#8fd14f', '#6fae38'],
    mid: ['#ffb13b', '#e9893a'],
    ripe: ['#ef4b3f', '#c9342a'],
    fs: 1,
    win: 'Tomatoes! What a harvest!',
  },
  jalapeno: {
    fruit: 1,
    flower: ['#ffffff', '#dfe6ee'],
    raw: ['#b5e07a', '#93c45a'],
    mid: ['#6fae38', '#4f8f2a'],
    ripe: ['#2f7a2a', '#1f5a1c'],
    fs: 1.1,
    win: 'Jalapeños! What a harvest!',
  },
  cayenne: {
    fruit: 1,
    flower: ['#ffffff', '#dfe6ee'],
    raw: ['#8fd14f', '#6fae38'],
    mid: ['#ff9a3a', '#e07a1e'],
    ripe: ['#e2262f', '#a8141c'],
    fs: 1.1,
    win: 'Cayenne peppers! What a harvest!',
  },
  carrot: { win: 'Carrots! What a harvest!' },
  leek: { win: 'Leeks! What a harvest!' },
};
GDVEG.tomato.art = GDTOM;
GDVEG.jalapeno.art = GDJAL;
GDVEG.cayenne.art = GDCAY;
const gdVeg = () => GDVEG[GD.veg] || GDVEG.tomato;
const gdRipeArt = v =>
  v.art.replace(/class="tb"/g, `fill="${v.ripe[0]}"`).replace(/class="ts"/g, `fill="${v.ripe[1]}"`);
const GDCARX = `<g transform="scale(.42)">${[-30, 0, 30].map(a => `<g transform="translate(0 -4) rotate(${a})">${GDFROND}</g>`).join('')}${GDCAR}</g>`; // a whole carrot
const GDLEEKX = `<g transform="scale(.4)">${GDLEEKS}${[-14, 10, -4].map(a => `<g transform="translate(0 -46) rotate(${a})">${GDLEEKL}</g>`).join('')}</g>`; // a whole leek
// the picture printed on the seed packet: small, and kept inside its panel
const gdPrint = (n, art) => `<svg x="11" y="25" width="44" height="57" viewBox="-22 -28.5 44 57" overflow="hidden"><rect x="-22" y="-28.5" width="44" height="57" rx="5" fill="${n}"/><path d="M-22 13Q0 5 22 13V23.5Q22 28.5 17 28.5H-17Q-22 28.5-22 23.5Z" fill="#000" opacity=".07"/>${art}</svg>`;
const GDPICS = {
  tomato: () => gdPrint('#dff0c8', `<g transform="translate(0 1) scale(.95)">${gdRipeArt(GDVEG.tomato)}</g>`),
  jalapeno: () =>
    gdPrint(
      '#fbe7b5',
      [
        [-8, -3, 14],
        [8, -5, -14],
      ]
        .map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(.68)">${gdRipeArt(GDVEG.jalapeno)}</g>`)
        .join('')
    ),
  cayenne: () =>
    gdPrint(
      '#fbe7b5',
      [
        [-9, -8, 12],
        [5, -10, -6],
      ]
        .map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(.62)">${gdRipeArt(GDVEG.cayenne)}</g>`)
        .join('')
    ),
  carrot: () => gdPrint('#d9eef7', `<g transform="translate(-1 -4) rotate(-16) scale(.4)">${GDCARX}</g>`),
  leek: () =>
    gdPrint(
      '#f9dfc9',
      [
        [-7, 9, -9],
        [7, 9, 9],
      ]
        .map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(.3)">${GDLEEKX}</g>`)
        .join('')
    ),
};
const gdPacketArt = veg => ['0 0 70 90', GDPKT + GDPICS[veg]()];
function gdBasketArt(veg) {
  const v = GDVEG[veg];
  let inner;
  if (v.fruit)
    inner = GDBS.map(
      ([x, y], i) =>
        `<g class="gdBT bt${i}"><g transform="translate(${x} ${y}) scale(${0.86 * v.fs})">${gdRipeArt(v)}</g></g>`
    ).join('');
  else
    inner = `<g class="gdBT bt0"><g transform="translate(64 30) rotate(-72) scale(1.05)">${veg === 'carrot' ? GDCARX : GDLEEKX}</g></g>`;
  return ['0 0 130 90', GDBASKET0.replace('<path d="M14 44h102', inner + '<path d="M14 44h102')];
}
function gdSproutSVG(veg) {
  const coty =
    veg === 'leek'
      ? '<path d="M60 101Q56 60 74 30Q79 28 77 35Q63 66 65 101Z" fill="#6fbf8a"/><path d="M62 100Q60 64 76 32Q74 60 65 101z" fill="#4f9e6e"/>'
      : veg === 'carrot'
        ? '<path d="M60 101Q58 80 61 62" stroke="#6cc04a" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M61 62Q36 40 8 40Q34 54 61 66Z" fill="#7cd04f"/><path d="M62 62Q88 38 114 36Q90 54 62 66Z" fill="#5fae38"/>'
        : '<path d="M60 101Q56 74 62 52" stroke="#6cc04a" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M62 98Q59 76 64 56" stroke="#57a63a" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M61 54Q36 30 16 44Q30 70 61 56Z" fill="#7cd04f"/><path d="M61 56Q34 64 16 44Q34 70 61 56z" fill="#5fae38"/><path d="M58 54Q40 46 24 46" stroke="#b6ea8a" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M63 54Q88 28 110 40Q98 68 63 56Z" fill="#7cd04f"/><path d="M63 56Q92 64 110 40Q94 68 63 56z" fill="#5fae38"/><path d="M66 53Q86 44 102 42" stroke="#b6ea8a" stroke-width="3" stroke-linecap="round" fill="none"/>';
  return `<g transform="translate(405 249) scale(1.583)"><g class="gdSp" style="transform-origin:60px 100px">${coty}</g></g>`;
}
function gdPlantSVG(veg) {
  const v = GDVEG[veg];
  if (v.fruit) {
    const leaf = (y, right, sc, i) =>
      `<g transform="translate(${500 + (right ? 2 : -2)} ${y}) scale(${right ? -sc : sc} ${sc}) rotate(-12)"><g class="gdLeaf l${i}">${GDLEAF}</g></g>`;
    return `<path class="gdStem" pathLength="1" d="M500 404C494 350 508 300 500 250S496 190 501 160" stroke="#6cc04a" stroke-width="10" stroke-linecap="round" fill="none"/>
      ${GDF.map(([x, y]) => `<path class="gdStalk" pathLength="1" d="M500 ${y + 8}Q${(x + 500) / 2} ${y + 2} ${x} ${y}" stroke="#6cc04a" stroke-width="4" stroke-linecap="round" fill="none"/>`).join('')}
      ${GDL.map(([y, r, sc], i) => leaf(y, r, sc, i)).join('')}${gdSproutSVG(veg)}
      ${GDF.map(([x, y], i) => `<g transform="translate(${x} ${y})"><g class="gdFl f${i}">${GDFLOWER(v.flower[0], v.flower[1])}</g></g>`).join('')}
      ${GDF.map(([x, y], i) => `<g transform="translate(${x} ${y + 16}) scale(${v.fs})"><g class="gdTm t${i}">${v.art}</g></g>`).join('')}`;
  }
  if (veg === 'carrot')
    return `<g transform="translate(500 404)"><g class="gdRV"><g transform="scale(.8)">${GDCAR}</g></g></g>
      ${[
        [-28, 0.9],
        [22, 0.95],
        [-8, 1.05],
        [40, 0.85],
        [-48, 0.8],
        [6, 1.1],
      ]
        .map(
          ([a, sc], i) =>
            `<g transform="translate(500 398) rotate(${a}) scale(${sc * 1.3})"><g class="gdLeaf l${i}">${GDFROND}</g></g>`
        )
        .join('')}${gdSproutSVG(veg)}`;
  return `<g transform="translate(500 404)"><g class="gdRV">${GDLEEKS}</g></g>
      ${[
        [-10, 0.6],
        [10, 0.65],
        [-22, 0.8],
        [22, 0.85],
        [-4, 1],
        [4, 0.95],
      ]
        .map(
          ([a, sc], i) =>
            `<g transform="translate(500 396) rotate(${a}) scale(${sc})"><g class="gdLeaf l${i}">${GDLEEKL}</g></g>`
        )
        .join('')}${gdSproutSVG(veg)}
      <g transform="translate(500 406)"><g class="gdHill">${GDHILL}</g></g>`;
}
function gdSetVeg() {
  if (GD.builtVeg === GD.veg) return;
  GD.builtVeg = GD.veg;
  const v = gdVeg(),
    pl = $('#gdPlant');
  pl.innerHTML = gdPlantSVG(GD.veg);
  pl.classList.toggle('root', !v.fruit);
  gdW.classList.toggle('rootcrop', !v.fruit);
  if (v.fruit) {
    pl.style.setProperty('--raw', v.raw[0]);
    pl.style.setProperty('--raw2', v.raw[1]);
    pl.style.setProperty('--ripe', v.ripe[0]);
    pl.style.setProperty('--ripe2', v.ripe[1]);
  }
}

// behind the bed: a picket fence all the way along, and on wide screens a shed, trees and sunflowers
const GDTREE = (x, s, fruit) =>
  `<g transform="translate(${x} 484) scale(${s})"><path d="M-12 0Q-8 -50 -14 -90H14Q8 -50 14 0Z" fill="#a86f3d"/><path d="M4 0Q2 -50 2 -90H14Q8 -50 14 0Z" fill="#8b5a3c"/><path d="M-70 -100A38 38 0 0 1 -52 -162A48 48 0 0 1 34 -184A42 42 0 0 1 72 -118A34 34 0 0 1 36 -76H-44A34 34 0 0 1 -70 -100Z" fill="#6fbf57"/><path d="M34 -184A42 42 0 0 1 72 -118A34 34 0 0 1 36 -76H4Q58 -110 34 -184Z" fill="#5aa845"/><g fill="${fruit}"><circle cx="-38" cy="-122" r="8"/><circle cx="-8" cy="-156" r="8"/><circle cx="28" cy="-128" r="8"/><circle cx="-6" cy="-100" r="8"/><circle cx="46" cy="-98" r="7"/></g></g>`;
const GDSUNFL = (x, h) =>
  `<g transform="translate(${x} 484)"><path d="M0 0V${-h}" stroke="#5fae38" stroke-width="6"/><path d="M0 ${-h * 0.4}Q24 ${-h * 0.55} 34 ${-h * 0.36}Q16 ${-h * 0.26} 0 ${-h * 0.4}ZM0 ${-h * 0.55}Q-24 ${-h * 0.7} -34 ${-h * 0.5}Q-16 ${-h * 0.4} 0 ${-h * 0.55}Z" fill="#6cc04a"/><g transform="translate(0 ${-h})"><g fill="#ffd34d">${[...Array(12)].map((_, i) => `<ellipse cy="-21" rx="6.5" ry="12" transform="rotate(${i * 30})"/>`).join('')}</g><circle r="15" fill="#8b5a3c"/><circle r="9" fill="#74482f"/></g></g>`;
const GDYARD = `<g class="gdNo"><g transform="translate(-210 484)"><path d="M-70 0V-104H70V0Z" fill="#d9694a"/><path d="M30 -104H70V0H30Z" fill="#c4573a"/><path d="M-84 -98L0 -160L84 -98L74 -88L0 -142L-74 -88Z" fill="#8b5a3c"/><path d="M-70 -92L0 -142L70 -92V-100H-70Z" fill="#d9694a"/><rect x="-24" y="-68" width="48" height="68" fill="#fff7e2"/><path d="M-24 -68L24 0M24 -68L-24 0" stroke="#d9694a" stroke-width="5"/><rect x="-24" y="-68" width="48" height="68" fill="none" stroke="#c4573a" stroke-width="5"/></g>
  ${GDTREE(-40, 1.15, '#ef4b3f')}${GDTREE(1060, 1.25, '#ff9f3a')}${GDTREE(1330, 0.95, '#ef4b3f')}${GDTREE(-420, 0.95, '#ff9f3a')}
  <path d="M-1000 442H2000V450H-1000ZM-1000 466H2000V474H-1000Z" fill="#eef2ee"/><g fill="#fff">${[...Array(100)].map((_, i) => `<path d="M${-1000 + i * 30} 486V436l7-9 7 9V486z"/>`).join('')}</g><g fill="#dde6dc">${[...Array(100)].map((_, i) => `<path d="M${-989 + i * 30} 486V431l3 5V486z"/>`).join('')}</g>
  ${GDSUNFL(900, 128)}${GDSUNFL(948, 104)}${GDSUNFL(1180, 120)}${GDSUNFL(96, 118)}${GDSUNFL(54, 92)}</g>`;

// ---------- the scene ----------
function gdBuild() {
  if (GD.built) return;
  GD.built = true;
  gdS.innerHTML = `
  <defs><radialGradient id="gdGlowG" gradientUnits="userSpaceOnUse" cx="770" cy="190" r="700"><stop offset="0" stop-color="#fff6b8" stop-opacity=".95"/><stop offset=".5" stop-color="#ffe98a" stop-opacity=".45"/><stop offset="1" stop-color="#ffe98a" stop-opacity="0"/></radialGradient></defs>
  <rect x="-1000" y="-600" width="3000" height="1400" fill="#d6f0fb"/>
  <g transform="translate(770 190)"><g id="gdSun" class="gdTool"><g id="gdRays" fill="#ffe58a">${[...Array(12)].map((_, i) => `<path d="M0 0L-8-72h16z" transform="rotate(${i * 30})"/>`).join('')}</g>
    <circle r="52" fill="#ffd54a"/><path d="M44-22a52 52 0 0 1-58 72a52 52 0 0 0 58-72z" fill="#f7c331"/><ellipse cx="-20" cy="-22" rx="14" ry="8" fill="#fff3b8" transform="rotate(-30 -20 -22)"/>
    <circle cx="-15" r="5" fill="#7a4a1a"/><circle id="gdEyeR" cx="15" r="5" fill="#7a4a1a"/><path d="M-14 14q14 12 28 0" stroke="#7a4a1a" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="-24" cy="14" r="6" fill="#ffab5e" opacity=".6"/><circle cx="24" cy="14" r="6" fill="#ffab5e" opacity=".6"/></g></g>
  <g id="gdCloud1" class="gdCloud gdTool" fill="#fff"><circle cx="230" cy="160" r="30"/><circle cx="265" cy="145" r="38"/><circle cx="305" cy="162" r="28"/><rect x="230" y="160" width="78" height="30" rx="15"/></g>
  <g id="gdCloud2" class="gdCloud c2 gdTool" fill="#fff" opacity=".9"><circle cx="500" cy="118" r="22"/><circle cx="528" cy="106" r="28"/><circle cx="558" cy="120" r="20"/><rect x="500" y="118" width="60" height="22" rx="11"/></g>
  <g id="gdBow" class="gdNo" opacity="0" fill="none" stroke-width="17">${['#ff7a85', '#ffb05e', '#ffe16b', '#8edb7a', '#7cc8f5', '#b79bf0'].map((c, i) => `<path pathLength="1" stroke-dasharray="1" stroke="${c}" d="M${90 + i * 17} 470A${410 - i * 17} ${352 - i * 17} 0 0 1 ${910 - i * 17} 470"/>`).join('')}</g>
  <path class="gdNo" d="M-1000 400H0Q160 300 330 380T680 360T1000 380H2000V900H-1000z" fill="#bfe6a8"/>
  <path class="gdNo" d="M-1000 440H0Q220 380 460 430T1000 420H2000V900H-1000z" fill="#a5d88d"/>
  ${GDYARD}
  <rect class="gdNo" x="-1000" y="478" width="3000" height="1600" fill="#8cc97a"/><rect class="gdNo" x="-1000" y="478" width="3000" height="10" fill="#a9dc93"/>
  <g fill="#7ab868" class="gdNo"><path d="M160 500l6-16 6 16z"/><path d="M880 520l6-16 6 16z"/><path d="M850 575l6-16 6 16z"/><path d="M150 590l6-16 6 16z"/></g>
  <g id="gdBed" class="gdTool">
    <rect x="258" y="420" width="484" height="158" rx="6" fill="#7fb36a" opacity=".55" transform="translate(10 10)"/>
    <rect x="250" y="400" width="500" height="150" fill="#8b5a3c"/><rect x="250" y="470" width="500" height="80" fill="#74482f"/>
    <g fill="#a87a5a"><ellipse cx="300" cy="450" rx="9" ry="6"/><ellipse cx="660" cy="520" rx="11" ry="7"/><ellipse cx="400" cy="525" rx="7" ry="5"/><ellipse cx="710" cy="440" rx="6" ry="4"/><ellipse cx="590" cy="455" rx="5" ry="4"/></g>
    <g fill="#5f3a25"><ellipse cx="380" cy="470" rx="4" ry="3"/><ellipse cx="620" cy="430" rx="4" ry="3"/><ellipse cx="330" cy="530" rx="5" ry="3"/></g>
    <g class="gdRoots" stroke="#f3e6c8" fill="none" stroke-linecap="round">
      <g transform="translate(405 249) scale(1.583)" stroke-width="2.4"><path class="gdRoot r1" pathLength="1" d="M60 100q-2 18 4 34t-4 30"/><path class="gdRoot r1" pathLength="1" d="M61 112q-14 8-22 22"/><path class="gdRoot r1" pathLength="1" d="M63 118q14 6 20 20"/></g>
      <path class="gdRoot r2" pathLength="1" stroke-width="3.5" d="M498 440q-40 20-70 60"/><path class="gdRoot r2" pathLength="1" stroke-width="3.5" d="M503 450q40 16 62 56"/>
      <path class="gdRoot r3" pathLength="1" stroke-width="3" d="M440 482q-30 10-46 40"/><path class="gdRoot r3" pathLength="1" stroke-width="3" d="M555 492q26 6 40 34"/><path class="gdRoot r3" pathLength="1" stroke-width="3" d="M502 520q6 14-2 24"/>
    </g>
    <g id="gdHoles"></g>
    <g id="gdWorm" class="gdTool"><path d="M640 500q10-14 22 0t22 0t20 0" stroke="#f4a3b4" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="704" cy="500" r="2.2" fill="#5a2a35"/><path d="M640 497q10-12 20-2" stroke="#ffd0da" stroke-width="3" stroke-linecap="round" fill="none"/></g>
    <path d="M250 404q20-10 40-2t40 0t40-2t40 2t40-2t40 2t40-2t40 2t40-2t40 2t40-2t40 2t30-2v14H250z" fill="#a06a48"/>
    <ellipse class="gdWet" cx="500" cy="410" rx="70" ry="10" fill="#5e3a26"/>
    <g transform="translate(500 406)"><g class="gdHole"><ellipse rx="34" ry="11" fill="#4a2c1c"/><path d="M-34 1a34 11 0 0 1 68 0a34 7 0 0 0-68 0z" fill="#2f1b11"/></g></g>
    <g transform="translate(410 408)"><g class="gdMound"><path d="M-40 0Q-34-20 0-20T40 0Z" fill="#a06a48"/><path d="M0-20Q32-20 40 0H14Q16-12 0-20z" fill="#8b5a3c"/><g fill="#74482f"><circle cx="-16" cy="-6" r="3"/><circle cx="8" cy="-11" r="2.5"/></g><path d="M-22-10q10-7 20-8" stroke="#c48a63" stroke-width="3" stroke-linecap="round" fill="none"/></g></g>
    <g transform="translate(500 410)"><g class="gdHump"><path d="M-30 0Q-26-14 0-14T30 0Z" fill="#a06a48"/><path d="M0-14Q24-14 30 0H10Q12-8 0-14z" fill="#8b5a3c"/></g></g>
    <rect x="236" y="380" width="28" height="186" rx="6" fill="#c98d55"/><rect x="236" y="380" width="10" height="186" rx="5" fill="#e0a96d"/>
    <rect x="736" y="380" width="28" height="186" rx="6" fill="#c98d55"/><rect x="736" y="380" width="10" height="186" rx="5" fill="#e0a96d"/>
    <rect x="236" y="544" width="528" height="22" rx="6" fill="#a86f3d"/><rect x="236" y="544" width="528" height="7" rx="3.5" fill="#c98d55"/>
  </g>
  <g id="gdPlant" style="transform-box:view-box;transform-origin:500px 404px"></g>
  <rect id="gdGlow" x="-1000" y="-600" width="3000" height="1400" fill="url(#gdGlowG)" opacity="0" pointer-events="none"/>
  <g id="gdBloom" class="gdNo">${gdBloomSpots()
    .map(
      ([x, y, c, s], i) =>
        `<g transform="translate(${x} ${y}) scale(${s})"><g class="gdBl b${i}"><path d="M0 0v24" stroke="#5fae38" stroke-width="4" stroke-linecap="round"/>${GDFLOWER(c[0], c[1])}</g></g>`
    )
    .join('')}</g>
  <path d="M797 470h8v66l-4 6-4-6z" fill="#c98d55"/><path d="M801 470h4v66l-4 6z" fill="#a86f3d"/><ellipse cx="801" cy="539" rx="16" ry="4" fill="rgba(40,90,40,.35)"/>
  <g class="gdNo" fill="rgba(40,90,40,.35)">${Object.keys(GDSHADE)
    .map(
      k =>
        `<ellipse id="gdSh_${k}" class="gdSh" cx="${GDHOME[k].x}" cy="${GDSHADE[k][0]}" rx="${GDSHADE[k][1]}" ry="9"/>`
    )
    .join('')}</g>
  <g id="gdMine"></g>
  <g id="gdMovers"></g>`;
  // taps in play time
  $('#gdSun').addEventListener('pointerdown', () => {
    ac();
    logTap('sun');
    if (gdOnce('sun')) return gdSunshine();
    $('#gdSun').animate(
      [
        { transform: 'rotate(0) scale(1)' },
        { transform: 'rotate(-12deg) scale(1.12)' },
        { transform: 'rotate(8deg)' },
        { transform: 'none' },
      ],
      { duration: 600 }
    );
    tone(988, 0, 0.1, 'sine', 0.06);
    tone(1319, 0.08, 0.14, 'sine', 0.05);
  });
  ['#gdCloud1', '#gdCloud2'].forEach(id =>
    $(id).addEventListener('pointerdown', () => {
      ac();
      logTap('cloud');
      if (gdOnce('rain')) return gdRain($(id));
      $(id).animate([{ opacity: 0.9 }, { opacity: 0.6 }, { opacity: 0.9 }], { duration: 300 });
      tone(523, 0, 0.1, 'sine', 0.05);
    })
  );
  $('#gdWorm').addEventListener('pointerdown', e => {
    e.stopPropagation();
    ac();
    if (gdLive() && !GD.busy) {
      GPL.on = true;
      logTap('worm');
      return gdWormLeap();
    }
    $('#gdWorm').animate(
      [{ transform: 'none' }, { transform: 'translateY(-10px) scaleX(.9)' }, { transform: 'none' }],
      { duration: 400 }
    );
    sweep(700, 1300, 0.12, 'sine', 0.06);
    logTap('worm');
  });
  $('#gdBed').addEventListener('pointerdown', e => {
    ac();
    const p = gdPt(e);
    logTap('soil');
    if (gdLive() && p.y > 408) {
      GPL.on = true;
      return gdDigAt(p.x, p.y);
    }
    gdDirt(p.x, Math.min(p.y, 404), 6);
    noiseBurst(0.05, 0.06);
  });
}
function gdBloomSpots() {
  const C = [
    ['#ff8fb1', '#e66a91'],
    ['#b98cf0', '#9a6bd8'],
    ['#fff', '#e3e8ef'],
    ['#ffd34d', '#f2b81f'],
    ['#ff9f5a', '#e9803a'],
  ];
  const xs = [290, 330, 370, 410, 590, 630, 670, 710, 160, 200, 800, 850, 180, 830];
  return xs.map((x, i) => [x, i < 8 ? 396 : i < 12 ? 500 : 560, C[i % 5], i < 8 ? 0.9 : 1.1]);
}
// screen point -> scene point
function gdPt(e) {
  const p = gdS.createSVGPoint();
  p.x = e.clientX;
  p.y = e.clientY;
  return p.matrixTransform(gdS.getScreenCTM().inverse());
}

// ---------- movers live in the scene, in scene units ----------
const gdT = p => `translate(${p.x}px,${p.y}px) rotate(${p.r}deg) scale(${p.s})`;
const GDSH0 = 'drop-shadow(3px 5px 0 rgba(60,80,40,.2))',
  GDSH1 = 'drop-shadow(14px 22px 0 rgba(60,80,40,.12))',
  GDSPRING = 'cubic-bezier(.34,1.56,.64,1)';
function gdMk(name, w, cls) {
  const [vb, inner] = Array.isArray(name) ? name : GDA[name],
    v = vb.split(' ').map(Number),
    h = (w * v[3]) / v[2];
  const g = document.createElementNS(GDNS, 'g');
  g.setAttribute('class', 'gdMv ' + (cls || 'tmp'));
  g.innerHTML = `<g class="gdArt"><svg x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" viewBox="${vb}" overflow="visible">${inner}</svg></g>`;
  $('#gdMovers').appendChild(g);
  g.art = g.firstChild;
  return g;
}
function gdShade(m) {
  const k = Object.keys(GDSHADE).find(n => GD.tools[n] === m);
  if (k) $('#gdSh_' + k).style.opacity = Math.hypot(m.p.x - GDHOME[k].x, m.p.y - GDHOME[k].y) < 14 ? 1 : 0;
}
function gdPut(m, p) {
  m.p = { x: 0, y: 0, r: 0, s: 1, ...m.p, ...p };
  gdShade(m);
  m.style.transform = gdT(m.p);
  return m;
}
const gdBg = p => {
  p && p.catch && p.catch(() => {});
  return p;
};
const gdWait = ms => new Promise(r => setTimeout(r, ms / gdSpd()));
const gdGuard = tok => async p => {
  const v = await p;
  if (tok !== GD.tok) throw 'gdstop';
  return v;
};
// garden faster while more than one step is waiting (5-trial games queue two steps per answer)
const gdSpd = () => (GD.to - GD.done > 1 ? 1.7 : 1);
const gdOwn = a =>
  !(window.CSSAnimation && a instanceof CSSAnimation) &&
  !(window.CSSTransition && a instanceof CSSTransition);
(function gdSpeedLoop() {
  requestAnimationFrame(gdSpeedLoop);
  if (!GD.busy) return;
  const v = gdSpd();
  gdW.getAnimations({ subtree: true }).forEach(a => {
    if (gdOwn(a) && a.playbackRate !== v) a.playbackRate = v;
  });
})();
function gdHop(m, to, dur, o) {
  o = o || {};
  dur = dur || 560;
  const a = { ...m.p },
    b = { ...a, ...to },
    d = Math.hypot(b.x - a.x, b.y - a.y),
    arc = o.arc ?? 0.2;
  const mid = {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2 - d * arc,
    r: (a.r + b.r) / 2,
    s: Math.max(a.s, b.s) * (o.lift || 1.12),
  };
  m.p = b;
  gdShade(m);
  m.style.transform = gdT(b);
  $('#gdMovers').appendChild(m);
  if (d > 60 && !o.quiet) noiseBurst(0.16, 0.02);
  m.art.animate([{ filter: GDSH0 }, { filter: GDSH1 }, { filter: GDSH0 }], {
    duration: dur,
    easing: 'ease-in-out',
  });
  const an = m.animate([{ transform: gdT(a) }, { transform: gdT(mid), offset: 0.5 }, { transform: gdT(b) }], {
    duration: dur,
    easing: 'cubic-bezier(.45,0,.55,1)',
  });
  const iv =
    o.trail === false
      ? 0
      : setInterval(() => {
          const t = (an.currentTime || 0) / dur;
          if (!(t > 0 && t < 1)) return;
          const k = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
          gdSpark(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - d * arc * Math.sin(Math.PI * k), 1);
        }, 90);
  return an.finished.finally(() => clearInterval(iv));
}
function gdTo(m, to, dur, ease) {
  const a = { ...m.p },
    b = { ...a, ...to };
  m.p = b;
  gdShade(m);
  m.style.transform = gdT(b);
  return m.animate([{ transform: gdT(a) }, { transform: gdT(b) }], {
    duration: dur || 300,
    easing: ease || GDSPRING,
  }).finished;
}
const gdLand = m =>
  gdBg(
    m.art.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.12,.88)' },
        { transform: 'scale(.96,1.04)' },
        { transform: 'scale(1)' },
      ],
      { duration: 400, easing: 'ease-out' }
    ).finished
  );
const gdWiggle = (el, deg, dur) =>
  el.animate(
    [0, 1, -1, 0.6, -0.3, 0].map(k => ({ transform: `rotate(${k * (deg || 9)}deg)` })),
    { duration: dur || 460, easing: 'ease-in-out' }
  ).finished;
const gdWakeS = () => {
  tone(1320, 0, 0.1, 'sine', 0.045);
  tone(1760, 0.07, 0.12, 'sine', 0.04);
  tone(2200, 0.14, 0.14, 'sine', 0.03);
};
function gdWake(m) {
  gdWakeS();
  gdSpark(m.p.x, m.p.y, 6, 40);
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
const gdPop = (el, from, to, dur) =>
  el.animate(
    [
      { transform: `scale(${from ?? 0})` },
      { transform: `scale(${(to ?? 1) * 1.18})` },
      { transform: `scale(${(to ?? 1) * 0.94})` },
      { transform: `scale(${to ?? 1})` },
    ],
    { duration: dur || 520, easing: 'ease-out', fill: 'forwards' }
  ).finished;
const gdQ = s => gdS.querySelector(s);
const gdDig = () => {
  noiseBurst(0.12, 0.12);
  tone(120, 0, 0.1, 'sine', 0.1, 70);
};

// ---------- particles, drawn in scene units ----------
const gdC = gdFx.getContext('2d'),
  GDP_ = [];
let gdRaf = 0,
  gdLast = 0;
function gdEmit(o) {
  GDP_.push({
    x: o.x,
    y: o.y,
    vx: o.vx || 0,
    vy: o.vy || 0,
    g: o.g || 0,
    l: 0,
    m: o.life || 0.6,
    r: o.r || 4,
    c: o.c,
    star: o.star,
    drop: o.drop,
  });
  if (!gdRaf) gdRaf = requestAnimationFrame(gdLoop);
}
function gdLoop(now) {
  const dt = Math.min(0.05, (now - (gdLast || now)) / 1000);
  gdLast = now;
  const d = devicePixelRatio || 1,
    m = gdS.getScreenCTM(),
    wr = gdW.getBoundingClientRect();
  if (!m || !wr.width) {
    GDP_.length = 0;
    gdRaf = 0;
    gdLast = 0;
    return;
  }
  if (gdFx.width !== Math.round(wr.width * d) || gdFx.height !== Math.round(wr.height * d)) {
    gdFx.width = Math.round(wr.width * d);
    gdFx.height = Math.round(wr.height * d);
  }
  gdC.setTransform(1, 0, 0, 1, 0, 0);
  gdC.clearRect(0, 0, gdFx.width, gdFx.height);
  gdC.setTransform(m.a * d, 0, 0, m.d * d, (m.e - wr.left) * d, (m.f - wr.top) * d);
  for (let i = GDP_.length - 1; i >= 0; i--) {
    const p = GDP_[i];
    p.l += dt;
    if (p.l > p.m) {
      GDP_.splice(i, 1);
      continue;
    }
    const k = p.l / p.m;
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    gdC.globalAlpha = 1 - k * k;
    gdC.fillStyle = p.c;
    gdC.beginPath();
    if (p.star) {
      const s = p.r * (1 - Math.abs(k - 0.5) * 1.4);
      for (let j = 0; j < 8; j++) {
        const rr = j % 2 ? s * 0.35 : s;
        gdC.lineTo(p.x + Math.cos(j * 0.785) * rr, p.y + Math.sin(j * 0.785) * rr);
      }
    } else if (p.drop) gdC.ellipse(p.x, p.y, p.r * 0.7, p.r, 0, 0, 6.28);
    else gdC.arc(p.x, p.y, p.r, 0, 6.28);
    gdC.fill();
  }
  gdC.globalAlpha = 1;
  if (GDP_.length) gdRaf = requestAnimationFrame(gdLoop);
  else {
    gdRaf = 0;
    gdLast = 0;
    gdC.setTransform(1, 0, 0, 1, 0, 0);
    gdC.clearRect(0, 0, gdFx.width, gdFx.height);
  }
}
function gdSpark(x, y, n, spread) {
  for (let i = 0; i < n; i++)
    gdEmit({
      x: x + (Math.random() - 0.5) * (spread || 0),
      y: y + (Math.random() - 0.5) * (spread || 0),
      vx: (Math.random() - 0.5) * 40,
      vy: (Math.random() - 0.5) * 40,
      life: 0.6,
      r: 7,
      c: Math.random() < 0.5 ? '#fff' : '#fffbd0',
      star: 1,
    });
}
function gdDirt(x, y, n) {
  for (let i = 0; i < n; i++)
    gdEmit({
      x,
      y,
      vx: (Math.random() - 0.5) * 260,
      vy: -120 - Math.random() * 200,
      g: 900,
      life: 0.7,
      r: 3 + Math.random() * 3,
      c: ['#a06a48', '#8b5a3c', '#74482f'][i % 3],
    });
}
function gdPetals(x, y, n, c) {
  for (let i = 0; i < n; i++)
    gdEmit({
      x: x + (Math.random() - 0.5) * 16,
      y,
      vx: (Math.random() - 0.5) * 60,
      vy: -30 + Math.random() * 30,
      g: 160,
      life: 1.1,
      r: 4,
      c: c || '#ffd34d',
      drop: 1,
    });
}

// ---------- the tools ----------
function gdTools() {
  const t = GD.tools;
  t.can = gdPut(gdMk('can', 140, 'gdTool'), GDHOME.can);
  t.trowel = gdPut(gdMk('trowel', 110, 'gdTool'), GDHOME.trowel);
  t.packet = gdPut(gdMk(gdPacketArt(GD.veg), 64, 'gdTool'), GDHOME.packet);
  t.basket = gdPut(gdMk(gdBasketArt(GD.veg), 124, 'gdTool'), GDHOME.basket);
  Object.values(t).forEach(m =>
    m.addEventListener('pointerdown', e => {
      e.stopPropagation();
      ac();
      logTap('tool');
      if (gdToolTap(m, e)) return;
      gdBg(gdWiggle(m.art, 12));
      gdWakeS();
    })
  );
}
async function gdHome(g, m, home) {
  await g(gdHop(m, home, 560));
  gdLand(m);
}
async function gdSunBeam(g) {
  const s = $('#gdSun');
  gdBg(
    s.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], {
      duration: 700,
      easing: 'ease-in-out',
    }).finished
  );
  for (let i = 0; i < 5; i++)
    gdAt(i * 90, () =>
      gdEmit({ x: 730 - i * 50, y: 240 + i * 40, vx: -120, vy: 110, life: 0.9, r: 8, c: '#fff3b8', star: 1 })
    );
  tone(784, 0, 0.3, 'sine', 0.06);
  tone(988, 0.12, 0.3, 'sine', 0.05);
  await g(gdWait(600));
}
async function gdWater(g, ms) {
  const can = GD.tools.can;
  await g(gdWake(can));
  await g(gdHop(can, { x: GDP.x - 110, y: GDP.y - 150, r: 0 }, 600));
  await g(gdTo(can, { r: 32 }, 360));
  // spout tip, in scene units: the spout end is (138,22) of the 150x110 drawing, drawn 140 wide
  const a = (32 * Math.PI) / 180,
    k = 140 / 150,
    sx = (138 - 75) * k,
    sy = (22 - 55) * k,
    tx = can.p.x + sx * Math.cos(a) - sy * Math.sin(a),
    ty = can.p.y + sx * Math.sin(a) + sy * Math.cos(a);
  noiseBurst(ms / 1000, 0.03);
  const end = performance.now() + ms / gdSpd();
  await g(
    new Promise(res => {
      const iv = setInterval(() => {
        for (let i = 0; i < 3; i++)
          gdEmit({
            x: tx + (Math.random() - 0.5) * 10,
            y: ty,
            vx: 40 + Math.random() * 40,
            vy: 20 + Math.random() * 30,
            g: 900,
            life: 0.5,
            r: 4,
            c: 'rgba(120,200,255,.9)',
            drop: 1,
          });
        if (performance.now() > end) {
          clearInterval(iv);
          res();
        }
      }, 40);
    })
  );
  for (let i = 0; i < 4; i++) gdAt(i * 120, () => tone(1200 + i * 90, 0, 0.05, 'sine', 0.03));
  await g(gdTo(can, { r: 0 }, 260, 'ease-out'));
  gdBg(gdHome(g, can, GDHOME.can));
}

// ---------- the ten steps ----------
async function sgDig(g) {
  const tr = GD.tools.trowel,
    hole = gdQ('.gdHole'),
    mound = gdQ('.gdMound');
  await g(gdWake(tr));
  await g(gdHop(tr, { x: GDP.x + 6, y: GDP.y - 60, r: 70 }, 620));
  for (let k = 0; k < 2; k++) {
    await g(gdTo(tr, { y: GDP.y - 30, r: 80 }, 160, 'ease-in'));
    gdDig();
    gdDirt(GDP.x, GDP.y, 10);
    hole.animate([{ transform: `scale(${k * 0.6})` }, { transform: `scale(${0.6 + k * 0.4})` }], {
      duration: 220,
      fill: 'forwards',
      easing: GDSPRING,
    });
    await g(gdTo(tr, { x: GDP.x - 40, y: GDP.y - 70, r: 20 }, 240, 'ease-out'));
    gdPop(mound, k * 0.6, 0.6 + k * 0.4, 320);
    tone(500 + k * 120, 0, 0.08, 'sine', 0.05);
    await g(gdTo(tr, { x: GDP.x + 6, y: GDP.y - 60, r: 70 }, 200, 'ease-in-out'));
  }
  await gdHome(g, tr, GDHOME.trowel);
}
async function sgSeed(g) {
  const pk = GD.tools.packet,
    mound = gdQ('.gdMound'),
    hole = gdQ('.gdHole');
  await g(gdWake(pk));
  // tip the packet so its open top points down at the hole, a shake, and one seed slides out
  const PR = -150,
    ar = (PR * Math.PI) / 180,
    dd = 41 - 6,
    ox = dd * Math.sin(ar),
    oy = -dd * Math.cos(ar),
    OP = { x: GDP.x, y: GDP.y - 70 };
  await g(gdHop(pk, { x: OP.x - ox, y: OP.y - oy, r: 0 }, 600));
  await g(gdTo(pk, { r: PR }, 340));
  await g(
    pk.art.animate(
      [0, 1, -1, 1, 0].map(k => ({ transform: `translate(${k * 3}px,${k * 2}px)` })),
      { duration: 260 }
    ).finished
  );
  tone(1400, 0, 0.05, 'sine', 0.04);
  const seed = gdPut(gdMk('seed', 22), { x: OP.x, y: OP.y, r: PR + 90, s: 0.5 });
  await g(gdTo(seed, { y: OP.y + 10, s: 1 }, 160, 'ease-out'));
  await g(gdTo(seed, { y: GDP.y + 2, r: PR + 130 }, 420, 'cubic-bezier(.55,0,1,.45)'));
  sweep(900, 500, 0.1, 'sine', 0.08);
  gdSpark(GDP.x, GDP.y - 10, 5, 20);
  gdBg(gdTo(pk, { r: 0 }, 260, 'ease-out').then(() => gdHome(g, pk, GDHOME.packet)));
  await g(gdWait(300));
  // the mound hops back in and pats the seed down
  await g(
    mound.animate(
      [
        { transform: 'translate(0,0)' },
        { transform: 'translate(45px,-40px)' },
        { transform: 'translate(90px,0) scale(.8)' },
      ],
      { duration: 440, easing: 'ease-in-out', fill: 'forwards' }
    ).finished
  );
  seed.remove();
  gdDig();
  gdDirt(GDP.x, GDP.y, 6);
  hole.animate([{ transform: 'scale(1)' }, { transform: 'scale(0)' }], { duration: 200, fill: 'forwards' });
  await g(
    mound.animate(
      [
        { transform: 'translate(90px,0) scale(.8)' },
        { transform: 'translate(90px,2px) scale(.95,.55)' },
        { transform: 'translate(90px,0) scale(.8)' },
      ],
      { duration: 280, fill: 'forwards' }
    ).finished
  );
}
async function sgWater(g) {
  await gdWater(g, 1300);
  gdQ('.gdWet').animate([{ opacity: 0 }, { opacity: 0.5 }], { duration: 500, fill: 'forwards' });
  await g(gdWait(300));
}
async function sgSprout(g) {
  await gdSunBeam(g);
  const sp = gdQ('.gdSp');
  gdS.querySelectorAll('.gdRoot.r1').forEach((p, i) =>
    p.animate(
      [
        { strokeDashoffset: 1, opacity: 1 },
        { strokeDashoffset: 0, opacity: 1 },
      ],
      { duration: 900, delay: i * 150, easing: 'ease-out', fill: 'forwards' }
    )
  );
  gdQ('.gdHump').animate([{ transform: 'none' }, { transform: 'scale(0)' }], {
    duration: 300,
    fill: 'forwards',
  });
  sweep(420, 900, 0.14, 'sine', 0.12);
  gdDirt(GDP.x, GDP.y, 8);
  await g(
    sp.animate(
      [
        { transform: 'scale(.2,0)' },
        { transform: 'scale(1.05,1.15)' },
        { transform: 'scale(1,.95)' },
        { transform: 'none' },
      ],
      { duration: 700, easing: 'ease-out', fill: 'forwards' }
    ).finished
  );
  gdSpark(GDP.x, GDP.y - 60, 10, 60);
  [784, 988, 1175].forEach((f, i) => tone(f, i * 0.08, 0.25, 'sine', 0.06));
  await g(gdWiggle(sp, 5, 600));
}
async function sgGrow(g, first) {
  if (first) await gdWater(g, 800);
  else await gdSunBeam(g);
  const to = first ? 0.57 : 0,
    from = first ? 1 : 0.57;
  gdS.querySelectorAll(first ? '.gdRoot.r2' : '.gdRoot.r3').forEach((p, i) =>
    p.animate(
      [
        { strokeDashoffset: 1, opacity: 1 },
        { strokeDashoffset: 0, opacity: 1 },
      ],
      { duration: 1000, delay: i * 120, easing: 'ease-out', fill: 'forwards' }
    )
  );
  sweep(300, 600, 0.5, 'sine', 0.05);
  const st = gdQ('.gdStem'),
    rv = gdQ('.gdRV');
  if (rv)
    gdBg(
      rv.animate(
        [{ transform: `scale(${first ? 0 : 0.25})` }, { transform: `scale(${first ? 0.25 : 0.45})` }],
        { duration: 800, easing: GDSPRING, fill: 'forwards' }
      ).finished
    );
  if (st)
    await g(
      st.animate(
        [
          { strokeDashoffset: from, opacity: 1 },
          { strokeDashoffset: to, opacity: 1 },
        ],
        { duration: 800, easing: 'ease-out', fill: 'forwards' }
      ).finished
    );
  else await g(gdWait(500));
  for (const i of first ? [0, 1, 2] : [3, 4, 5]) {
    gdPop(gdQ('.gdLeaf.l' + i), 0, 1, 500);
    tone(660 + i * 60, 0, 0.1, 'sine', 0.06);
    await g(gdWait(220));
  }
  await g(gdWait(300));
  gdSpark(500, first ? 330 : 230, 8, 80);
}
async function sgFlowers(g) {
  // flower stalks grow first (the thin stems in .gdStem after the main one)
  gdS.querySelectorAll('.gdStalk').forEach((p, i) => {
    p.animate(
      [
        { strokeDashoffset: 1, opacity: 1 },
        { strokeDashoffset: 0, opacity: 1 },
      ],
      { duration: 400, fill: 'forwards' }
    );
  });
  for (let i = 0; i < 5; i++) {
    const f = gdQ('.gdFl.f' + i);
    gdBg(
      f.animate(
        [
          { transform: 'scale(0) rotate(-90deg)' },
          { transform: 'scale(1.25) rotate(10deg)' },
          { transform: 'none' },
        ],
        { duration: 520, easing: 'ease-out', fill: 'forwards' }
      ).finished
    );
    gdSpark(GDF[i][0], GDF[i][1], 4, 20);
    tone([523, 587, 659, 784, 880][i], 0, 0.18, 'triangle', 0.06);
    await g(gdWait(260));
  }
  await g(gdWait(400));
}
async function sgBee(g) {
  const bee = gdPut(gdMk('bee', 56), { x: 80, y: 250, r: 0 });
  const buzz = () => {
    for (let k = 0; k < 6; k++) tone(200 + Math.random() * 30, k * 0.05, 0.05, 'sawtooth', 0.012);
  };
  for (let i = 0; i < 5; i++) {
    const [x, y] = GDF[i];
    buzz();
    await g(
      gdHop(bee, { x: x + (i % 2 ? 14 : -14), y: y - 22, r: i % 2 ? -10 : 10 }, i ? 420 : 700, {
        arc: 0.35,
        quiet: true,
      })
    );
    await g(
      bee.art.animate(
        [0, 1, -1, 1, 0].map(k => ({ transform: `translate(${k * 3}px,${-Math.abs(k) * 3}px)` })),
        { duration: 260 }
      ).finished
    );
    for (let k = 0; k < 5; k++)
      gdEmit({
        x: x + (Math.random() - 0.5) * 20,
        y: y - 6,
        vx: (Math.random() - 0.5) * 50,
        vy: -20 - Math.random() * 30,
        g: 60,
        life: 0.7,
        r: 2.5,
        c: '#ffe066',
      });
    tone(880 + i * 60, 0, 0.08, 'sine', 0.05);
    const fl = gdQ('.gdFl.f' + i),
      tm = gdQ('.gdTm.t' + i);
    gdPetals(x, y, 5);
    fl.animate([{ transform: 'none' }, { transform: 'scale(0) rotate(60deg)' }], {
      duration: 500,
      easing: 'ease-in',
      fill: 'forwards',
    });
    gdBg(gdPop(tm, 0, 0.5, 520));
  }
  buzz();
  await g(gdHop(bee, { x: 980, y: 130, r: -10 }, 900, { arc: 0.1, quiet: true }));
  bee.remove();
}
async function sgRipen(g) {
  await gdSunBeam(g);
  for (let i = 0; i < 5; i++) {
    const tm = gdQ('.gdTm.t' + i);
    gdBg(
      tm.animate(
        [
          { transform: 'scale(.5)' },
          { transform: 'scale(1.15)' },
          { transform: 'scale(.95)' },
          { transform: 'none' },
        ],
        { duration: 620, easing: 'ease-out', fill: 'forwards' }
      ).finished
    );
    const v = gdVeg();
    tm.querySelector('.tb').animate([{ fill: v.raw[0] }, { fill: v.mid[0] }, { fill: v.ripe[0] }], {
      duration: 900,
      fill: 'forwards',
    });
    tm.querySelector('.ts').animate([{ fill: v.raw[1] }, { fill: v.mid[1] }, { fill: v.ripe[1] }], {
      duration: 900,
      fill: 'forwards',
    });
    tone([523, 659, 784, 880, 1047][i], 0.1, 0.2, 'sine', 0.06);
    await g(gdWait(220));
  }
  await g(gdWait(700));
  gdSpark(500, 260, 12, 120);
}
async function sgHarvest(g) {
  const bk = GD.tools.basket;
  await g(gdWake(bk));
  for (let i = 0; i < 5; i++) {
    const [x, y] = GDF[i],
      tm = gdQ('.gdTm.t' + i),
      [bx, by] = GDBS[i];
    tm.animate([{ transform: 'none' }, { transform: 'scale(0)' }], { duration: 120, fill: 'forwards' });
    const m = gdMk('seed', 30);
    m.art.innerHTML = `<svg x="-18" y="-18" width="36" height="36" viewBox="-18 -18 36 36" overflow="visible"><g transform="scale(${gdVeg().fs})">${gdRipeArt(gdVeg())}</g></svg>`;
    gdPut(m, { x, y: y + 16, s: 1 });
    sweep(600, 1000, 0.08, 'sine', 0.07);
    await g(
      gdHop(m, { x: bk.p.x + ((bx - 65) * 124) / 130, y: bk.p.y + ((by - 45) * 124) / 130, r: 200 }, 520, {
        arc: 0.5,
        quiet: i > 0,
      })
    );
    m.remove();
    bk.querySelector('.bt' + i).style.opacity = 1;
    noiseBurst(0.04, 0.06);
    tone(392 + i * 60, 0, 0.1, 'sine', 0.07);
    gdLand(bk);
  }
  gdSpark(bk.p.x, bk.p.y - 20, 10, 60);
  [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.08, 0.25, 'sine', 0.06));
}
async function sgSwell(g) {
  const rv = gdQ('.gdRV');
  sweep(220, 150, 0.4, 'sine', 0.1);
  await g(
    rv.animate(
      [
        { transform: 'scale(.45)' },
        { transform: 'scale(.8)' },
        { transform: 'scale(.66)' },
        { transform: 'scale(.7)' },
      ],
      { duration: 700, easing: 'ease-out', fill: 'forwards' }
    ).finished
  );
  for (let k = 0; k < 8; k++)
    gdEmit({
      x: 500 + (Math.random() - 0.5) * 50,
      y: 430 + Math.random() * 60,
      vx: (Math.random() - 0.5) * 60,
      vy: (Math.random() - 0.5) * 60,
      life: 0.7,
      r: 6,
      c: GD.veg === 'carrot' ? '#ffd0a0' : '#ffffff',
      star: 1,
    });
  [392, 523, 659].forEach((f, i) => tone(f, i * 0.1, 0.2, 'triangle', 0.06));
  for (const i of [0, 2, 4]) gdBg(gdWiggle(gdQ('.gdLeaf.l' + i), 6, 500));
  await g(gdWait(500));
}
async function sgWorm(g) {
  const w = $('#gdWorm'),
    X = 'translateX(-96px)';
  // the worm wiggles over to the carrot and loosens the soil around it
  await g(
    w.animate([{ transform: 'none' }, { transform: X }], {
      duration: 1000,
      easing: 'ease-in-out',
      fill: 'forwards',
    }).finished
  );
  for (let k = 0; k < 3; k++) {
    await g(
      w.animate([{ transform: X }, { transform: X + ' translateY(-8px) scaleX(.9)' }, { transform: X }], {
        duration: 300,
      }).finished
    );
    sweep(600, 1100, 0.1, 'sine', 0.06);
    gdDirt(560, 470, 4);
  }
  gdSpark(560, 470, 8, 40);
  await g(
    w.animate([{ transform: X }, { transform: 'none' }], {
      duration: 900,
      easing: 'ease-in-out',
      fill: 'forwards',
    }).finished
  );
}
async function sgBug(g) {
  const b = gdPut(gdMk('bug', 34), { x: 60, y: 200, r: 30 });
  // a ladybug lands on the leek, walks down a leaf, and flies away
  for (let k = 0; k < 6; k++) tone(300 + Math.random() * 30, k * 0.05, 0.05, 'sawtooth', 0.01);
  await g(gdHop(b, { x: 492, y: 236, r: 180 }, 900, { arc: 0.3, quiet: true }));
  noiseBurst(0.03, 0.04);
  await g(gdTo(b, { x: 497, y: 292 }, 1100, 'ease-in-out'));
  await g(
    b.art.animate(
      [0, 1, -1, 0].map(k => ({ transform: `rotate(${k * 12}deg)` })),
      { duration: 400 }
    ).finished
  );
  gdSpark(497, 292, 8, 30);
  [784, 988].forEach((f, i) => tone(f, i * 0.1, 0.15, 'sine', 0.06));
  await g(gdHop(b, { x: 980, y: 160, r: 200 }, 900, { arc: 0.2, quiet: true }));
  b.remove();
}
async function sgBig(g) {
  const rv = gdQ('.gdRV');
  if (GD.veg === 'leek') {
    const tr = GD.tools.trowel;
    await g(gdWake(tr));
    // heap soil up around the leek's stem (this keeps the stem white)
    for (const [x, r] of [
      [430, 60],
      [570, 120],
    ]) {
      await g(gdHop(tr, { x, y: 368, r }, 420, { arc: 0.15 }));
      gdDig();
      gdDirt(500, 404, 8);
      await g(gdTo(tr, { x: x + (x < 500 ? 28 : -28), y: 388 }, 200, 'ease-out'));
    }
    gdPop(gdQ('.gdHill'), 0, 1, 500);
    gdBg(gdHome(g, tr, GDHOME.trowel));
  } else await gdSunBeam(g);
  await g(
    rv.animate(
      [
        { transform: 'scale(.7)' },
        { transform: 'scale(1.12)' },
        { transform: 'scale(.96)' },
        { transform: 'none' },
      ],
      { duration: 700, easing: 'ease-out', fill: 'forwards' }
    ).finished
  );
  gdSpark(500, 440, 10, 60);
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.2, 'sine', 0.06));
}
async function sgPull(g) {
  const bk = GD.tools.basket,
    pl = $('#gdPlant');
  await g(gdWake(bk));
  await g(
    pl.animate(
      [0, 1, -1, 1, -1, 0].map(k => ({ transform: `rotate(${k * 2.5}deg)` })),
      { duration: 500 }
    ).finished
  );
  gdDig();
  gdDirt(500, 404, 14);
  sweep(300, 900, 0.2, 'sine', 0.1);
  gdQ('.gdRoots').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
  await g(
    pl.animate([{ transform: 'none' }, { transform: 'translateY(-170px)' }], {
      duration: 420,
      easing: 'cubic-bezier(.2,1.4,.5,1)',
      fill: 'forwards',
    }).finished
  );
  gdSpark(500, 300, 10, 80);
  tone(1047, 0, 0.15, 'sine', 0.06);
  await g(gdWait(250));
  const dx = bk.p.x - 500,
    dy = bk.p.y - 404;
  await g(
    pl.animate(
      [
        { transform: 'translateY(-170px)' },
        { transform: `translate(${dx / 2}px,${dy / 2 - 260}px) rotate(-40deg) scale(.7)` },
        { transform: `translate(${dx}px,${dy}px) rotate(-75deg) scale(.4)`, opacity: 0.2 },
      ],
      { duration: 700, easing: 'ease-in', fill: 'forwards' }
    ).finished
  );
  bk.querySelector('.bt0').style.opacity = 1;
  noiseBurst(0.05, 0.08);
  gdLand(bk);
  gdSpark(bk.p.x, bk.p.y - 20, 10, 60);
  [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.08, 0.25, 'sine', 0.06));
}
const GDSTEPS = [
  sgDig,
  sgSeed,
  sgWater,
  sgSprout,
  g => sgGrow(g, true),
  g => sgGrow(g, false),
  g => (gdVeg().fruit ? sgFlowers(g) : sgSwell(g)),
  g => (gdVeg().fruit ? sgBee(g) : GD.veg === 'carrot' ? sgWorm(g) : sgBug(g)),
  g => (gdVeg().fruit ? sgRipen(g) : sgBig(g)),
  g => (gdVeg().fruit ? sgHarvest(g) : sgPull(g)),
];

// ---------- weather taps (once per break between trials; otherwise a small wiggle) ----------
function gdOnce(kind) {
  const key = GAME.trialKey() || 'c' + Math.floor(Date.now() / 8000);
  if (GD.once[kind] === key) return false;
  GD.once[kind] = key;
  return true;
}
function gdSunshine() {
  const s = $('#gdSun'),
    glow = $('#gdGlow');
  glow.animate(
    [{ opacity: 0 }, { opacity: 0.85, offset: 0.3 }, { opacity: 0.85, offset: 0.6 }, { opacity: 0 }],
    { duration: 2600, easing: 'ease-in-out' }
  );
  s.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.3)', offset: 0.3 },
      { transform: 'scale(1.3) rotate(20deg)', offset: 0.6 },
      { transform: 'none' },
    ],
    { duration: 2600, easing: 'ease-in-out' }
  );
  $('#gdEyeR').animate(
    [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }],
    { duration: 400, delay: 700 }
  );
  for (let i = 0; i < 16; i++)
    setTimeout(
      () =>
        gdEmit({
          x: 770 - Math.random() * 60,
          y: 200 + Math.random() * 40,
          vx: -140 - Math.random() * 120,
          vy: 90 + Math.random() * 120,
          life: 1.4,
          r: 8,
          c: Math.random() < 0.5 ? '#fff3b8' : '#ffffff',
          star: 1,
        }),
      i * 90
    );
  gdBg(gdWiggle($('#gdPlant'), 2.5, 1200));
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.6, 'sine', 0.05));
  sweep(400, 1200, 1.2, 'sine', 0.03);
}
function gdRain(cl) {
  const r = cl.getBoundingClientRect(),
    m = gdS.getScreenCTM().inverse(),
    pt = (x, y) => {
      const p = gdS.createSVGPoint();
      p.x = x;
      p.y = y;
      return p.matrixTransform(m);
    };
  const a = pt(r.left, r.bottom),
    b = pt(r.right, r.bottom),
    t0 = performance.now();
  cl.animate(
    [
      { fill: '#ffffff' },
      { fill: '#b9c8d8', offset: 0.15 },
      { fill: '#b9c8d8', offset: 0.8 },
      { fill: '#ffffff' },
    ],
    { duration: 2400 }
  );
  const iv = setInterval(() => {
    for (let i = 0; i < 4; i++)
      gdEmit({
        x: a.x + Math.random() * (b.x - a.x),
        y: a.y - 6,
        vx: -20,
        vy: 160,
        g: 700,
        life: 0.9,
        r: 3.5,
        c: 'rgba(110,180,245,.9)',
        drop: 1,
      });
    if (Math.random() < 0.5) noiseBurst(0.03, 0.015);
    if (performance.now() - t0 > 1800) {
      clearInterval(iv);
    }
  }, 45);
  const wet = gdQ('.gdWet'),
    o = +getComputedStyle(wet).opacity;
  wet.animate([{ opacity: o }, { opacity: 0.6, offset: 0.5 }, { opacity: o }], { duration: 2600 });
  gdBg(gdWiggle($('#gdPlant'), 2, 1400));
  [880, 784, 659, 587].forEach((f, i) => tone(f, 0.3 + i * 0.3, 0.12, 'sine', 0.03));
  if (gdLive()) {
    GPL.on = true;
    gdLater(1700, () => gdRainbow(4200));
  }
}

// ================= play time in the garden =================
// Between trials: a tap or a drag on the grass plants flowers, and they stay for the rest of the game. The
// watering can can be carried about and poured, there is treasure to dig up in the soil, the worm leaps,
// the sky sends butterflies, and rain brings a rainbow. Holes and visitors go when the next trial starts.
const GPL = { on: false, watch: 0, n: 0, pid: null, last: null, busy: 0, can: null, timers: [], tok: 0 };
const gdLive = () => theme === 'garden' && GAME.playTime() && !GD.ending;
const gdLater = (ms, fn) =>
  GPL.timers.push(
    setTimeout(() => {
      if (GPL.on) fn();
    }, ms)
  );
const GPL_NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319];
const GPL_COL = [
  ['#ff8fb1', '#e66a91'],
  ['#b98cf0', '#9a6bd8'],
  ['#fff', '#e3e8ef'],
  ['#ffd34d', '#f2b81f'],
  ['#ff9f5a', '#e9803a'],
  ['#7cc8f5', '#4fa9e0'],
];
// called with every correct answer: opens with play time, tidies up when the next trial starts
function gdPlayWatch() {
  const t0 = performance.now();
  clearInterval(GPL.watch);
  GPL.watch = setInterval(() => {
    if (gdLive()) GPL.on = true;
    else if (GPL.on) gdPlayStop();
    else if (performance.now() - t0 > 20000) clearInterval(GPL.watch);
  }, 80);
}
function gdPlayStop() {
  clearInterval(GPL.watch);
  GPL.timers.forEach(clearTimeout);
  const was = GPL.on;
  Object.assign(GPL, { on: false, pid: null, timers: [], busy: 0, can: null });
  GPL.tok++;
  if (!was) return;
  $('#gdHoles').innerHTML = '';
  gdS.querySelectorAll('.gdToy').forEach(e => e.remove());
  // tools go straight back to their places
  for (const k in GD.tools) {
    const m = GD.tools[k];
    m.getAnimations().forEach(a => a.cancel());
    gdPut(m, { r: 0, s: 1, ...GDHOME[k] });
  }
}
// ---------- flowers ----------
function gdPlantFlower(x, y, quiet) {
  const mine = $('#gdMine');
  if (mine.childElementCount >= 60) mine.firstElementChild.remove();
  const c = GPL_COL[GPL.n % 6],
    s = 0.95 + Math.max(0, (y - 480) / 160) * 0.7 + Math.random() * 0.25,
    g = document.createElementNS(GDNS, 'g');
  g.setAttribute('transform', `translate(${x.toFixed(0)} ${(y - 24 * s).toFixed(0)}) scale(${s.toFixed(2)})`);
  g.innerHTML = `<g class="gdMy"><path d="M0 0v24" stroke="#5fae38" stroke-width="4" stroke-linecap="round"/><path d="M0 20Q-12 18-14 8Q-3 9 0 20Z" fill="#6cc04a"/>${GDFLOWER(c[0], c[1])}</g>`;
  mine.appendChild(g);
  g.firstChild.animate(
    [{ transform: 'scale(0) rotate(-100deg)' }, { transform: 'scale(1.3) rotate(10deg)', offset: 0.65 }, { transform: 'none' }],
    { duration: 420, easing: 'ease-out' }
  );
  gdSpark(x, y - 26 * s, 3, 20);
  if (!quiet) {
    tone(GPL_NOTES[GPL.n % 8], 0, 0.22, 'triangle', 0.13);
    tone(GPL_NOTES[GPL.n % 8] * 2, 0.03, 0.12, 'sine', 0.05);
  }
  GPL.n++;
}
const gdOnGrass = p => p.y > 486 && (p.y > 574 || p.x < 232 || p.x > 768);
// a planted flower spins and lets go of a butterfly
function gdFlowerTap(f) {
  f.animate([{ transform: 'none' }, { transform: 'scale(1.5) rotate(180deg)' }, { transform: 'rotate(360deg)' }], {
    duration: 600,
    easing: 'ease-out',
  });
  const r = f.getBoundingClientRect(),
    p = gdPt({ clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.3 });
  gdPetals(p.x, p.y, 6, pick(['#ff8fb1', '#ffd34d', '#b98cf0']));
  gdFlutter(p.x, p.y);
  logTap('flower');
}
// ---------- butterflies ----------
function gdFlutter(x, y) {
  if (gdS.querySelectorAll('.gdToy').length > 12) return;
  const m = gdMk('fly', 46, 'gdToy'),
    d = Math.random() < 0.5 ? -1 : 1,
    keys = [{ transform: `translate(${x}px,${y}px) scale(.2)` }];
  for (let k = 1; k <= 6; k++)
    keys.push({
      transform: `translate(${x + d * k * 75 + Math.sin(k * 2) * 40}px,${y - k * 42 + Math.cos(k * 2.4) * 45}px) rotate(${d * (18 + Math.sin(k) * 14)}deg) scale(${1.1 + 0.1 * (k % 2)})`,
      opacity: k === 6 ? 0 : 1,
    });
  m.animate(keys, { duration: 2600, easing: 'linear', fill: 'both' }).onfinish = () => m.remove();
  [1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.08, 0.14, 'sine', 0.07));
}
// ---------- treasure in the soil ----------
const GPL_FIND = [
  ['bone', '<path d="M14 40L40 14" stroke="#f3e6c8" stroke-width="11" stroke-linecap="round"/><g fill="#fff7e2"><circle cx="9" cy="38" r="8"/><circle cx="17" cy="47" r="8"/><circle cx="37" cy="9" r="8"/><circle cx="46" cy="17" r="8"/></g>'],
  ['coin', '<circle cx="29" cy="31" r="24" fill="#d9981f"/><circle cx="28" cy="28" r="24" fill="#ffd23f"/><circle cx="28" cy="28" r="17" fill="none" stroke="#f0b429" stroke-width="4"/><path d="M28 18l3.5 7 7.5 1-5.5 5 1.5 7.5-7-4-7 4 1.5-7.5-5.5-5 7.5-1z" fill="#f0b429"/>'],
  ['gem', '<path d="M12 8H44L55 24L28 54L1 24Z" fill="#4cc9f0"/><path d="M12 8L20 24L28 8L36 24L44 8M1 24H55M20 24L28 54L36 24" stroke="#d6f6ff" stroke-width="2.5" fill="none"/><path d="M36 24H55L28 54Z" fill="#2fa4d0" opacity=".7"/>'],
  ['key', '<circle cx="16" cy="18" r="13" fill="none" stroke="#ffb020" stroke-width="8"/><path d="M25 27L48 50M40 42l7-7M47 49l6-6" stroke="#ffb020" stroke-width="7" stroke-linecap="round"/>'],
  ['dinosaur', '<path d="M4 46Q6 26 24 26Q30 8 44 8Q56 8 55 18Q54 26 42 25Q44 38 38 46V54H30V46H18V54H10V46Z" fill="#7cd04f"/><circle cx="45" cy="15" r="3" fill="#22283a"/><path d="M10 34l4-7 4 5 4-7 4 4" stroke="#ff9f43" stroke-width="4" fill="none" stroke-linejoin="round"/>'],
  ['crown', '<path d="M4 46L2 14L16 28L28 6L40 28L54 14L52 46Z" fill="#ffd23f"/><path d="M4 38H52V48H4Z" fill="#f0b429"/><circle cx="28" cy="43" r="4" fill="#e63946"/><circle cx="14" cy="43" r="3" fill="#4cc9f0"/><circle cx="42" cy="43" r="3" fill="#43c96a"/>'],
  ['sock', '<path d="M18 4H42V30Q42 36 36 42L24 53Q14 58 8 50Q3 42 12 36L18 30Z" fill="#ff7aa8"/><path d="M18 4H42V12H18ZM18 18H42V24H18Z" fill="#fff"/>'],
];
function gdDigAt(x, y, sure) {
  x = Math.max(286, Math.min(714, x));
  y = Math.max(428, Math.min(526, y));
  const h = document.createElementNS(GDNS, 'g'),
    holes = $('#gdHoles');
  h.innerHTML = `<g transform="translate(${x} ${y})"><g><ellipse rx="25" ry="19" fill="#4a2c1c"/><path d="M-25 1a25 19 0 0 1 50 0a25 14 0 0 0-50 0z" fill="#2f1b11"/></g></g>`;
  if (holes.childElementCount > 14) holes.firstElementChild.remove();
  holes.appendChild(h);
  h.firstChild.firstChild.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1.15)' }, { transform: 'none' }], 260);
  gdDirt(x, y, 10);
  gdDig();
  GPL.digs = (GPL.digs || 0) + 1;
  // every second hole has something in it
  if (!sure && GPL.digs % 2) return;
  GPL.find = ((GPL.find === undefined ? Math.floor(Math.random() * 7) : GPL.find) + 1) % GPL_FIND.length;
  const [name, art] = GPL_FIND[GPL.find],
    m = gdMk(['0 0 56 56', art], 46, 'gdToy');
  m.animate(
    [
      { transform: `translate(${x}px,${y}px) scale(.3)`, easing: 'cubic-bezier(.2,.7,.3,1)' },
      { transform: `translate(${x}px,${y - 190}px) scale(2.5) rotate(380deg)`, offset: 0.38 },
      { transform: `translate(${x}px,${y - 180}px) scale(2.4) rotate(350deg)`, offset: 0.52 },
      { transform: `translate(${x}px,${y - 185}px) scale(2.5) rotate(370deg)`, opacity: 1, offset: 0.78 },
      { transform: `translate(${x}px,${y - 260}px) scale(.2) rotate(540deg)`, opacity: 0 },
    ],
    { duration: 1900, fill: 'both' }
  ).onfinish = () => m.remove();
  sweep(300, 1000, 0.3, 'sine', 0.12);
  [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3 + i * 0.08, 0.3, 'triangle', 0.1));
  gdLater(650, () => gdSpark(x, y - 190, 14, 110));
  logTap('found: ' + name);
}
// ---------- the worm leaps like a dolphin ----------
function gdWormLeap() {
  if (performance.now() < (GPL.wormT || 0)) return;
  GPL.wormT = performance.now() + 1500;
  $('#gdWorm').animate(
    [
      { transform: 'none', easing: 'ease-out' },
      { transform: 'translate(-40px,-190px) rotate(-60deg) scale(1.7)', offset: 0.36 },
      { transform: 'translate(-150px,-235px) rotate(-180deg) scale(2)', offset: 0.52, easing: 'ease-in' },
      { transform: 'translate(-240px,-10px) rotate(-300deg) scale(1.4)', offset: 0.8 },
      { transform: 'translate(-240px,30px) rotate(-360deg) scale(.2)', offset: 0.86 },
      { transform: 'translate(0,20px) scale(.2)', offset: 0.87 },
      { transform: 'none' },
    ],
    { duration: 1450 }
  );
  sweep(500, 1600, 0.45, 'sine', 0.12);
  sweep(1600, 400, 0.4, 'sine', 0.1, 0.55);
  gdDirt(670, 410, 12);
  gdLater(1130, () => {
    gdDirt(432, 410, 14);
    gdDig();
  });
}
// ---------- the watering can ----------
function gdPour(m, k) {
  const a = (m.p.r * Math.PI) / 180,
    q = 140 / 150,
    sx = 63 * q,
    sy = -33 * q,
    tx = m.p.x + sx * Math.cos(a) - sy * Math.sin(a),
    ty = m.p.y + sx * Math.sin(a) + sy * Math.cos(a);
  for (let i = 0; i < 4; i++)
    gdEmit({
      x: tx + (Math.random() - 0.5) * 12,
      y: ty,
      vx: 40 + Math.random() * 50,
      vy: 20 + Math.random() * 40,
      g: 900,
      life: 0.62,
      r: 5,
      c: 'rgba(110,190,255,.95)',
      drop: 1,
    });
  if (k % 5 === 0) noiseBurst(0.16, 0.035);
  const x = tx + 34;
  // water on the plant makes it dance; anywhere, flowers come up in the grass below
  if (Math.abs(x - 500) < 70 && k % 14 === 0) {
    gdBg(gdWiggle($('#gdPlant'), 3, 500));
    gdSpark(500, 330, 5, 90);
  }
  if (k % 6 === 0) {
    const side = x < 226 || x > 774;
    gdPlantFlower(x + (Math.random() - 0.5) * 60, side ? 500 + Math.random() * 150 : 596 + Math.random() * 60);
  }
}
function gdCarry(e) {
  const m = GD.tools.can,
    p = gdPt(e);
  GPL.can = { id: e.pointerId, x: p.x, y: p.y, x0: e.clientX, y0: e.clientY, moved: false, k: 0 };
  try {
    gdS.setPointerCapture(e.pointerId);
  } catch (_) {}
  const step = () => {
    const c = GPL.can;
    if (!GPL.on || !c) return;
    if (c.moved) {
      const q = m.p;
      gdPut(m, { x: q.x + (c.x - 20 - q.x) * 0.3, y: q.y + (Math.min(c.y, 560) - 26 - q.y) * 0.3, r: q.r + (34 - q.r) * 0.18 });
      if (q.r > 22) gdPour(m, ++c.k);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
gdS.addEventListener('pointermove', e => {
  const c = GPL.can;
  if (c && e.pointerId === c.id) {
    const p = gdPt(e);
    c.x = p.x;
    c.y = p.y;
    if (!c.moved && Math.hypot(e.clientX - c.x0, e.clientY - c.y0) > 9) {
      c.moved = true;
      GD.tools.can.getAnimations().forEach(a => a.cancel());
    }
    return;
  }
  if (!GPL.on || e.pointerId !== GPL.pid) return;
  const p = gdPt(e);
  if (gdOnGrass(p) && Math.hypot(p.x - GPL.last.x, p.y - GPL.last.y) > 34) {
    GPL.last = p;
    gdPlantFlower(p.x, p.y);
  }
});
['pointerup', 'pointercancel'].forEach(t =>
  gdS.addEventListener(t, e => {
    if (e.pointerId === GPL.pid) GPL.pid = null;
    const c = GPL.can;
    if (!c || e.pointerId !== c.id) return;
    GPL.can = null;
    if (!GPL.on) return;
    if (c.moved) gdBack('can');
    else gdAlone('can');
  })
);
const gdMine = () => {
  const tok = GPL.tok;
  return async p => {
    const v = await p;
    if (tok !== GPL.tok) throw 'gdstop';
    return v;
  };
};
function gdBack(k) {
  const g = gdMine();
  gdBg(
    (async () => {
      await g(gdTo(GD.tools[k], { r: 0 }, 160));
      await g(gdHop(GD.tools[k], GDHOME[k], 480));
      gdLand(GD.tools[k]);
    })()
  );
}
// a plain tap on a tool: it does its job by itself
function gdAlone(k) {
  if (performance.now() < GPL.busy) return;
  GPL.busy = performance.now() + 2300;
  const g = gdMine(),
    m = GD.tools[k];
  gdBg(
    (async () => {
      await g(gdWake(m));
      if (k === 'can') {
        await g(gdHop(m, { x: 330, y: 250, r: 0 }, 480));
        await g(gdTo(m, { r: 34 }, 200));
        for (let i = 1; i <= 26; i++) {
          gdPut(m, { x: 330 + i * 9 });
          gdPour(m, i);
          await g(new Promise(r => setTimeout(r, 38)));
        }
        gdBack('can');
      } else if (k === 'trowel') {
        const x = 330 + Math.random() * 320,
          y = 450 + Math.random() * 50;
        await g(gdHop(m, { x, y: y - 40, r: 60 }, 480));
        gdDigAt(x, y, true);
        await g(gdTo(m, { y: y - 70, r: 20 }, 220));
        gdBack('trowel');
      } else if (k === 'packet') {
        await g(gdHop(m, { x: 500, y: 520, r: 150 }, 480));
        for (let i = 0; i < 9; i++) {
          gdPut(m, { x: 300 + i * 50, r: 150 + (i % 2 ? 14 : -14) });
          gdPlantFlower(290 + i * 52, 604 + (i % 3) * 22);
          await g(new Promise(r => setTimeout(r, 95)));
        }
        gdBack('packet');
      }
    })()
  );
}
// true if a tap on a tool was used
function gdToolTap(m, e) {
  if (!gdLive() || GD.busy) return false;
  GPL.on = true;
  const k = Object.keys(GD.tools).find(n => GD.tools[n] === m);
  if (k === 'basket') return false;
  if (k === 'can') {
    if (performance.now() < GPL.busy) return true;
    gdCarry(e);
  } else gdAlone(k);
  return true;
}
// the grass and the sky (the bed, the sun, the clouds and the tools have their own taps)
gdS.addEventListener('pointerdown', e => {
  if (!gdLive() || e.target.closest('.gdTool,.gdMv')) return;
  GPL.on = true;
  ac();
  const f = e.target.closest('.gdMy');
  if (f) return gdFlowerTap(f);
  const p = gdPt(e);
  if (gdOnGrass(p)) {
    GPL.pid = e.pointerId;
    GPL.last = p;
    try {
      gdS.setPointerCapture(e.pointerId);
    } catch (_) {}
    gdPlantFlower(p.x, p.y);
    logTap('planting');
  } else if (p.y < 400) {
    gdFlutter(p.x, p.y);
    gdSpark(p.x, p.y, 5, 30);
    logTap('butterfly');
  }
});
// ---------- a rainbow, after rain and at the harvest ----------
function gdRainbow(ms) {
  $('#gdBow').animate([{ opacity: 0 }, { opacity: 0.8, offset: 0.2 }, { opacity: 0.8, offset: 0.75 }, { opacity: 0 }], {
    duration: ms,
  });
  gdS.querySelectorAll('#gdBow path').forEach((p, i) => {
    p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 900, delay: i * 70, fill: 'backwards', easing: 'ease-out' });
    tone(GPL_NOTES[i], i * 0.09, 0.4, 'triangle', 0.08);
  });
}

// ---------- the scene after n steps (reset, channel switch) ----------
function gdClasses(n) {
  for (let k = 1; k <= 10; k++) gdW.classList.toggle('d' + k, k <= n);
}
function gdApply(n) {
  gdBuild();
  gdSetVeg();
  GD.tok++;
  GD.busy = 0;
  GD.timers.forEach(clearTimeout);
  GD.timers = [];
  gdW.getAnimations({ subtree: true }).forEach(a => {
    if (gdOwn(a)) a.cancel();
  });
  gdS.querySelectorAll('.gdMv').forEach(e => e.remove());
  GD.tools = {};
  gdW.classList.remove('bloom');
  GD.done = n;
  gdClasses(n);
  gdTools();
}
function gdRun(to) {
  GD.to = Math.max(GD.to, to);
  if (GD.busy || GD.ending || GD.done >= GD.to) return;
  GD.busy = 1;
  const tok = GD.tok,
    g = gdGuard(tok);
  (async () => {
    try {
      while (GD.done < GD.to && !GD.ending) {
        await GDSTEPS[GD.done](g);
        GD.done++;
        gdClasses(GD.done);
        // hand the finished pieces back to the stylesheet
        gdS.getAnimations({ subtree: true }).forEach(a => {
          if (gdOwn(a) && a.playState === 'finished' && !a.effect.target.closest('.gdMv')) a.cancel();
        });
        await g(gdWait(250));
      }
    } catch (e) {
      if (e !== 'gdstop' && !(e && e.name === 'AbortError')) console.error(e);
    } finally {
      if (tok === GD.tok) GD.busy = 0;
    }
  })();
}
function gardenReward() {
  gdPlayWatch();
  const to = gdTarget();
  whenCardsClear(() => {
    if (to > GD.done) gdRun(to);
    else {
      gdSpark(500, 300, 6, 60);
      tone(988, 0, 0.12, 'sine', 0.07);
    }
  });
}

// ---------- endings ----------
async function gdParty(g) {
  const bk = GD.tools.basket;
  // the flowers come up along the front of the bed, a rainbow opens and the butterflies come to look
  gdRainbow(6200);
  const mine = $('#gdMine');
  for (let k = mine.childElementCount, i = 0; k < 16; k++, i++)
    gdAt(300 + i * 70, () => gdPlantFlower(160 + ((i * 263) % 680), 598 + ((i * 37) % 60), true));
  for (let i = 0; i < 5; i++) gdAt(900 + i * 620, () => gdFlutter(200 + i * 140, 420 - (i % 2) * 90));
  for (let r = 0; r < 4; r++)
    gdAt(1500 + r * 900, () =>
      [...mine.children].forEach((f, i) =>
        f.firstChild.animate(
          [
            { transform: 'none' },
            { transform: `translateY(-16px) rotate(${i % 2 ? 14 : -14}deg) scale(1.15)` },
            { transform: 'none' },
          ],
          { duration: 420, delay: (i % 6) * 50, easing: 'ease-out' }
        )
      )
    );
  await g(gdHop(bk, { x: 640, y: 470, s: 1.25 }, 700, { lift: 1.2 }));
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 5; i++) {
      const t = bk.querySelector('.bt' + i);
      if (t)
        t.animate([{ transform: 'none' }, { transform: 'translateY(-26px)' }, { transform: 'none' }], {
          duration: 300,
          easing: 'ease-out',
        });
      tone([523, 587, 659, 784, 880, 1047, 880, 784, 659, 523][r * 5 + i], 0, 0.16, 'triangle', 0.07);
      await g(gdWait(150));
    }
  $('#gdEyeR').animate(
    [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }],
    { duration: 400 }
  );
  $('#gdSun').animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.2) rotate(15deg)' }, { transform: 'none' }],
    { duration: 800 }
  );
  $('#gdWorm').animate(
    [
      { transform: 'none' },
      { transform: 'translateY(-14px)' },
      { transform: 'none' },
      { transform: 'translateY(-10px)' },
      { transform: 'none' },
    ],
    { duration: 900 }
  );
  sweep(700, 1400, 0.15, 'sine', 0.06, 0.2);
  for (let k = 0; k < 90; k++)
    gdAt(k * 26, () =>
      gdEmit({
        x: 130 + Math.random() * 740,
        y: 80,
        vx: (Math.random() - 0.5) * 60,
        vy: 40 + Math.random() * 60,
        g: 60,
        life: 2.6,
        r: 7,
        c: ['#ff8fb1', '#ffd34d', '#b98cf0', '#7cd04f', '#fff'][k % 5],
        drop: 1,
      })
    );
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2 + i * 0.1, 0.5, 'sine', 0.08));
}
async function gdBloomEnd(g) {
  gdW.classList.add('bloom');
  const spots = gdBloomSpots(),
    order = spots
      .map((s, i) => [Math.abs(s[0] - 500), i])
      .sort((a, b) => a[0] - b[0])
      .map(x => x[1]);
  order.forEach((i, k) =>
    gdAt(k * 110, () => {
      gdBg(
        gdQ('.gdBl.b' + i).animate(
          [{ transform: 'scale(0) rotate(-120deg)' }, { transform: 'scale(1.25)' }, { transform: 'none' }],
          { duration: 500, easing: 'ease-out' }
        ).finished
      );
      gdSpark(spots[i][0], spots[i][1], 3, 16);
      tone(523 * Math.pow(2, [0, 2, 4, 7, 9][k % 5] / 12) * (k > 9 ? 2 : 1), 0, 0.2, 'triangle', 0.05);
    })
  );
  const f1 = gdPut(gdMk('fly', 50), { x: 60, y: 330, r: 10 }),
    f2 = gdPut(gdMk('fly', 42), { x: 960, y: 250, r: -10 });
  await g(gdWait(500));
  gdBg(
    (async () => {
      for (const [x, y] of [
        [300, 260],
        [420, 330],
        [600, 220],
        [760, 300],
        [980, 160],
      ]) {
        await g(gdHop(f1, { x, y }, 700, { arc: 0.3, quiet: true }));
      }
    })()
  );
  for (const [x, y] of [
    [700, 180],
    [540, 280],
    [380, 200],
    [200, 280],
    [20, 140],
  ])
    await g(gdHop(f2, { x, y }, 700, { arc: 0.3, quiet: true }));
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.4, 'sine', 0.07));
}
// The last answer can leave steps still growing (with 5 trials each answer is two steps).
// Let them play out in full first; the end screen waits for both.
function gardenFinish(perfect, mode) {
  const to = Math.max(GD.to, gdTarget());
  if (GD.done >= to && !GD.busy) return gdEnding(perfect, mode);
  GD.final = true;
  const gen = GD.gen;
  return new Promise(res => {
    const tick = () => {
      if (gen !== GD.gen) return res(0);
      if (!GD.busy && GD.done < GD.to) gdRun(GD.to);
      if (!GD.busy && GD.done >= GD.to) {
        GD.final = false;
        return res(gdEnding(perfect, mode) + 300);
      }
      setTimeout(tick, 120);
    };
    gdRun(to);
    setTimeout(tick, 120);
  });
}
function gdEnding(perfect, mode) {
  GD.ending = true;
  gdPlayStop();
  if (!perfect) {
    const t = GD.tools;
    Object.values(t).forEach((m, i) => gdAt(i * 120, () => gdBg(gdWiggle(m.art, 14, 600))));
    gdBg(gdWiggle($('#gdPlant'), 3, 700));
    [659, 784, 988].forEach((f, i) => tone(f, i * 0.12, 0.15, 'sine', 0.08));
    return 900;
  }
  app.classList.add('biting');
  gdApply(10);
  const g = gdGuard(GD.tok);
  gdAt(200, () => {
    gdSpark(500, 260, 12, 140);
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.5, 'sine', 0.08));
  });
  gdBg(gdWait(700).then(() => (mode === 'bloom' ? gdBloomEnd(g) : gdParty(g))));
  return mode === 'bloom' ? 6200 : 6600;
}
function gardenReset() {
  gdPlayStop();
  gdBuild();
  $('#gdMine').innerHTML = '';
  const opts = Object.keys(GDVEG).filter(v => v !== GD.veg);
  GD.veg = opts[Math.floor(Math.random() * opts.length)];
  GD.gen++;
  GD.final = false;
  GD.ending = false;
  GD.to = 0;
  gdApply(0);
}
function gardenSync() {
  if (GD.ending || GD.final) return;
  const n = gdTarget();
  gdApply(n);
  GD.to = n;
}

// ---------- music: a light, sunny garden tune (soft marimba, warm pad, the odd bird) ----------
function playGarden() {
  const bus = musicBus(0.64);
  if (!bus) return () => {};
  const a = bus.a,
    out = bus.out,
    lp = a.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 3200;
  lp.connect(out);
  const dl = a.createDelay(1),
    fb = a.createGain(),
    wet = a.createGain();
  dl.delayTime.value = 0.33;
  fb.gain.value = 0.28;
  wet.gain.value = 0.2;
  dl.connect(fb);
  fb.connect(dl);
  dl.connect(wet);
  wet.connect(lp);
  const mar = (m, t, vol) => {
    const f = midi(m);
    [
      [1, vol],
      [4, vol * 0.12],
    ].forEach(([h, v]) => {
      const o = a.createOscillator(),
        g = a.createGain();
      o.type = 'sine';
      o.frequency.value = f * h;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (h > 1 ? 0.12 : 0.6));
      o.connect(g);
      g.connect(lp);
      if (h === 1) g.connect(dl);
      o.start(t);
      o.stop(t + 0.7);
    });
  };
  const pad = (m, t, d, vol) => {
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = 'triangle';
    o.frequency.value = midi(m);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.4);
    g.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(lp);
    o.start(t);
    o.stop(t + d + 0.05);
  };
  const bird = t => {
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = 'sine';
    const f0 = 2400 + Math.random() * 900;
    for (let k = 0; k < 3; k++) {
      o.frequency.setValueAtTime(f0, t + k * 0.11);
      o.frequency.exponentialRampToValueAtTime(f0 * 1.35, t + k * 0.11 + 0.06);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.025, t + 0.02);
    g.gain.setValueAtTime(0.025, t + 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + 0.34);
    o.connect(g);
    g.connect(lp);
    o.start(t);
    o.stop(t + 0.4);
  };
  const CH = [
    [48, 55, 64],
    [45, 52, 60],
    [41, 48, 57],
    [43, 50, 59],
  ]; // C  Am  F  G
  const PAT = [0, 2, 1, 2, 0, 2, 1, 2]; // marimba arpeggio, eighth notes
  const MEL = [
    [72, 74, 76, 79],
    [76, 74, 72, 69],
    [72, 69, 67, 69],
    [71, 72, 74, null],
  ];
  const beat = 60 / 92,
    bar = beat * 4;
  let t0 = a.currentTime + 0.25,
    n = 0,
    alive = true;
  const doBar = (i, t) => {
    const c = CH[i % 4];
    c.forEach(m => pad(m, t, bar * 0.98, 0.018));
    PAT.forEach((k, j) => mar(c[k] + 12, t + (j * beat) / 2, 0.05));
    if (i >= 4) {
      const mel = MEL[i % 4];
      mel.forEach((m, j) => {
        if (m) mar(m, t + j * beat, 0.06);
      });
    }
    if (Math.random() < 0.35) bird(t + Math.random() * bar);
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

registerChannel('garden', {
  name: 'Garden',
  thumb: `<rect width="160" height="100" fill="#d6f0fb"/><circle cx="134" cy="20" r="11" fill="#ffd54a"/><path d="M0 70Q50 54 90 66T160 62V100H0z" fill="#a5d88d"/><rect y="80" width="160" height="20" fill="#8cc97a"/>
    <rect x="30" y="66" width="100" height="26" fill="#8b5a3c"/><rect x="30" y="78" width="100" height="14" fill="#74482f"/><rect x="27" y="62" width="6" height="32" rx="2" fill="#c98d55"/><rect x="127" y="62" width="6" height="32" rx="2" fill="#c98d55"/>
    <path d="M80 66V28" stroke="#6cc04a" stroke-width="3" stroke-linecap="round"/><g fill="#7cd04f"><ellipse cx="70" cy="52" rx="10" ry="4"/><ellipse cx="90" cy="44" rx="10" ry="4"/><ellipse cx="71" cy="36" rx="8" ry="3.5"/></g>
    <g fill="#ef4b3f"><circle cx="72" cy="46" r="5"/><circle cx="89" cy="51" r="5"/><circle cx="84" cy="32" r="4.5"/></g><path d="M80 70q-6 6-10 12M80 70q6 6 9 12" stroke="#f3e6c8" stroke-width="1.5" fill="none"/>
    <path d="M104 86q4-5 8 0t8 0" stroke="#f4a3b4" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  label: 'Garden cam 9',
  lead: 'Listen carefully and help the garden grow!',
  get win() {
    return gdVeg().win;
  },
  soso: 'Nice gardening!',
  again: 'Garden again',
  endings: [
    ['plain', 'Harvest party'],
    ['bloom', 'Flower burst'],
  ],
  init() {
    gdBuild();
    gdSetVeg();
    gdClasses(0);
  },
  reset() {
    gardenReset();
  },
  sync() {
    gardenSync();
  },
  idle() {
    gardenSync();
  },
  reward() {
    gardenReward();
  },
  music() {
    return playGarden();
  },
  pickEnding(perfect) {
    if (!perfect) return '';
    return Math.random() < 0.2 ? 'bloom' : 'plain';
  },
  finish(perfect, mode) {
    return gardenFinish(perfect, mode);
  },
});
window.__garden = {
  GD,
  veg: v => {
    GD.veg = v;
    gdApply(GD.done);
  },
  run: gdRun,
  apply: gdApply,
  finish: gardenFinish,
}; // for tests
