// ================= garden channel: the magic garden =================
// Side view of a raised bed, cut away so the soil, roots and a worm show. Nobody gardens: the tools
// come alive (trowel digs, seed packet sows, watering can waters), the sun shines, a bee pollinates.
// Ten steps grow a tomato plant from seed to harvest; each first-try correct answer does
// round(10*good/n) of them, so a perfect game always reaches the harvest.
// The yard and the bed stand still, so they are drawn once in their own layer (#gdBack, in scene.html, with the
// colours). #gdScene on top holds only what moves. Both share one viewBox: see GDVIEW.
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
  trowel: { x: 294, y: 352, r: 84 }, // stuck in the soil
  packet: { x: 692, y: 344, r: 4 }, // on its stake, in the soil
  can: { x: 158, y: 534, r: 0 },
  basket: { x: 846, y: 540, r: 0 },
};
// the tools' widths in the scene
const GDW = { can: 188, trowel: 150, packet: 76, basket: 164 };
// the shadows of the things that stand on the grass: below the middle, and half-width. They fade while it is away.
const GDSHADE = { can: [62, 78], basket: [54, 80] };
// a wide screen looks at the bed with a tool on either side; a phone held upright comes closer, with the tools
// in front of the bed. box: x, y, width, height. sun and clouds: where they hang (clouds: how far they are moved).
const GDVIEW = {
  wide: { box: [72, 128, 856, 530], sun: [780, 214], clouds: [[24, 26], [92, 52]], can: [158, 534], basket: [846, 540] },
  tall: { box: [220, -190, 560, 1061], sun: [668, 0], clouds: [[60, -6], [60, 76]], can: [340, 672], basket: [664, 676] },
};
const GDBS = [
  [40, 36],
  [65, 30],
  [90, 36],
  [52, 46],
  [78, 46],
]; // tomato spots in the basket drawing

// ---------- art ----------
// Drawn with the colours in scene.html (gdg...) and the ones gdBuild() adds.
const GDBASKET_B =
  '<path d="M20 44Q65-22 110 44" stroke="#8f5a2e" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M20 43Q65-22 110 43" stroke="#d9a05e" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="7 3"/><ellipse cx="65" cy="44" rx="52" ry="12" fill="#6b3f20"/>';
const GDBASKET_F =
  '<path d="M13 44Q65 62 117 44L107 80Q104 88 96 88H34Q26 88 23 80Z" fill="#b97a3f"/>' +
  [0, 1, 2, 3]
    .map(j => {
      const y = 57 + j * 9;
      return `<g fill="${j % 2 ? '#e3b06c' : '#d99e57'}">${[...Array(9)].map((_, i) => `<rect x="${17 + j * 2.4 + i * (10.6 - j * 0.5) + (j % 2 ? 3 : 0)}" y="${y - Math.sin(((i + 0.5) / 9) * 3.14) * -4 - 6}" width="8.6" height="7.2" rx="2.5"/>`).join('')}</g>`;
    })
    .join('') +
  '<path d="M92 50Q106 48 117 44L107 80Q104 88 96 88H88Q98 70 92 50Z" fill="#7d4a22" opacity=".3"/><path d="M11 43Q65 63 119 43" stroke="#8f5a2e" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M11 42Q65 62 119 42" stroke="#f0c486" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="8 3.5"/>';
const GDPKT =
  '<rect x="4" y="4" width="62" height="83" rx="5" fill="#d9b77e"/><rect x="4" y="3" width="62" height="82" rx="5" fill="#fff6df"/><path d="M58 3h3q5 0 5 5v72q0 5-5 5h-3Z" fill="#ecd9ae"/><path d="M4 21V8q0-5 5-5h52q5 0 5 5V21Z" fill="#ff8f6b"/><path d="M58 3h3q5 0 5 5V21H58Z" fill="#e06f4c"/><path d="M4 21h62" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/><path d="M9 4.500l4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4" stroke="#fff6df" stroke-width="2.2" fill="none" stroke-linejoin="round"/><path d="M9 14H40" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/>';
const GDA = {
  trowel: [
    '0 0 130 60',
    '<path d="M44 26H66V34H44Z" fill="#8fa0b3"/><path d="M44 26H66V29H44Z" fill="#e4ebf1"/><path d="M60 14Q84-2 108 9Q129 18 129 30T108 51Q84 62 60 46Q66 30 60 14Z" fill="#8fa0b3"/><path d="M60 14Q84-2 108 9Q129 18 129 29T108 49Q84 59 61 43Q66 30 60 14Z" fill="#d3dde6"/><path d="M60 14Q84-2 108 9Q129 18 129 29Q96 24 65 28Q65 20 60 14Z" fill="#f4f8fb"/><path d="M68 30Q94 26 118 30" stroke="#a9b8c8" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M74 13Q92 6 108 15" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M50 20Q42 16 32 18Q3 14 2 30T32 42Q42 44 50 40Z" fill="#12807a"/><path d="M50 20Q42 16 32 18Q3 14 2 29Q5 36 31 35Q42 37 50 34Z" fill="#22b3a6"/><path d="M14 22Q28 19 42 22" stroke="#a6f0e4" stroke-width="4" stroke-linecap="round" fill="none"/><rect x="45" y="17" width="7" height="26" rx="2.5" fill="#ffd23f"/><circle cx="10" cy="29" r="3" fill="#0b5a55"/>',
  ],
  packet: ['0 0 70 90', '' + GDPKT + ''],
  bug: [
    '0 0 40 40',
    '<path d="M16 5L11 0M24 5L29 0" stroke="#222" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="9" r="7.5" fill="#26262e"/><circle cx="16.5" cy="6.5" r="2.2" fill="#fff"/><circle cx="23.5" cy="6.5" r="2.2" fill="#fff"/><circle cx="20" cy="24" r="15" fill="#a81f28"/><circle cx="20" cy="23" r="15" fill="#ec3f47"/><path d="M20 8.500v29.5" stroke="#26262e" stroke-width="2"/><g fill="#26262e"><circle cx="13" cy="17" r="3.2"/><circle cx="27" cy="17" r="3.2"/><circle cx="11.5" cy="28" r="2.8"/><circle cx="28.5" cy="28" r="2.8"/></g><ellipse cx="12" cy="13" rx="4" ry="2" fill="#fff" opacity=".6" transform="rotate(-35 12 13)"/>',
  ],
  can: [
    '0 0 150 110',
    '<path d="M36 44Q4 40 6 66Q8 86 34 84" stroke="#2f67b8" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M36 42Q6 39 8 64" stroke="#7fb4f5" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M92 88L88 66L128 26L138 34Z" fill="#2f67b8"/><path d="M88 74L87 64L128 25L133 29Z" fill="#6aa5f0"/><g transform="rotate(42 137 23)"><path d="M126 34L122 16H152L148 34Z" fill="#2f67b8"/><ellipse cx="137" cy="16" rx="16" ry="5.5" fill="#ffd23f"/><g fill="#b98414"><circle cx="129" cy="16" r="1.4"/><circle cx="134" cy="14.5" r="1.4"/><circle cx="140" cy="14.5" r="1.4"/><circle cx="145" cy="16" r="1.4"/><circle cx="137" cy="17.8" r="1.4"/></g></g><path d="M42 38Q66-4 90 38" stroke="#2f67b8" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M43 35Q66-3 87 32" stroke="#8fc0f8" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M30 42H102L106 94Q106 106 94 106H38Q26 106 26 94Z" fill="url(#gdgCan)"/><path d="M27 82H105L106 94Q106 106 94 106H38Q26 106 26 94Z" fill="#1f4f96" opacity=".32"/><ellipse cx="66" cy="42" rx="37" ry="8" fill="#2f67b8"/><ellipse cx="66" cy="43" rx="31" ry="5" fill="#1c3f78"/><path d="M29 42a37 8 0 0 0 74 0" fill="none" stroke="#a9d0fb" stroke-width="3"/><path d="M38 56Q35 74 36 88" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".6"/><g transform="translate(70 74)"><g fill="#fff">' +
      [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cy="-11" rx="4.6" ry="8" transform="rotate(${a})"/>`).join('') +
      '</g><circle r="6" fill="#ffd23f"/><circle cx="-1.5" cy="-1.5" r="2.2" fill="#fff" opacity=".6"/></g>',
  ],
  seed: [
    '0 0 20 14',
    '<path d="M2 7Q5 1 11 1T18.5 7Q15 13 10 13T2 7Z" fill="#c9a566"/><path d="M2 7Q5 1 11 1T18.5 6Q14 10 9 10T2 7Z" fill="#f8e6bd"/><ellipse cx="8" cy="4.5" rx="3" ry="1.4" fill="#fff"/>',
  ],
  bee: [
    '0 0 70 56',
    '<path class="gdWing" d="M34 20Q14 14 20 1Q34-5 38 18Z" fill="#fff" opacity=".88"/><path class="gdWing" d="M38 19Q36 0 50 1Q58 9 42 20Z" fill="#dff2ff" opacity=".92"/><path d="M13 33l-10 3 10 3z" fill="#3b2614"/><ellipse cx="33" cy="35" rx="23" ry="17" fill="#d9951a"/><ellipse cx="33" cy="33" rx="22.5" ry="16" fill="#ffd23f"/><path d="M22 20.500q-5 14 0 28q4 2 8 2.500q-5-16 0-33q-4 .5-8 2.500zM37 17q4 16 0 34q5-.5 9-3q4-14 0-28q-4-2.5-9-3z" fill="#4a2f17"/><ellipse cx="27" cy="23" rx="7" ry="3" fill="#fff" opacity=".55"/><circle cx="54" cy="32" r="11" fill="#4a2f17"/><circle cx="53" cy="30" r="10" fill="#6b4524"/><circle cx="57" cy="29" r="3.6" fill="#fff"/><circle cx="58" cy="29.5" r="2" fill="#22283a"/><path d="M53 37q4 3 8 0" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="50" cy="35" r="2.3" fill="#ff9c8a" opacity=".8"/><path d="M55 22q2-10 9-12M50 21q-1-9 5-13" stroke="#4a2f17" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="65" cy="10" r="2.5" fill="#4a2f17"/><circle cx="56" cy="7.5" r="2.5" fill="#4a2f17"/>',
  ],
  fly: [
    '0 0 60 50',
    '<g class="gdWing"><path d="M29 24Q22-2 4 3Q-4 12 6 24Q14 30 29 25Z" fill="#ff7aa8"/><path d="M29 25Q12 26 9 36Q12 48 21 45Q29 38 30 27Z" fill="#b07cf0"/><circle cx="13" cy="13" r="5" fill="#ffd9e6"/><circle cx="18" cy="37" r="3.5" fill="#e6d2ff"/></g><g class="gdWing"><path d="M31 24Q38-2 56 3Q64 12 54 24Q46 30 31 25Z" fill="#ff98bd"/><path d="M31 25Q48 26 51 36Q48 48 39 45Q31 38 30 27Z" fill="#c59af7"/><circle cx="47" cy="13" r="5" fill="#ffe6ef"/><circle cx="42" cy="37" r="3.5" fill="#f0e3ff"/></g><path d="M30 13q-4-8-9-10M30 13q4-8 9-10" stroke="#4a2f17" stroke-width="1.8" fill="none" stroke-linecap="round"/><rect x="27" y="12" width="6" height="30" rx="3" fill="#4a2f17"/>',
  ],
  basket: ['0 0 130 90', GDBASKET_B + GDBASKET_F],
};

// leaves reach left from (0,0), about 80 long: a lobed one for the tomato, a pointed one for the peppers
const GDLEAF_T =
  '<path d="M0 0C-6-14-14-20-22-15C-22-31-37-36-43-24C-49-36-62-35-64-22C-74-26-84-18-88-6C-78-4-73 5-64 3C-62 14-49 16-43 7C-37 18-24 17-21 7C-13 10-4 7 0 0Z" fill="url(#gdgLeaf)"/><path d="M0 0C-26-7-58-12-88-6C-78-4-73 5-64 3C-62 14-49 16-43 7C-37 18-24 17-21 7C-13 10-4 7 0 0Z" fill="#2f7a38" opacity=".35"/><path d="M-2-1C-28-8-56-12-80-8M-22-6L-28-20M-43-9.500L-50-24M-24-5L-28 8M-45-9L-52 5" stroke="#c9ee92" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".85"/>';
const GDLEAF_P =
  '<path d="M0 0C-16-28-52-32-90-10C-60 18-24 18 0 0Z" fill="url(#gdgLeaf)"/><path d="M0 0C-28-6-58-12-90-10C-60 18-24 18 0 0Z" fill="#2f7a38" opacity=".35"/><path d="M-3-1C-28-7-56-11-80-10M-24-6L-34-18M-42-9L-52-20M-26-5L-38 6M-46-8L-58 1" stroke="#c9ee92" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".85"/>';
// fruit: .tb is the colour that ripens; the shading on top stays the same
const GDCAL =
  '<path d="M-8-10Q0-17 8-10Q4-5 0-7Q-4-5-8-10Z" fill="#4c9a3a"/><path d="M0-12q-1-7 4-11" stroke="#4c9a3a" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M-5-11Q0-14 4-12" stroke="#a6dc78" stroke-width="1.8" stroke-linecap="round" fill="none"/>';
const gdBody = (d, shine) => `<path d="${d}" class="tb"/><path d="${d}" fill="url(#gdgRound)"/>${shine}`;
const GDJAL =
  gdBody(
    'M-9-10Q-13 14-7 28Q0 38 7 28Q13 14 9-10Q0-15-9-10Z',
    '<path d="M-5-3Q-7 9-4 20" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".6"/>'
  ) + GDCAL;
const GDCAY =
  gdBody(
    'M-6-10Q-9 10-5 28Q1 44 13 47Q5 34 5 20Q7 4 6-10Q0-13-6-10Z',
    '<path d="M-3-4Q-5 9-2 22" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".6"/>'
  ) + GDCAL;
// carrot root (top at the soil line, grows down), a carrot frond (grows up), leek shaft, leek leaf, the soil hill for leeks
const GDCAR =
  '<path d="M-26-4Q-30 38-7 146Q0 162 6 148Q30 40 26-4Q0-16-26-4Z" fill="url(#gdgCarrot)"/><path d="M12-10Q34 8 22 62Q14 112 5 150Q14 60 12-10Z" fill="#b5500f" opacity=".35"/><g stroke="#c9620f" stroke-width="3" stroke-linecap="round" fill="none"><path d="M-23 22q7 3 13 1M12 40q6 1 10-2M-17 64q6 3 10 1M6 88q5 1 8-1M-10 108q4 2 8 0"/></g><path d="M-16 4Q-18 42-9 90" stroke="#ffc88a" stroke-width="5.5" stroke-linecap="round" fill="none"/><ellipse cy="-6" rx="17" ry="5" fill="#c9620f" opacity=".5"/>';
const GDFROND =
  '<path d="M0 0Q4-46 0-96" stroke="#4c9a3f" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
  [28, 42, 55, 67, 78, 88]
    .map((y, i) => {
      const k = 1.15 - i * 0.12,
        lf = '<path d="M0 0Q-3-9-12-10Q-14-18-22-14Q-27-19-31-11Q-24-8-21-4Q-12 4 0 0Z"/>';
      return `<g transform="translate(1 ${-y}) scale(${k})" fill="${i % 2 ? '#4fa446' : '#6cbd50'}">${lf}</g><g transform="translate(1 ${-y - 4}) scale(${-k} ${k})" fill="${i % 2 ? '#6cbd50' : '#4fa446'}">${lf}</g>`;
    })
    .join('') +
  '<path d="M0-90Q-9-98-5-108Q0-116 5-108Q9-98 0-90Z" fill="#8ed463"/>';
const GDLEEKS =
  '<path d="M-15-48Q-16 40-15 84Q-14 100 0 100T15 84Q16 40 15-48Z" fill="url(#gdgLeek)"/><path d="M4-48Q6 40 3 99Q14 98 15 84Q16 40 15-48Z" fill="#8fae7a" opacity=".35"/><path d="M-9-36Q-10 30-9 82" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M0-40Q1 20 0 90M8-40Q9 20 8 88" stroke="#c9d8b0" stroke-width="1.8" fill="none"/><g stroke="#f3e6c8" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M-9 97q-5 14-15 19M-3 100q-1 12-5 22M4 100q2 12 1 20M9 96q6 13 15 17"/></g>';
const GDLEEKL =
  '<path d="M-10 0Q-15-88-5-164Q2-180 13-166Q18-158 15-150Q4-88 10 0Z" fill="url(#gdgLeekL)"/><path d="M2 0Q-3-88 5-172Q11-172 13-166Q18-158 15-150Q4-88 10 0Z" fill="#2f7d58" opacity=".4"/><path d="M-5-16Q-9-88 0-150" stroke="#c0eccb" stroke-width="3" fill="none" stroke-linecap="round"/>';
const GDHILL =
  '<path d="M-112 12Q-84 2-62-14Q-34-34 0-35T62-14Q84 2 112 12Z" fill="#a3694a"/><path d="M-70-8Q-40-28-20-30M28-30Q52-22 70-8" stroke="#cf9a74" stroke-width="3.5" stroke-linecap="round" fill="none"/><g fill="#7d4b32"><circle cx="-52" cy="-6" r="3"/><circle cx="40" cy="-14" r="2.5"/><circle cx="-30" cy="-16" r="2"/><circle cx="66" cy="0" r="2.5"/></g>';
const GDPET = 'M0 0C-11-5-13-18-4-22Q0-20 4-22C13-18 11-5 0 0Z';
const GDFLOWER = (c1, c2) =>
  `<g fill="${c2}" transform="translate(.6 1.4)">${[0, 72, 144, 216, 288].map(a => `<path d="${GDPET}" transform="rotate(${a})"/>`).join('')}</g><g fill="${c1}">${[0, 72, 144, 216, 288].map(a => `<path d="${GDPET}" transform="rotate(${a})"/>`).join('')}</g><g stroke="${c2}" stroke-width="1.5" stroke-linecap="round">${[0, 72, 144, 216, 288].map(a => `<path d="M0-7V-14" transform="rotate(${a})"/>`).join('')}</g><circle r="6" fill="#e58a1c"/><circle cy="-.6" r="5" fill="#ffc83d"/><circle cx="-1.6" cy="-2.2" r="1.7" fill="#fff2b8"/>`;
const GDTOM =
  gdBody(
    'M0-13Q7-17 12-10Q18-3 15 6Q11 15 0 15T-15 6Q-18-3-12-10Q-7-17 0-13Z',
    '<ellipse cx="-7" cy="-5" rx="4.5" ry="3" fill="#fff" opacity=".65" transform="rotate(-38 -7 -5)"/>'
  ) +
  '<path d="M0-12q0-6 3-9" stroke="#4c9a3a" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="M0-13Q-5-17-12-13Q-7-10-5-9Q-8-5-7-1Q-2-4 0-8Q2-4 7-1Q8-5 5-9Q8-10 12-13Q5-17 0-13Z" fill="#4c9a3a"/><path d="M-9-13Q-4-14 0-11" stroke="#a6dc78" stroke-width="1.5" stroke-linecap="round" fill="none"/>';

const GDVEG = {
  tomato: {
    fruit: 1,
    leaf: GDLEAF_T,
    flower: ['#ffdc4a', '#eaa81c'],
    raw: ['#a9d957', '#6fae38'],
    mid: ['#ffb13b', '#e9893a'],
    ripe: ['#f2493b', '#c9342a'],
    fs: 1.32,
    win: 'Tomatoes! What a harvest!',
  },
  jalapeno: {
    fruit: 1,
    leaf: GDLEAF_P,
    flower: ['#ffffff', '#ccd8e4'],
    raw: ['#c4e67e', '#93c45a'],
    mid: ['#78b843', '#4f8f2a'],
    ripe: ['#3a8f33', '#1f5a1c'],
    fs: 1.32,
    win: 'Jalapeños! What a harvest!',
  },
  cayenne: {
    fruit: 1,
    leaf: GDLEAF_P,
    flower: ['#ffffff', '#ccd8e4'],
    raw: ['#a9d957', '#6fae38'],
    mid: ['#ff9a3a', '#e07a1e'],
    ripe: ['#ea2f35', '#a8141c'],
    fs: 1.28,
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
  v.art.replace(/class="tb"/g, `fill="${v.ripe[0]}"`);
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
        `<g class="gdBT bt${i}"><g transform="translate(${x} ${y}) scale(${0.7 * v.fs})">${gdRipeArt(v)}</g></g>`
    ).join('');
  else
    inner = `<g class="gdBT bt0"><g transform="translate(64 30) rotate(-72) scale(1.05)">${veg === 'carrot' ? GDCARX : GDLEEKX}</g></g>`;
  return ['0 0 130 90', GDBASKET_B + inner + GDBASKET_F];
}
function gdSproutSVG(veg) {
  const coty =
    veg === 'leek'
      ? '<path d="M60 101Q56 60 74 30Q79 28 77 35Q63 66 65 101Z" fill="#6fbf8a"/><path d="M62 100Q60 64 76 32Q74 60 65 101z" fill="#4f9e6e"/>'
      : veg === 'carrot'
        ? '<path d="M60 101Q58 80 61 62" stroke="#6cc04a" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M61 62Q36 40 8 40Q34 54 61 66Z" fill="#7cd04f"/><path d="M62 62Q88 38 114 36Q90 54 62 66Z" fill="#5fae38"/>'
        : '<path d="M60 101Q56 74 62 52" stroke="#6cc04a" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M62 98Q59 76 64 56" stroke="#57a63a" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M61 54Q36 30 16 44Q30 70 61 56Z" fill="url(#gdgLeaf)"/><path d="M61 56Q34 64 16 44Q34 70 61 56z" fill="#2f7a38" opacity=".5"/><path d="M58 54Q40 46 24 46" stroke="#b6ea8a" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M63 54Q88 28 110 40Q98 68 63 56Z" fill="url(#gdgLeaf)"/><path d="M63 56Q92 64 110 40Q94 68 63 56z" fill="#2f7a38" opacity=".5"/><path d="M66 53Q86 44 102 42" stroke="#b6ea8a" stroke-width="3" stroke-linecap="round" fill="none"/>';
  return `<g transform="translate(405 249) scale(1.583)"><g class="gdSp" style="transform-origin:60px 100px">${coty}</g></g>`;
}
function gdPlantSVG(veg) {
  const v = GDVEG[veg];
  if (v.fruit) {
    const leaf = (y, right, sc, i) =>
      `<g transform="translate(${500 + (right ? 2 : -2)} ${y}) scale(${right ? -sc : sc} ${sc}) rotate(-12)"><g class="gdLeaf l${i}">${v.leaf}${i === 5 ? `<g transform="translate(15 -56) rotate(36) scale(.6)">${v.leaf}</g><g transform="translate(15 -56) rotate(128) scale(.5)">${v.leaf}</g>` : ''}</g></g>`;
    return `<path class="gdStem" pathLength="1" d="M500 406C494 350 508 300 500 250S496 190 501 160" stroke="#3f8d42" stroke-width="13" stroke-linecap="round" fill="none"/><path class="gdStem" pathLength="1" d="M498 406C492 350 506 300 498 250S494 190 499 160" stroke="#8ed463" stroke-width="5" stroke-linecap="round" fill="none"/>
      ${GDF.map(([x, y]) => `<path class="gdStalk" pathLength="1" d="M500 ${y + 8}Q${(x + 500) / 2} ${y + 2} ${x} ${y}" stroke="#55a648" stroke-width="5.5" stroke-linecap="round" fill="none"/>`).join('')}
      ${GDL.map(([y, r, sc], i) => leaf(y, r, sc, i)).join('')}${gdSproutSVG(veg)}
      ${GDF.map(([x, y], i) => `<g transform="translate(${x} ${y})"><g class="gdFl f${i}">${GDFLOWER(v.flower[0], v.flower[1])}</g></g>`).join('')}
      ${GDF.map(([x, y], i) => `<g transform="translate(${x} ${y + 16}) scale(${v.fs})"><g class="gdTm t${i}">${v.art}</g></g>`).join('')}`;
  }
  if (veg === 'carrot')
    return `${gdSproutSVG(veg)}<g transform="translate(500 404)"><g class="gdRV"><g transform="scale(.8)">${GDCAR}</g></g></g>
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
        .join('')}`;
  return `${gdSproutSVG(veg)}<g transform="translate(500 408)"><g class="gdHill">${GDHILL}</g></g><g transform="translate(500 404)"><g class="gdRV">${GDLEEKS}</g></g>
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
        .join('')}`;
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
    pl.style.setProperty('--ripe', v.ripe[0]);
  }
}

// ---------- the scene ----------
const GDBOW = ['#ff7a85', '#ffb05e', '#ffe16b', '#8edb7a', '#7cc8f5', '#b79bf0'];
function gdBuild() {
  if (GD.built) return;
  GD.built = true;
  gdS.innerHTML = `
  <defs><radialGradient id="gdGlowG" gradientUnits="userSpaceOnUse" cx="760" cy="222" r="700"><stop offset="0" stop-color="#fff6b8" stop-opacity=".95"/><stop offset=".5" stop-color="#ffe98a" stop-opacity=".45"/><stop offset="1" stop-color="#ffe98a" stop-opacity="0"/></radialGradient>
    <linearGradient id="gdgLeaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a2dc64"/><stop offset="1" stop-color="#4aa447"/></linearGradient>
    <radialGradient id="gdgRound" cx=".34" cy=".28" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a0c14" stop-opacity=".42"/></radialGradient>
    <linearGradient id="gdgCarrot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffa64a"/><stop offset=".5" stop-color="#f98a25"/><stop offset="1" stop-color="#e26f12"/></linearGradient>
    <linearGradient id="gdgLeek" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fcf8f"/><stop offset=".3" stop-color="#e4f2cf"/><stop offset=".5" stop-color="#fbfcf0"/><stop offset="1" stop-color="#f3f1dc"/></linearGradient>
    <linearGradient id="gdgLeekL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9f78"/><stop offset="1" stop-color="#8fd6a4"/></linearGradient>
    <linearGradient id="gdgCan" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7db3f5"/><stop offset=".45" stop-color="#4b8fe6"/><stop offset="1" stop-color="#2f6cc4"/></linearGradient>
    <radialGradient id="gdgSun" cx=".36" cy=".32" r=".75"><stop offset="0" stop-color="#fff2a6"/><stop offset=".5" stop-color="#ffd84a"/><stop offset="1" stop-color="#f7ae25"/></radialGradient>
    ${GDBOW.map((c, i) => `<linearGradient id="gdgBow${i}" gradientUnits="userSpaceOnUse" x1="0" y1="290" x2="0" y2="392"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('')}</defs>
  <g id="gdSunAt"><g id="gdSun" class="gdTool"><g transform="scale(.86)"><g fill="#ffc93a">${[...Array(12)].map((_, i) => `<path d="M-10-58Q0-62 10-58Q5-74 0-${i % 2 ? 78 : 88}Q-5-74-10-58Z" transform="rotate(${i * 30})"/>`).join('')}</g>
    <circle r="54" fill="#f2a01e"/><circle r="51" cy="-1.5" fill="url(#gdgSun)"/><ellipse cx="-20" cy="-25" rx="14" ry="7" fill="#fff" opacity=".7" transform="rotate(-32 -20 -25)"/>
    <circle cx="-17" cy="-1" r="6.5" fill="#6b3f14"/><circle cx="-15" cy="-3.5" r="2.2" fill="#fff"/><g id="gdEyeR" style="transform-box:fill-box;transform-origin:center"><circle cx="17" cy="-1" r="6.5" fill="#6b3f14"/><circle cx="19" cy="-3.5" r="2.2" fill="#fff"/></g><path d="M-14 14Q0 32 14 14Q0 19-14 14Z" fill="#a8432a" stroke="#6b3f14" stroke-width="3" stroke-linejoin="round"/><circle cx="-30" cy="13" r="7.5" fill="#ff8f5a" opacity=".55"/><circle cx="30" cy="13" r="7.5" fill="#ff8f5a" opacity=".55"/></g></g></g>
  ${[
    ['gdCloud1', 268, 150, 0.72, 'gdCloud'],
    ['gdCloud2', 528, 112, 0.5, 'gdCloud c2'],
  ]
    .map(
      ([id, x, y, k, cls]) =>
        `<g id="${id}At"><g id="${id}" class="${cls} gdTool" fill="#fff"><g transform="translate(${x} ${y}) scale(${k})"><path d="M-84 24Q-108 22-106 0Q-102-20-76-18Q-68-50-32-46Q-12-70 20-54Q50-58 58-30Q92-36 100-8Q108 22 80 24Z"/><path d="M-84 24Q-108 22-106 0Q-60 14 0 8T100-8Q108 22 80 24Z" fill="#9fc6dd" opacity=".45"/></g></g></g>`
    )
    .join('')}
  <g id="gdBow" class="gdNo" opacity="0" fill="none" stroke-width="18">${GDBOW.map((c, i) => `<path pathLength="1" stroke-dasharray="1" stroke="url(#gdgBow${i})" d="M${120 + i * 17} 392A${380 - i * 17} ${236 - i * 17} 0 0 1 ${880 - i * 17} 392"/>`).join('')}</g>
  <g id="gdBed" class="gdTool">
    <rect x="228" y="396" width="544" height="182" fill="#000" fill-opacity="0"/>
    <g class="gdRoots" stroke="#f6e9cc" fill="none" stroke-linecap="round">
      <g transform="translate(405 249) scale(1.583)" stroke-width="2.8"><path class="gdRoot r1" pathLength="1" d="M60 100q-2 18 4 34t-4 30"/><path class="gdRoot r1" pathLength="1" d="M61 112q-14 8-22 22"/><path class="gdRoot r1" pathLength="1" d="M63 118q14 6 20 20"/></g>
      <path class="gdRoot r2" pathLength="1" stroke-width="4" d="M498 440q-40 20-70 60"/><path class="gdRoot r2" pathLength="1" stroke-width="4" d="M503 450q40 16 62 56"/>
      <path class="gdRoot r3" pathLength="1" stroke-width="3" d="M440 482q-30 10-46 40"/><path class="gdRoot r3" pathLength="1" stroke-width="3" d="M555 492q26 6 40 34"/><path class="gdRoot r3" pathLength="1" stroke-width="3" d="M500 508q8 14 0 26"/>
    </g>
    <g id="gdHoles"></g>
    <g id="gdWorm" class="gdTool"><path d="M636 502q12-17 26 0t26 0t24-2" stroke="#000" stroke-opacity="0" stroke-width="46" stroke-linecap="round" fill="none"/><path d="M636 502q12-17 26 0t26 0t24-2" stroke="#c9657d" stroke-width="17" stroke-linecap="round" fill="none"/><path d="M636 500q12-17 26 0t26 0t24-2" stroke="#ff9fb6" stroke-width="14" stroke-linecap="round" fill="none"/><path d="M664 496q-4 5-3 11M676 501q-4 4-4 10M690 494q-5 5-4 11" stroke="#d97991" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M637 495q9-10 18-2" stroke="#ffd6e0" stroke-width="3.5" stroke-linecap="round" fill="none"/><circle cx="710" cy="495" r="3" fill="#fff"/><circle cx="711" cy="495" r="1.8" fill="#3a1a24"/><path d="M706 502q4 4 8 1" stroke="#8a3a50" stroke-width="1.8" stroke-linecap="round" fill="none"/></g>
    <ellipse class="gdWet" cx="500" cy="409" rx="86" ry="11" fill="#3f2317"/>
    <g transform="translate(500 406)"><g class="gdHole"><ellipse rx="38" ry="12" fill="#4a2a1b"/><path d="M-38 1a38 12 0 0 1 76 0a38 8 0 0 0-76 0z" fill="#2a160d"/></g></g>
    <g transform="translate(410 408)"><g class="gdMound"><path d="M-44 2Q-38-14-20-18Q0-28 18-19Q38-14 44 2Z" fill="#a3694a"/><path d="M8-23Q36-16 44 2H16Q20-12 8-23Z" fill="#6f412a" opacity=".5"/><path d="M-28-8Q-16-18-2-19" stroke="#cf9a74" stroke-width="3.5" stroke-linecap="round" fill="none"/><g fill="#6f412a"><circle cx="-16" cy="-5" r="3"/><circle cx="6" cy="-10" r="2.5"/></g></g></g>
    <g transform="translate(500 410)"><g class="gdHump"><path d="M-34 0Q-28-15 0-16T34 0Z" fill="#a3694a"/><path d="M4-16Q28-14 34 0H12Q14-9 4-16Z" fill="#6f412a" opacity=".45"/><path d="M-20-6Q-10-12 0-12" stroke="#cf9a74" stroke-width="3" stroke-linecap="round" fill="none"/></g></g>
  </g>
  <g id="gdPlant" style="transform-box:view-box;transform-origin:500px 404px"></g>
  <rect id="gdGlow" x="-1000" y="-600" width="3000" height="1400" fill="url(#gdGlowG)" opacity="0" pointer-events="none"/>
  <g id="gdBloom" class="gdNo">${gdBloomSpots()
    .map(
      ([x, y, c, s], i) =>
        `<g transform="translate(${x} ${y}) scale(${s})"><g class="gdBl b${i}"><path d="M0 0v24" stroke="#5fae38" stroke-width="4" stroke-linecap="round"/>${GDFLOWER(c[0], c[1])}</g></g>`
    )
    .join('')}</g>
  <g class="gdNo" fill="rgba(28,84,46,.42)">${Object.keys(GDSHADE)
    .map(
      k =>
        `<ellipse id="gdSh_${k}" class="gdSh" rx="${GDSHADE[k][1]}" ry="11"/>`
    )
    .join('')}</g>
  <g id="gdMine"></g>
  <g id="gdMovers"></g>`;
  gdPlace();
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
// look at the garden the way this screen needs: which part of it shows, and where the sun, clouds and tools are
function gdPlace() {
  const tall = gdW.offsetHeight > gdW.offsetWidth,
    V = tall ? GDVIEW.tall : GDVIEW.wide,
    [x, y, w, h] = V.box,
    k = Math.min(gdW.offsetWidth / w, gdW.offsetHeight / h) || 1,
    left = x + w / 2 - gdW.offsetWidth / k / 2,
    bottom = y + h / 2 + gdW.offsetHeight / k / 2,
    move = (id, a, b) => $(id).setAttribute('transform', `translate(${a} ${b})`);
  [gdS, $('#gdBack')].forEach(v => v.setAttribute('viewBox', V.box.join(' ')));
  gdW.classList.toggle('tall', tall);
  GD.sun = V.sun;
  move('#gdSunAt', ...V.sun);
  $('#gdHalo').setAttribute('cx', V.sun[0]);
  $('#gdHalo').setAttribute('cy', V.sun[1]);
  move('#gdCloud1At', ...V.clouds[0]);
  move('#gdCloud2At', ...V.clouds[1]);
  move('#gdCorL', left, bottom + 16);
  move('#gdCorR', 2 * x + w - left, bottom + 16);
  for (const n in GDSHADE) {
    [GDHOME[n].x, GDHOME[n].y] = V[n];
    $('#gdSh_' + n).setAttribute('cx', GDHOME[n].x);
    $('#gdSh_' + n).setAttribute('cy', GDHOME[n].y + GDSHADE[n][0]);
  }
}
addEventListener('resize', () => {
  if (theme !== 'garden' || !GD.built) return;
  gdPlace();
  if (!GD.busy && !GD.ending) for (const n in GD.tools) gdPut(GD.tools[n], { ...GDHOME[n] });
});
function gdBloomSpots() {
  const C = [
    ['#ff8fb1', '#e66a91'],
    ['#b98cf0', '#9a6bd8'],
    ['#fff', '#e3e8ef'],
    ['#ffd34d', '#f2b81f'],
    ['#ff9f5a', '#e9803a'],
  ];
  // eight along the bed, eight in the grass in front of it
  const xs = [284, 330, 376, 420, 580, 624, 670, 714, 262, 330, 398, 466, 534, 602, 670, 738];
  return xs.map((x, i) => [x, i < 8 ? 384 : 592 + (i % 2) * 14, C[i % 5], i < 8 ? 1.25 : 1.6]);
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
      c: ['#bd8460', '#8a5638', '#5a3322'][i % 3],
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
  t.can = gdPut(gdMk('can', GDW.can, 'gdTool'), GDHOME.can);
  t.trowel = gdPut(gdMk('trowel', GDW.trowel, 'gdTool'), GDHOME.trowel);
  t.packet = gdPut(gdMk(gdPacketArt(GD.veg), GDW.packet, 'gdTool'), GDHOME.packet);
  t.basket = gdPut(gdMk(gdBasketArt(GD.veg), GDW.basket, 'gdTool'), GDHOME.basket);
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
      gdEmit({ x: GD.sun[0] - 40 - i * 45, y: GD.sun[1] + 44 + i * 32, vx: -120, vy: 110, life: 0.9, r: 8, c: '#fff3b8', star: 1 })
    );
  tone(784, 0, 0.3, 'sine', 0.06);
  tone(988, 0.12, 0.3, 'sine', 0.05);
  await g(gdWait(600));
}
async function gdWater(g, ms) {
  const can = GD.tools.can;
  await g(gdWake(can));
  await g(gdHop(can, { x: GDP.x - 134, y: GDP.y - 156, r: 0 }, 600));
  await g(gdTo(can, { r: 32 }, 360));
  // spout tip, in scene units: the spout end is (138,22) of the 150x110 drawing
  const a = (32 * Math.PI) / 180,
    k = GDW.can / 150,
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
  await g(gdHop(tr, { x: GDP.x + 4, y: GDP.y - 82, r: 70 }, 620));
  for (let k = 0; k < 2; k++) {
    await g(gdTo(tr, { y: GDP.y - 48, r: 80 }, 160, 'ease-in'));
    gdDig();
    gdDirt(GDP.x, GDP.y, 10);
    hole.animate([{ transform: `scale(${k * 0.6})` }, { transform: `scale(${0.6 + k * 0.4})` }], {
      duration: 220,
      fill: 'forwards',
      easing: GDSPRING,
    });
    await g(gdTo(tr, { x: GDP.x - 60, y: GDP.y - 88, r: 20 }, 240, 'ease-out'));
    gdPop(mound, k * 0.6, 0.6 + k * 0.4, 320);
    tone(500 + k * 120, 0, 0.08, 'sine', 0.05);
    await g(gdTo(tr, { x: GDP.x + 4, y: GDP.y - 82, r: 70 }, 200, 'ease-in-out'));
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
    dd = 43, // from the packet's middle to its open top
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
      Promise.all(
        [...gdS.querySelectorAll('.gdStem')].map(
          p =>
            p.animate(
              [
                { strokeDashoffset: from, opacity: 1 },
                { strokeDashoffset: to, opacity: 1 },
              ],
              { duration: 800, easing: 'ease-out', fill: 'forwards' }
            ).finished
        )
      )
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
  const bee = gdPut(gdMk('bee', 72), { x: 80, y: 250, r: 0 });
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
      gdHop(m, { x: bk.p.x + ((bx - 65) * GDW.basket) / 130, y: bk.p.y + ((by - 45) * GDW.basket) / 130, r: 200 }, 520, {
        arc: 0.36,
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
  const b = gdPut(gdMk('bug', 42), { x: 60, y: 200, r: 30 });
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
      await g(gdHop(tr, { x, y: 344, r }, 420, { arc: 0.15 }));
      gdDig();
      gdDirt(500, 404, 8);
      await g(gdTo(tr, { x: x + (x < 500 ? 28 : -28), y: 366 }, 200, 'ease-out'));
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
  // the heaped soil falls back into the bed as the leek comes out
  const hill = gdQ('.gdHill');
  if (hill) hill.animate([{ opacity: 1 }, { transform: 'scale(.6,0)', opacity: 0 }], { duration: 110, fill: 'forwards' });
  await g(
    pl.animate([{ transform: 'none' }, { transform: 'translateY(-135px)' }], {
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
        { transform: 'translateY(-135px)' },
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
          x: GD.sun[0] - Math.random() * 60,
          y: GD.sun[1] + Math.random() * 40,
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
        life: gdW.classList.contains('tall') ? 1.1 : 0.9,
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
    gdW.classList.toggle('live', gdLive());
    if (gdLive()) GPL.on = true;
    else if (GPL.on) gdPlayStop();
    else if (performance.now() - t0 > 20000) clearInterval(GPL.watch);
  }, 80);
}
function gdPlayStop() {
  clearInterval(GPL.watch);
  gdW.classList.remove('live');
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
  g.innerHTML = `<g class="gdMy"><path d="M0 0v24" stroke="#3f8d42" stroke-width="4.5" stroke-linecap="round"/><path d="M0 22Q-15 20-18 6Q-3 8 0 22Z" fill="url(#gdgLeaf)"/>${GDFLOWER(c[0], c[1])}</g>`;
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
  const m = gdMk('fly', 56, 'gdToy'),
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
  h.innerHTML = `<g transform="translate(${x} ${y})"><g><ellipse rx="27" ry="21" fill="#a3694a"/><ellipse cy="1.5" rx="24" ry="18" fill="#331b10"/><path d="M-24 2a24 18 0 0 1 48 0a24 13 0 0 0-48 0z" fill="#1d0e07"/></g></g>`;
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
    q = GDW.can / 150,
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
        await g(gdHop(m, { x, y: y - 56, r: 60 }, 480));
        gdDigAt(x, y, true);
        await g(gdTo(m, { y: y - 88, r: 20 }, 220));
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
  gdPlace();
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
      if (tok === GD.tok) {
        GD.busy = 0;
        // the screen may have been turned while the tools were out
        if (!GD.ending) for (const n in GD.tools) gdPut(GD.tools[n], { ...GDHOME[n], s: 1 });
      }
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
  const f1 = gdPut(gdMk('fly', 60), { x: 60, y: 330, r: 10 }),
    f2 = gdPut(gdMk('fly', 52), { x: 960, y: 250, r: -10 });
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
  gdW.classList.add('live');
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
  thumb: `<defs><linearGradient id="gtS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6cc0ea"/><stop offset=".62" stop-color="#fdf3cf"/></linearGradient></defs><rect width="160" height="100" fill="url(#gtS)"/><path d="M0 50Q30 38 66 48T130 44T160 46V70H0Z" fill="#b3d9b0"/><g transform="translate(134 24)"><path d="M15 0L20 0M10.6 10.6L14.1 14.1M0 15L0 20M-10.6 10.6L-14.1 14.2M-15 0L-20 0M-10.6 -10.6L-14.2 -14.1M-0 -15L-0 -20M10.6 -10.6L14.1 -14.2" stroke="#ffc93a" stroke-width="4.5" stroke-linecap="round"/><circle r="12.5" fill="#ffd84a"/><circle cx="-4" cy="-1" r="1.7" fill="#6b3f14"/><circle cx="4" cy="-1" r="1.7" fill="#6b3f14"/><path d="M-4 3.500q4 4 8 0" stroke="#6b3f14" stroke-width="1.6" fill="none" stroke-linecap="round"/></g><path d="M0 48H160V51H0ZM0 58H160V61H0Z" fill="#d5e2ea"/><path d="M-2 66V44l4-4 4 4V66zM9 66V44l4-4 4 4V66zM20 66V44l4-4 4 4V66zM136 66V44l4-4 4 4V66zM147 66V44l4-4 4 4V66zM158 66V44l4-4 4 4V66z" fill="#fff"/><path d="M0 64H160V100H0Z" fill="#7cc256"/><rect x="28" y="59" width="104" height="34" fill="#6f412a"/><path d="M28 76H132V93H28Z" fill="#54301f"/><path d="M28 62Q40 56 54 59T80 58T106 59T132 60V66H28Z" fill="#a3694a"/><path d="M80 66q-8 8-18 14M80 68q8 6 16 14M80 66q2 10-1 18" stroke="#f6e9cc" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M108 82q4-6 8 0t8-1" stroke="#ff9fb6" stroke-width="4.5" stroke-linecap="round" fill="none"/><rect x="23" y="53" width="8" height="43" rx="2" fill="#d99e62"/><rect x="129" y="53" width="8" height="43" rx="2" fill="#d99e62"/><rect x="25" y="89" width="110" height="8" rx="2" fill="#c98a50"/><path d="M80 62Q78 40 80 12" stroke="#3f8d42" stroke-width="4.5" stroke-linecap="round" fill="none"/><g fill="#5fb14e"><path d="M80 52Q62 40 48 50Q62 62 80 52ZM80 44Q98 32 112 42Q98 54 80 44ZM80 32Q64 20 52 29Q64 40 80 32ZM80 24Q94 13 106 21Q95 32 80 24Z"/></g><g fill="#f2493b"><circle cx="66" cy="42" r="7"/><circle cx="95" cy="34" r="7"/><circle cx="68" cy="22" r="6"/><circle cx="82" cy="13" r="5.5"/></g><g fill="#fff" opacity=".65"><circle cx="64" cy="39.5" r="1.8"/><circle cx="93" cy="31.5" r="1.8"/><circle cx="66" cy="20" r="1.6"/></g><path d="M4 76Q9 64 15 76" stroke="#2f67b8" stroke-width="3" fill="none"/><path d="M3 74H16L17.5 90Q17.5 93 14 93H5Q1.5 93 1.5 90Z" fill="#4b8fe6"/><path d="M15 84L25 73" stroke="#2f67b8" stroke-width="3.5" stroke-linecap="round"/>`,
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
