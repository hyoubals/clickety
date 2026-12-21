// ================= train channel =================
// You ride along just above a little train. Each first-try correct answer sends it on to the next
// stop; a wrong answer leaves it waiting at the platform. Every stop has a job: passengers get on
// or off through the side doors, a forklift loads or unloads a pallet of crates, or (once, partway)
// a switch is thrown and the train turns off the main line onto a branch. The job glows; the child
// can tap it in play time, and a job left undone is done for them as the train leaves. A perfect
// game ends through a mountain tunnel at the big city station.
//
// The scene is CSS 3D: a long ground strip, tilted away from the camera, holds the stations, the
// scenery and the train. The train stays put and the world scrolls past (dist = distance travelled).
// The view is drawn 820 tall and scaled to the screen's height, so it frames the same everywhere.
//
// World coordinates: x across (track centre TRACK), y = distance along the line. On the turn the
// world is drawn as seen from the train's spot on the curve; afterwards the new line becomes the
// straight one again (endTurn), so everything else only ever deals with a straight line.

const COAL_SVG =
  '<circle cx="50" cy="50" r="40" fill="#ffd23f"/><path d="M50 22l7 18 19 1-15 12 5 19-16-11-16 11 5-19-15-12 19-1z" fill="#fff"/>';

const TRAIN_RIDE = (() => {
  const trWorld = $('#trainWorld'),
    trView = $('#trView'),
    trGround = $('#trGround'),
    trW = $('#trW'),
    trHills = $('#trHills'),
    trDark = $('#trDark'),
    trExit = $('#trExit'),
    trFx = $('#trFx'),
    trRing = $('#trRing');
  const VH = 820,
    G_H = 3400,
    TRACK = 2000,
    TRAIN_Y = 240, // how far ahead of the camera the train sits
    PASS_Y = TRAIN_Y + 30,
    FLAT_Y = TRAIN_Y - 150,
    ENG_Y = TRAIN_Y + 180,
    STOP_GAP = 1500,
    AFTER_TURN = 2100, // the stop after the junction is further: the curve comes first
    DOOR_DY = [-35, 35], // the passenger car's side doors, ahead of and behind its middle
    CAM0 = [4.4, 73, 700, 15, -60, 17], // k, tilt, perspective, perspective origin, ground bottom, hills
    CAMF = [3.6, 82, 700, 45, -40, 44]; // the finale camera, tipped up to see the mountain and skyline
  const HILLS =
    '<path d="M0 100V60Q120 10 260 55T520 40T780 50T1000 35V100Z" fill="#a8d5a0"/><path d="M0 100V75Q160 45 330 72T700 62T1000 70V100Z" fill="#94c98a"/>';
  const PCOL = ['#e63946', '#3a86ff', '#ffb703', '#8fd14f', '#b17cf0', '#ff7aa8', '#00b4d8', '#ff8c42'];
  const JOB_NAME = {
    board: 'all aboard',
    off: 'passengers off',
    load: 'load the crates',
    unload: 'unload the crates',
    switch: 'throw the switch',
  };

  // ---------- state (reset() starts it all again) ----------
  let dist = 0, // how far the train has travelled
    objs = [], // things in the world: {el,x,y,z,rot,ride,ry,hide}
    cars = [], // train cars: {el,y}
    stops = [], // {k,y,side,kind,objs,people,crates,fl,stand,sig}
    onTrain = [], // pallet and crates riding on the flatcar
    genTo = 0, // scenery is built up to here
    sceneryLimit = Infinity,
    city = false,
    turn = null, // the branch line while the train goes round onto it
    moving = null, // {to,ms,ease,done}
    speed = 0,
    lastT = 0,
    raf = 0,
    dirty = true, // the world needs placing again (it moved)
    job = null, // the job at the stop the train is at: {st,done,running}
    at = -1, // the stop the train is at (-1: the start)
    ending = false,
    finale = null,
    gen = 0, // bumped by reset: anything still running from before stops
    rnd = 7;
  const R = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const wait = ms => new Promise(r => timers.push(setTimeout(r, ms)));

  // ---------- sound (through the app's audio, so mute and the sound setting apply) ----------
  const whistle = (t, d) =>
    [587, 740].forEach(f => {
      tone(f, t || 0, d || 0.7, 'sine', 0.07);
      tone(f * 2, t || 0, d || 0.7, 'sine', 0.015);
    });
  function chuff(t, v) {
    if (MUTED) return;
    const a = ac();
    if (!a || !S.sfx) return;
    const n = Math.floor(a.sampleRate * 0.12),
      b = a.createBuffer(1, n, a.sampleRate),
      x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    f.type = 'bandpass';
    f.frequency.value = 900;
    s.buffer = b;
    g.gain.value = v || 0.18;
    s.connect(f);
    f.connect(g);
    g.connect(a.destination);
    s.start(a.currentTime + (t || 0));
  }
  const beep = () => {
    tone(1250, 0, 0.07, 'square', 0.025);
    tone(1250, 0.16, 0.07, 'square', 0.025);
  };

  // ---------- placing things ----------
  // Where an object appears: normally the world scrolls past; on the turn it is seen from the
  // train's spot on the curve, turned to the train's heading.
  function view(o) {
    if (o.ride) return [o.x, o.ry, 0];
    if (turn && turn.f) {
      const f = turn.f,
        rx = o.x - f.x,
        ry = o.y - f.y,
        c = Math.cos(f.phi),
        sn = Math.sin(f.phi);
      return [TRACK + rx * c - ry * sn, TRAIN_Y + rx * sn + ry * c, -f.phi];
    }
    return [o.x, o.y - dist, 0];
  }
  function place(o) {
    o.dirty = false;
    if (o.hide) {
      o.el.style.display = 'none';
      return;
    }
    const [lx, py, tw] = view(o),
      rot = (o.rot || 0) + tw;
    o.el.style.transform = `translate3d(${lx}px,${G_H - py}px,${o.z || 0}px) rotateZ(${rot}rad)`;
    if (rot !== o._r) {
      o._r = rot;
      o.el.style.setProperty('--r', -rot + 'rad');
    }
    o.el.style.display = py < -400 || py > G_H ? 'none' : '';
  }
  function add(html, x, y, z, cls) {
    const el = document.createElement('div');
    el.className = 'trO' + (cls ? ' ' + cls : '');
    el.innerHTML = html;
    trW.appendChild(el);
    const o = { el, x, y, z: z || 0 };
    objs.push(o);
    place(o);
    return o;
  }
  function drop(o) {
    o.el.remove();
    const i = objs.indexOf(o);
    if (i >= 0) objs.splice(i, 1);
  }
  const bb = (svg, w, h) =>
    `<div class="trBb" style="width:${w}px;height:${h}px;left:${-w / 2}px"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${svg}</svg></div>`;
  // a box: w across, l along the track, h tall; colours: top, side, end, other side
  function box(w, l, h, c, extra) {
    const [top, side, end, side2] = c;
    return `<div class="trBox" style="left:${-w / 2}px;top:${-l / 2}px;width:${w}px;height:${l}px">
  <i style="width:${w}px;height:${h}px;top:${l}px;left:0;background:${end};transform-origin:0 0;transform:rotateX(90deg)"></i>
  <i style="width:${w}px;height:${h}px;top:0;left:0;background:${end};transform-origin:0 0;transform:rotateX(90deg)"></i>
  <i style="width:${h}px;height:${l}px;left:0;top:0;background:${side};transform-origin:0 0;transform:rotateY(-90deg)"></i>
  <i style="width:${h}px;height:${l}px;left:${w}px;top:0;background:${side2 || side};transform-origin:0 0;transform:rotateY(-90deg)"></i>
  <i style="width:${w}px;height:${l}px;left:0;top:0;background:${top};transform:translateZ(${h}px)">${extra || ''}</i></div>`;
  }
  const at3 = (x, y, z, html) =>
    `<div style="transform:translate3d(${x}px,${y}px,${z}px);transform-style:preserve-3d">${html}</div>`;

  // ---------- art ----------
  const TREE = s =>
    bb(
      `<rect x="${26 * s}" y="${70 * s}" width="${8 * s}" height="${22 * s}" fill="#7a5534"/><circle cx="${30 * s}" cy="${48 * s}" r="${28 * s}" fill="#3f9a3a"/><circle cx="${20 * s}" cy="${40 * s}" r="${12 * s}" fill="#5bb54a"/>`,
      60 * s,
      92 * s
    );
  const PINE = s =>
    bb(
      `<rect x="${20 * s}" y="${78 * s}" width="${8 * s}" height="${16 * s}" fill="#7a5534"/><path d="M${24 * s} 0L${46 * s} ${44 * s}H${36 * s}L${48 * s} ${80 * s}H0L${12 * s} ${44 * s}H${2 * s}Z" fill="#2f7d3a"/>`,
      48 * s,
      94 * s
    );
  const HOUSE = c =>
    bb(
      `<rect x="6" y="40" width="68" height="46" fill="${c}"/><path d="M0 44L40 6L80 44Z" fill="#c0392b"/><rect x="32" y="58" width="16" height="28" fill="#7a5534"/><rect x="12" y="52" width="14" height="12" fill="#bfe6ff"/><rect x="54" y="52" width="14" height="12" fill="#bfe6ff"/>`,
      80,
      86
    );
  const COW = () =>
    bb(
      `<ellipse cx="30" cy="30" rx="24" ry="14" fill="#fff"/><circle cx="20" cy="26" r="6" fill="#222"/><circle cx="38" cy="34" r="5" fill="#222"/><circle cx="54" cy="22" r="9" fill="#fff"/><ellipse cx="58" cy="26" rx="5" ry="4" fill="#f6b3c8"/><rect x="12" y="40" width="5" height="12" fill="#ddd"/><rect x="40" y="40" width="5" height="12" fill="#ddd"/>`,
      66,
      52
    );
  const FLOWERS = () =>
    bb(
      [0, 1, 2, 3, 4]
        .map(
          i =>
            `<rect x="${6 + i * 9}" y="8" width="2" height="12" fill="#3f9a3a"/><circle cx="${7 + i * 9}" cy="7" r="4" fill="${['#ff6b8b', '#ffd23f', '#b17cf0', '#fff', '#ff8c42'][i]}"/>`
        )
        .join(''),
      50,
      20
    );
  const BCOL = ['#f4a261', '#e9c46a', '#8ab6d6', '#c9a0dc', '#f28482', '#a3c4bc', '#ffd6a5'];
  function BLD(c, h, w) {
    let win = '';
    for (let y = 16; y < h - 22; y += 22)
      for (let x = 10; x < w - 14; x += 18)
        win += `<rect x="${x}" y="${y}" width="9" height="12" rx="1.5" fill="${R() < 0.75 ? '#fff3b0' : '#5c6b8a'}"/>`;
    return bb(
      `<rect width="${w}" height="${h}" rx="3" fill="${c}"/><rect width="${w}" height="8" fill="rgba(0,0,0,.15)"/>${win}<rect x="${w / 2 - 9}" y="${h - 22}" width="18" height="22" fill="#5b3a29"/>`,
      w,
      h
    );
  }
  const LAMP = () =>
    bb(`<rect x="7" y="10" width="4" height="70" fill="#3d4352"/><circle cx="9" cy="9" r="7" fill="#fff3b0"/>`, 18, 80);
  // the mountain is a row of separate peaks: one huge layer doesn't draw on some devices
  const PEAK = (w, h, c, snow) =>
    bb(
      `<path d="M0 ${h}L${w * 0.5} 0L${w} ${h}Z" fill="${c}"/>${snow ? `<path d="M${w * 0.5} 0L${w * 0.62} ${h * 0.22}L${w * 0.55} ${h * 0.19}L${w * 0.5} ${h * 0.25}L${w * 0.44} ${h * 0.19}L${w * 0.38} ${h * 0.22}Z" fill="#fff"/>` : ''}`,
      w,
      h
    );
  const PORTAL = () =>
    bb(
      `<path d="M0 230V90Q0 40 60 30L120 0H300L360 30Q420 40 420 90V230Z" fill="#7d8a73"/><path d="M114 230V128a96 96 0 0 1 192 0V230Z" fill="#b8ab90"/><path d="M136 230V132a74 74 0 0 1 148 0V230Z" fill="#06070b"/>` +
        [0, 1, 2, 3, 4, 5, 6]
          .map(i => `<rect x="${120 + i * 26}" y="${i % 2 ? 40 : 34}" width="22" height="14" rx="3" fill="#a99c82"/>`)
          .join(''),
      420,
      230
    );
  const BUNTING = () =>
    bb(
      `<rect x="0" y="0" width="12" height="230" fill="#3d4352"/><rect x="408" y="0" width="12" height="230" fill="#3d4352"/><rect x="0" y="0" width="420" height="40" rx="8" fill="#1d2230"/><path d="M190 20l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#ffd23f"/>` +
        [...Array(14)].map((_, i) => `<path d="M${14 + i * 28} 44h24l-12 22z" fill="${PCOL[i % 8]}"/>`).join(''),
      420,
      230
    );
  const FORKLIFT = flip =>
    bb(
      `<g ${flip ? 'transform="translate(96 0) scale(-1 1)"' : ''}><rect x="64" y="2" width="6" height="70" rx="2" fill="#5d6470"/>
  <g class="fork"><rect x="60" y="44" width="8" height="28" fill="#3d4352"/><rect x="64" y="68" width="32" height="5" rx="1" fill="#3d4352"/></g>
  <rect x="6" y="36" width="58" height="26" rx="5" fill="#ffb703"/><rect x="2" y="40" width="12" height="22" rx="3" fill="#e09b00"/>
  <path d="M22 36V10H56V36" fill="none" stroke="#3d4352" stroke-width="4"/><rect x="18" y="5" width="42" height="6" rx="2" fill="#3d4352"/>
  <circle cx="39" cy="22" r="7" fill="#f2c9a0"/><path d="M32 20q7-9 14 0" fill="#ff8c42"/><rect x="33" y="28" width="12" height="9" rx="3" fill="#3a86ff"/>
  <circle cx="20" cy="63" r="10" fill="#222"/><circle cx="20" cy="63" r="4" fill="#999"/><circle cx="54" cy="65" r="8" fill="#222"/><circle cx="54" cy="65" r="3" fill="#999"/></g>`,
      96,
      74
    );
  const TRACKSEG = (len, rot) =>
    `<div class="trFl" style="left:-60px;top:${-len / 2}px;width:120px;height:${len}px;transform:translateZ(.6px) rotate(${rot || 0}rad);transform-style:preserve-3d">
  <div style="position:absolute;inset:0;background:#b9a27f"></div><div style="position:absolute;left:10px;right:10px;top:0;bottom:0;background:repeating-linear-gradient(0deg,#7a5534 0 10px,transparent 10px 34px);transform:translateZ(.5px)"></div>
  <div style="position:absolute;left:22px;width:76px;top:0;bottom:0;border-left:6px solid #8a93a6;border-right:6px solid #8a93a6;box-sizing:border-box;transform:translateZ(1.4px)"></div></div>`;
  const STAND = () =>
    bb(
      `<rect x="12" y="44" width="26" height="16" rx="2" fill="#555"/><rect x="22" y="14" width="6" height="32" fill="#666"/><circle cx="25" cy="12" r="10" fill="#e63946" class="tgt" stroke="#fff" stroke-width="2"/>
  <g class="lever" style="transform-box:view-box;transform-origin:25px 52px;transform:rotate(-40deg);transition:transform .45s cubic-bezier(.5,1.6,.5,1)"><rect x="23" y="22" width="4" height="30" rx="2" fill="#333"/><circle cx="25" cy="22" r="4.5" fill="#ffd23f"/></g>`,
      50,
      60
    );
  const SIGNAL = () =>
    bb(
      `<rect x="13" y="30" width="6" height="66" fill="#444"/><rect x="4" y="0" width="24" height="44" rx="8" fill="#1d2230"/><circle class="sr" cx="16" cy="12" r="7" fill="#ff3b3b"/><circle class="sg" cx="16" cy="32" r="7" fill="#1f4d2a"/>`,
      32,
      96
    );
  const PALLET = () =>
    box(
      46,
      142,
      7,
      ['#c8a070', '#9c7647', '#b08654'],
      '<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,#c8a070 0 16px,#8f6a3e 16px 20px)"></div>'
    );
  const CRATE = () =>
    box(
      40,
      40,
      36,
      ['#d9a066', '#b07a42', '#c48a52'],
      '<div style="position:absolute;inset:4px;border:3px solid #8a5a35"></div>'
    );
  const PERSON = (c, bag) =>
    bb(
      `<g class="pp" transform="scale(1.25)"><rect x="8" y="20" width="16" height="22" rx="7" fill="${c}"/><circle cx="16" cy="12" r="8" fill="#f2c9a0"/><path d="M8 10q8-10 16 0" fill="#5b3a29"/>
  <rect x="10" y="40" width="5" height="10" rx="2" fill="#333"/><rect x="17" y="40" width="5" height="10" rx="2" fill="#333"/><rect class="arm" x="22" y="22" width="4" height="13" rx="2" fill="${c}"/>${bag ? `<rect x="26" y="32" width="11" height="12" rx="2" fill="${bag}"/><rect x="29" y="29" width="5" height="4" rx="1" fill="none" stroke="${bag}" stroke-width="1.5"/>` : ''}</g>`,
      48,
      63
    );
  const SIGN = k =>
    bb(
      `<rect x="22" y="30" width="6" height="40" fill="#555"/><rect x="0" y="6" width="50" height="26" rx="5" fill="#1d2230"/><text x="25" y="25" text-anchor="middle" font-size="15" font-weight="800" fill="#ffd23f" font-family="system-ui,sans-serif">${k < 26 ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[k] : k + 1}</text>`,
      50,
      70
    );

  // ---------- the train (it stays put; the world moves) ----------
  function car(y, html) {
    const el = document.createElement('div');
    el.className = 'trO';
    el.dataset.tap = 'train';
    el.innerHTML = html;
    el.style.transform = `translate3d(${TRACK}px,${G_H - y}px,4px)`;
    trW.appendChild(el);
    cars.push({ el, y });
    return el;
  }
  let PASS = null;
  function buildTrain() {
    // engine: low frame, long boiler, tall cab at the back, chimney up front
    car(
      ENG_Y,
      box(74, 150, 14, ['#333', '#222', '#2a2a2a']) +
        at3(0, 8, 14, box(56, 104, 40, ['#e63946', '#b5212e', '#c92c39', '#a51d29'])) +
        at3(
          0,
          62,
          14,
          box(
            70,
            44,
            70,
            ['#1d2230', '#2b4fae', '#22408c', '#1f3b80'],
            '<div style="position:absolute;inset:6px;border:3px solid #ffd23f;border-radius:6px"></div>'
          )
        ) +
        at3(0, -40, 54, box(18, 18, 28, ['#111', '#333', '#2a2a2a'])) +
        at3(0, -74, 30, box(30, 8, 14, ['#ffd23f', '#e0b51f', '#f0c42a']))
    );
    PASS = car(
      PASS_Y,
      box(
        78,
        140,
        62,
        ['#3a86ff', '#2c6fd6', '#2a66c4', '#2560b8'],
        '<div style="position:absolute;inset:10px 30px;background:#2b4fae;border-radius:8px"></div><div style="position:absolute;left:34px;right:34px;top:6px;bottom:6px;background:#ffd23f;opacity:.85;border-radius:4px"></div>'
      )
    );
    // windows and two sliding doors on each side, painted on the side faces
    const winRow =
        '<div style="position:absolute;inset:14px 6px;background:repeating-linear-gradient(0deg,#bfe6ff 0 18px,#2b4fae 18px 28px)"></div>',
      sideDoor = c =>
        `<div class="sdoor" style="position:absolute;left:2px;width:48px;top:${c - 12}px;height:24px;background:#0d1226;border:3px solid #ffd23f;box-sizing:border-box;border-radius:3px;overflow:hidden"><i style="position:absolute;inset:0;background:#2a56c6;transition:transform .3s ease"></i></div>`;
    PASS.querySelectorAll('.trBox>i').forEach((f, i) => {
      if (i === 2 || i === 3) f.innerHTML = winRow + DOOR_DY.map(d => sideDoor(70 - d)).join('');
    });
    car(FLAT_Y, box(76, 140, 16, ['#8a5a35', '#6e4628', '#7a5030']));
  }
  const doors = open =>
    PASS.querySelectorAll('.sdoor>i').forEach(p => (p.style.transform = open ? 'translateY(-100%)' : ''));
  const chim = { x: TRACK, y: ENG_Y + 40, z: 90 };
  function puff(big) {
    const el = document.createElement('div');
    el.className = 'trO';
    el.innerHTML = '<div class="trBb" style="width:40px;height:40px;left:-20px"><div class="trPuff"></div></div>';
    trW.appendChild(el);
    const s = big ? 1.4 : 1,
      dx = (Math.random() - 0.5) * 20;
    el.animate(
      [
        { transform: `translate3d(${chim.x}px,${G_H - chim.y}px,${chim.z}px) scale(${0.5 * s})` },
        { transform: `translate3d(${chim.x + dx}px,${G_H - chim.y - 120}px,${chim.z + 90}px) scale(${1.8 * s})` },
      ],
      { duration: 1300, easing: 'ease-out' }
    ).onfinish = () => el.remove();
    el.firstChild.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 1300, easing: 'ease-out' });
  }
  const toot = () => {
    whistle(0, 0.45);
    puff(true);
    puff(false);
  };

  // ---------- scenery, built ahead of the train on both sides ----------
  function scen(x, y) {
    const r = R();
    if (r < 0.35) return add(TREE(0.9 + R() * 0.6), x, y);
    if (r < 0.55) return add(PINE(0.9 + R() * 0.5), x, y);
    if (r < 0.67) return add(HOUSE(['#ffe0a3', '#cde7ff', '#ffd1dc', '#d9f2c4'][Math.floor(R() * 4)]), x, y);
    if (r < 0.77) return add(COW(), x, y, 0, 'trCow');
    if (r < 0.9) return add(FLOWERS(), x, y);
  }
  function scenery(upTo) {
    upTo = Math.min(upTo, sceneryLimit);
    while (genTo < upTo) {
      genTo += 110 + R() * 90;
      for (const side of [-1, 1]) {
        if (stops.some(s => Math.abs((s.cy || s.y) - genTo) < (s.r || 320) && (s.side === side || s.side === 0)))
          continue;
        if (city) {
          const r = R();
          if (r < 0.62)
            add(
              BLD(BCOL[Math.floor(R() * BCOL.length)], 140 + R() * 170, 70 + R() * 50),
              TRACK + side * (230 + R() * 380),
              genTo
            );
          else if (r < 0.8) add(LAMP(), TRACK + side * (110 + R() * 20), genTo);
          else add(TREE(0.8 + R() * 0.4), TRACK + side * (150 + R() * 300), genTo);
          continue;
        }
        scen(TRACK + side * (120 + R() * 420), genTo);
      }
    }
  }

  // ---------- the route: one stop per correct answer ----------
  // Stops cycle through passengers on, crates loaded, passengers off, crates unloaded; with a goal
  // of 4 or more, the stop halfway is a junction where the train turns onto a branch line.
  const carY = kind => (kind === 'load' || kind === 'unload' ? FLAT_Y : PASS_Y);
  function kindsFor(n) {
    const cyc = ['board', 'load', 'off', 'unload'],
      half = n >= 4 ? Math.floor(n / 2) : -1,
      out = [];
    let c = 0;
    for (let k = 0; k < n; k++) out.push(k === half ? 'switch' : cyc[c++ % 4]);
    return out;
  }
  function station(k, y, kind) {
    const side = k % 2 ? 1 : -1,
      st = { k, y, side, kind, people: [], crates: [] },
      n0 = objs.length;
    if (kind === 'switch') {
      st.cy = y + 260;
      st.r = 260;
      st.stand = add(STAND(), TRACK - side * 72, y + 240);
      st.stand.el.dataset.job = '1';
      st.sig = add(SIGNAL(), TRACK - side * 80, y + 330);
    } else {
      const cargo = kind === 'load' || kind === 'unload',
        px = TRACK + side * (cargo ? 140 : 120),
        pw = cargo ? 160 : 120,
        pc = cargo ? y : y - 60;
      add(
        `<div class="trFl" style="left:${-pw / 2}px;top:-170px;width:${pw}px;height:340px;background:#c9ccd4;border:4px solid #e6e8ee;border-radius:6px"></div>` +
          box(pw, 340, 10, ['#c9ccd4', '#9aa1b0', '#aab0bd']),
        px,
        pc
      );
      add(SIGN(k), TRACK + side * (cargo ? 205 : 165), pc + 150, 10);
      // passengers wait beside the passenger car, near its doors
      if (kind === 'board')
        for (let i = 0; i < 4; i++)
          st.people.push(
            add(
              PERSON(PCOL[(k * 3 + i) % 8], i === 1 ? '#8a5a35' : ''),
              TRACK + side * (92 + (i >> 1) * 28),
              y + DOOR_DY[i % 2] + (i >> 1 ? 14 : -10),
              10
            )
          );
      // a forklift parked behind; at a loading stop, a pallet of three crates
      if (cargo) {
        st.fl = add(FORKLIFT(side > 0), TRACK + side * 215, y - 110, 10);
        st.fl.lift = 0;
        if (kind === 'load') {
          st.crates.push(add(PALLET(), TRACK + side * 130, y, 10));
          for (let i = 0; i < 3; i++) st.crates.push(add(CRATE(), TRACK + side * 130, y + (i - 1) * 44, 17));
        }
      }
    }
    st.objs = objs.slice(n0);
    stops.push(st);
  }
  function buildRoute(n) {
    const kinds = kindsFor(n);
    let y = 0;
    kinds.forEach((kind, k) => {
      y += k && kinds[k - 1] === 'switch' ? AFTER_TURN : STOP_GAP;
      station(k, y, kind);
    });
  }

  // ---------- the turn onto a branch line ----------
  // Straight up to the junction J, an even curve of length C turning by th, then straight on.
  function turnPath(s) {
    const T = turn,
      Rr = T.C / T.th;
    if (s <= 0) return { x: TRACK, y: T.J + s, phi: 0 };
    if (s <= T.C) {
      const a = s / Rr;
      return { x: TRACK + T.sd * Rr * (1 - Math.cos(a)), y: T.J + Rr * Math.sin(a), phi: T.sd * a };
    }
    const d = s - T.C;
    return {
      x: TRACK + T.sd * (Rr * (1 - Math.cos(T.th)) + d * Math.sin(T.th)),
      y: T.J + Rr * Math.sin(T.th) + d * Math.cos(T.th),
      phi: T.sd * T.th,
    };
  }
  // Built when the train pulls up at the junction: the branch is drawn curving away ahead.
  function buildTurn(st) {
    const sd = st.side,
      th = 0.62,
      C = 1100,
      J = dist + TRAIN_Y + 330;
    turn = { J, C, th, sd, f: null };
    const ahead = stops.filter(s2 => s2.k > st.k);
    ahead.forEach(s2 => s2.objs.forEach(o => (o.hide = true))); // they sit on the new line: hidden until we're on it
    const keep = new Set(stops.flatMap(s2 => s2.objs));
    objs.slice().forEach(o => {
      if (!o.ride && !keep.has(o) && o.y > J - 200) drop(o);
    });
    sceneryLimit = -1;
    // the main line carries straight on; the branch curves away. The everyday rail strip hides meanwhile.
    for (let y = dist - 600; y < J + 4400; y += 400) add(TRACKSEG(404), TRACK, y + 200);
    const pts = [];
    for (let s0 = -200; s0 < C; s0 += 50) {
      const p = turnPath(s0 + 25);
      add(TRACKSEG(53, p.phi), p.x, p.y).branch = true;
      pts.push(p);
    }
    for (let s0 = C; s0 < C + 4000; s0 += 400) {
      const p = turnPath(s0 + 200);
      add(TRACKSEG(404, p.phi), p.x, p.y).branch = true;
      pts.push(p);
    }
    strip(false);
    // countryside along both lines, kept off both tracks and off the stations still to come
    const nearBranch = (x, y) => pts.some(p => Math.hypot(p.x - x, p.y - y) < 170),
      nearMain = (x, y) => Math.abs(x - TRACK) < 150 && y > J - 300,
      nearStop = (s, side) => ahead.some(s2 => Math.abs(s2.y - (J + s)) < 360 && s2.side === side);
    for (let s0 = 120; s0 < C + 3600; s0 += 100 + R() * 60) {
      const p = turnPath(s0),
        nx = Math.cos(p.phi),
        ny = -Math.sin(p.phi);
      for (const side of [-1, 1]) {
        if (nearStop(s0, side)) continue;
        const off = 125 + R() * 420,
          x = p.x + side * off * nx,
          y = p.y + side * off * ny;
        if (!nearMain(x, y)) scen(x, y);
      }
    }
    for (let y = J + 150; y < J + 4200; y += 120 + R() * 80)
      for (const side of [-1, 1]) {
        const x = TRACK + side * (125 + R() * 420);
        if (!nearBranch(x, y)) scen(x, y);
      }
    turn.genEnd = J + C + 3600;
    turn.f = turnPath(dist + TRAIN_Y - J);
    dirty = true;
  }
  // Once round the curve: the new line becomes the straight one again.
  function endTurn() {
    objs.slice().forEach(o => {
      if (o.ride || o.hide) return;
      if (o.branch) return drop(o);
      const [lx, py, tw] = view(o);
      o.x = lx;
      o.y = dist + py;
      o.rot = (o.rot || 0) + tw;
    });
    stops.forEach(s2 => s2.objs.forEach(o => (o.hide = false)));
    genTo = turn.genEnd;
    sceneryLimit = Infinity;
    turn = null;
    strip(true);
    dirty = true;
  }
  const strip = on => [trGround.querySelector('#trBed'), $('#trTies'), $('#trRails')].forEach(e => (e.style.visibility = on ? '' : 'hidden'));

  // ---------- motion ----------
  function frame(t) {
    raf = 0;
    if (theme !== 'train') {
      // hidden (another channel was picked): stop until shown again, but finish any ride at once so a
      // reward waiting for it isn't held up
      if (moving) {
        const m = moving;
        dist = m.to;
        moving = null;
        dirty = true;
        m.done();
      }
      return;
    }
    const dt = Math.min(0.1, (t - (lastT || t)) / 1000);
    lastT = t;
    if (moving) {
      const m = moving;
      if (m.t0 == null) {
        m.t0 = t;
        m.from = dist;
      }
      const k = Math.min(1, (t - m.t0) / m.ms),
        e =
          m.ease === 'in'
            ? k * k
            : m.ease === 'lin'
              ? k
              : m.ease === 'out'
                ? 1 - (1 - k) * (1 - k)
                : k < 0.5
                  ? 4 * k * k * k
                  : 1 - Math.pow(-2 * k + 2, 3) / 2,
        prev = dist;
      dist = m.from + (m.to - m.from) * e;
      speed = (dist - prev) / Math.max(dt, 0.001);
      if (t - (m.lastChuff || 0) > Math.max(150, 90000 / Math.max(speed, 60))) {
        m.lastChuff = t;
        chuff(0, 0.12);
        puff(false);
      }
      dirty = true;
      if (k >= 1) {
        dist = m.to;
        moving = null;
        speed = 0;
        m.done();
      }
    }
    if (finale && finale.phase === 'A') {
      const rel = finale.portal.y - dist;
      trDark.style.opacity = Math.max(0, Math.min(1, (230 - rel) / 170));
    }
    if (turn) {
      turn.f = turnPath(dist + TRAIN_Y - turn.J);
      if (dist + TRAIN_Y - turn.J > turn.C + 80) endTurn();
    }
    if (dirty) {
      trGround.style.backgroundPositionY = dist + 'px';
      $('#trTies').style.backgroundPositionY = dist + 'px';
      objs.forEach(place);
      scenery(dist + 3600);
      dirty = false;
    } else objs.forEach(o => o.dirty && place(o));
    ringFollow();
    raf = requestAnimationFrame(frame);
  }
  function loop() {
    if (!raf && theme === 'train') raf = requestAnimationFrame(frame);
  }
  const go = (to, ms, ease) => new Promise(res => ((moving = { to, ms, ease, done: res }), loop()));
  function tween(ms, fn) {
    const t0 = performance.now(),
      g0 = gen;
    return new Promise(res => {
      const step = t => {
        if (g0 !== gen) return res();
        const k = Math.min(1, (t - t0) / ms),
          e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        fn(e, k);
        if (k < 1) requestAnimationFrame(step);
        else res();
      };
      requestAnimationFrame(step);
    });
  }
  // move objects together by (dx,dy,dz)
  function shift(list, dx, dy, dz, ms) {
    const s0 = list.map(o => [o.x, o.y, o.z || 0]);
    return tween(ms, e =>
      list.forEach((o, i) => {
        o.x = s0[i][0] + dx * e;
        o.y = s0[i][1] + dy * e;
        o.z = s0[i][2] + dz * e;
        o.dirty = true;
      })
    );
  }
  async function hopTo(o, x, y, z, ms, arc) {
    const fx = o.x,
      fy = o.y,
      fz = o.z || 0;
    o.el.classList.add('trWalk');
    await tween(ms, (e, k) => {
      o.x = fx + (x - fx) * e;
      o.y = fy + (y - fy) * e;
      o.z = fz + (z - fz) * e + (arc || 0) * Math.sin(Math.PI * k);
      o.dirty = true;
    });
    o.el.classList.remove('trWalk');
  }
  function lift(fl, h, ms, load) {
    const a = fl.lift,
      L = load ? [].concat(load) : [],
      z0 = L.map(o => o.z);
    return tween(ms, e => {
      fl.lift = a + (h - a) * e;
      fl.el.querySelector('.fork').setAttribute('transform', `translate(0 ${-fl.lift})`);
      L.forEach((o, i) => {
        o.z = z0[i] + (h - a) * e;
        o.dirty = true;
      });
    });
  }
  const fadeBb = (o, inn, ms) =>
    o.el
      .querySelector('.trBb')
      .animate(
        inn
          ? [
              { opacity: 0, filter: 'brightness(.4)' },
              { opacity: 1, filter: 'brightness(1)' },
            ]
          : [
              { opacity: 1, filter: 'brightness(1)' },
              { opacity: 0, filter: 'brightness(.4)' },
            ],
        { duration: ms, fill: 'forwards' }
      ).finished;

  // ---------- jobs at the stops ----------
  async function doJob(st, byChild) {
    if (!job || job.st !== st || job.done) return job && job.running;
    job.done = true;
    trRing.classList.remove('on');
    if (byChild) {
      logTap('train job: ' + JOB_NAME[st.kind]);
      ding(0.1);
    }
    const g0 = gen;
    job.running = (async () => {
      const side = st.side,
        doorAt = dy => dist + PASS_Y + dy,
        edge = TRACK + side * 64;
      if (st.kind === 'board') {
        // everyone uses the side doors at once: the nearer door, a second person just behind the first
        doors(true);
        await wait(250);
        await Promise.all(
          st.people.map(async (p, i) => {
            await wait((i >> 1) * 260);
            await hopTo(p, edge, doorAt(DOOR_DY[i % 2]), 10, 520);
            tone(660 + i * 90, 0, 0.07, 'triangle', 0.05);
            await fadeBb(p, false, 220);
            p.hide = true;
          })
        );
        await wait(200);
        doors(false);
      }
      if (st.kind === 'off') {
        doors(true);
        await wait(250);
        await Promise.all(
          [0, 1, 2, 3].map(async i => {
            const dy = DOOR_DY[i % 2];
            await wait((i >> 1) * 260);
            if (g0 !== gen) return;
            const p = add(PERSON(PCOL[(st.k + i * 2) % 8], i === 0 ? '#e63946' : i === 3 ? '#3a86ff' : ''), edge, doorAt(dy), 10);
            st.objs.push(p);
            fadeBb(p, true, 220);
            tone(880 - i * 70, 0, 0.07, 'triangle', 0.05);
            await wait(200);
            await hopTo(p, TRACK + side * (96 + (i >> 1) * 30), doorAt(dy) + (i % 2 ? 24 : -24), 10, 520);
            p.el.classList.add('trWave');
          })
        );
        await wait(200);
        doors(false);
      }
      if (st.kind === 'switch') {
        // lever over, target turns green, clunk, signal goes green
        st.stand.el.querySelector('.lever').style.transform = 'rotate(40deg)';
        await wait(300);
        tone(110, 0, 0.12, 'square', 0.08);
        chuff(0, 0.25);
        st.stand.el.querySelector('.tgt').setAttribute('fill', '#2ecc71');
        await wait(350);
        st.sig.el.querySelector('.sr').setAttribute('fill', '#4a1d1d');
        st.sig.el.querySelector('.sg').setAttribute('fill', '#3dff7a');
        tone(880, 0, 0.1, 'sine', 0.05);
        await wait(300);
      }
      if (st.kind === 'load' || st.kind === 'unload') {
        const fl = st.fl,
          CLEAR = TRACK + side * 210; // far enough out that the forks clear the crates
        beep();
        if (st.kind === 'load') {
          const P = st.crates,
            pal = P[0];
          await shift([fl], CLEAR - fl.x, 0, 0, 260);
          await shift([fl], 0, pal.y - fl.y, 0, 420);
          await shift([fl], pal.x + side * 33 - fl.x, 0, 0, 340); // forks under the pallet
          await lift(fl, 14, 300, P); // all three crates at once
          await shift([fl, ...P], TRACK + side * 104 - fl.x, 0, 0, 760); // to the flatcar
          await shift(P, TRACK - pal.x, 0, -4, 460); // slide the pallet on
          tone(220, 0, 0.1, 'sine', 0.12);
          if (g0 !== gen) return;
          P.forEach(o => {
            o.ride = true;
            o.ry = o.y - dist;
            onTrain.push(o);
          });
          await lift(fl, 0, 220);
        } else if (onTrain.length) {
          const P = onTrain.splice(0);
          P.forEach(o => {
            o.ride = false;
            o.y = dist + o.ry;
            st.objs.push(o);
          });
          await shift([fl], CLEAR - fl.x, 0, 0, 260);
          await shift([fl], 0, P[0].y - fl.y, 0, 420);
          await shift([fl], TRACK + side * 104 - fl.x, 0, 0, 460);
          await lift(fl, 14, 240);
          await shift(P, TRACK + side * 71 - P[0].x, 0, 4, 460); // pallet onto the forks
          tone(330, 0, 0.1, 'sine', 0.1);
          await shift([fl, ...P], side * 60, 0, 0, 640); // back away and set it down
          await lift(fl, 0, 300, P);
        }
        beep();
        await shift([fl], CLEAR - fl.x, 0, 0, 300);
        await shift([fl], TRACK + side * 215 - fl.x, dist + FLAT_Y - 110 - fl.y, 0, 500);
      }
    })();
    return job.running;
  }
  // a job's end state, without the show (switching channels mid-game, ending previews)
  function quietJob(st) {
    if (st.kind === 'board') st.people.forEach(p => (p.hide = true));
    if (st.kind === 'load') {
      st.crates.forEach((o, i) => {
        o.ride = true;
        o.x = TRACK;
        o.ry = FLAT_Y + (i ? (i - 2) * 44 : 0);
        o.z = i ? 26 : 20;
        onTrain.push(o);
      });
    }
    if (st.kind === 'unload') onTrain.splice(0).forEach(drop);
  }
  // the glowing ring sits over the thing to tap
  function jobTarget(st) {
    if (st.kind === 'board') return st.people[1] && st.people[1].el.querySelector('.trBb');
    if (st.kind === 'off') return PASS;
    if (st.kind === 'switch') return st.stand.el.querySelector('.trBb');
    if (st.kind === 'load') return st.crates[0] && st.crates[0].el;
    return st.fl.el.querySelector('.trBb');
  }
  function ringFollow() {
    if (!trRing.classList.contains('on') || !job) return;
    const el = jobTarget(job.st);
    if (!el) return;
    const r = el.getBoundingClientRect(),
      w = trWorld.getBoundingClientRect(),
      d = Math.max(84, Math.min(190, Math.max(r.width, r.height) * 1.25));
    trRing.style.left = r.left - w.left + r.width / 2 + 'px';
    trRing.style.top = r.top - w.top + r.height / 2 + 'px';
    trRing.style.width = trRing.style.height = d + 'px';
  }
  function arrive(st) {
    at = st.k;
    if (st.kind === 'switch') buildTurn(st);
    job = { st, done: false, running: null };
    if (!ending && !(st.kind === 'unload' && !onTrain.length)) trRing.classList.add('on');
    else job.done = true;
    ringFollow();
  }

  // ---------- a correct answer: on to the next stop ----------
  async function rideTo(k) {
    const g0 = gen;
    if (job && !job.done) await doJob(job.st, false); // a job left undone is done as the train leaves
    else if (job && job.running) await job.running;
    if (g0 !== gen || k <= at || !stops[k]) return;
    const st = stops[k],
      from = at;
    whistle(0, 0.6);
    await wait(450);
    const target = st.y - carY(st.kind),
      far = from >= 0 && stops[from].kind === 'switch';
    await go(target, far ? 5600 : 2800);
    if (g0 !== gen) return;
    if (turn) endTurn(); // in case the curve ended right at the platform
    arrive(st);
    whistle(0, 0.25);
  }
  function reward(tile) {
    const g0 = gen,
      k = Math.min(GAME.good(), stops.length) - 1;
    loop();
    return new Promise(res => {
      const done = () => res(250);
      flyFood(
        tile,
        () => {
          if (g0 !== gen) return done();
          rideTo(k).then(done, done);
        },
        { svg: COAL_SVG, target: () => cars[0].el.getBoundingClientRect(), noMouth: 1 }
      );
    });
  }

  // ---------- endings ----------
  function camSet(v) {
    const s = trWorld.style;
    [
      ['--k', v[0]],
      ['--tilt', v[1] + 'deg'],
      ['--persp', v[2] + 'px'],
      ['--po', v[3] + '%'],
      ['--gb', v[4] + 'px'],
      ['--hz', v[5] + '%'],
    ].forEach(([a, b]) => s.setProperty(a, b));
  }
  const camTo = (to, ms) => tween(ms, e => camSet(CAM0.map((v, i) => v + (to[i] - v) * e)));
  function mountain(T) {
    const portal = add(PORTAL(), TRACK, T);
    [
      [-1, 300, 260, '#6b7a62', 0],
      [1, 300, 240, '#6b7a62', 0],
      [-1, 560, 360, '#7d8a73', 1],
      [1, 620, 420, '#7d8a73', 1],
      [-1, 900, 300, '#66745d', 0],
      [1, 960, 330, '#66745d', 1],
    ].forEach(([sd, dx, h, c, sn], i) => add(PEAK(h * 1.5, h, c, sn), TRACK + sd * dx, T + 20 + i * 12));
    return portal;
  }
  function lamps() {
    for (const side of [-1, 1]) {
      const el = document.createElement('div');
      el.className = 'trLamp';
      trDark.appendChild(el);
      el.animate(
        [
          { transform: 'translate(0,0) scale(.15)', opacity: 0 },
          { opacity: 1, offset: 0.25 },
          { transform: `translate(${side * 600}px,240px) scale(3.4)`, opacity: 1 },
        ],
        { duration: 650, easing: 'cubic-bezier(.55,0,1,1)' }
      ).onfinish = () => el.remove();
    }
  }
  function confetti(n) {
    const h = trWorld.offsetHeight;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('div');
      el.className = 'trConf';
      el.style.left = Math.random() * 100 + '%';
      el.style.background = PCOL[i % 8];
      trFx.appendChild(el);
      const dx = (Math.random() - 0.5) * 120,
        rot = Math.random() * 900 - 450;
      el.animate(
        [{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${dx}px,${h + 40}px) rotate(${rot}deg)` }],
        {
          duration: 2600 + Math.random() * 1800,
          delay: Math.random() * 900,
          easing: 'cubic-bezier(.3,.1,.7,1)',
          fill: 'both',
        }
      ).onfinish = () => el.remove();
    }
  }
  function burst(x, y, n) {
    const cols = ['#ffd23f', '#e63946', '#3a86ff', '#8fd14f', '#ff8c42', '#fff'];
    for (let i = 0; i < n; i++) {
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
      later(1150, () => b.remove());
    }
  }
  function cancelTurn() {
    objs.slice().forEach(o => !o.ride && o.branch && drop(o));
    stops.forEach(s2 => s2.objs.forEach(o => (o.hide = false)));
    turn = null;
    sceneryLimit = Infinity;
    strip(true);
  }
  // Into the mountain tunnel and out at the big city station. Resolves with ms until the end screen.
  async function tunnelToCity(fireworks) {
    const g0 = gen;
    finale = { phase: 'start' };
    if (turn) cancelTurn();
    whistle(0, 1.2);
    for (let i = 0; i < 6; i++) later(i * 120, () => puff(true));
    camTo(CAMF, 1400);
    await wait(700);
    if (g0 !== gen) return 0;
    // stations still ahead go; open country runs up to the mountain
    const T = dist + TRAIN_Y + 1400;
    objs.slice().forEach(o => !o.ride && o.y > dist + TRAIN_Y + 260 && drop(o));
    stops = stops.filter(s => s.y <= dist + TRAIN_Y + 260);
    genTo = dist + TRAIN_Y + 260;
    sceneryLimit = T - 260;
    finale.portal = mountain(T);
    finale.phase = 'A';
    // speeding up into the mountain, fast at the dark arch
    const D1 = T + 100 - dist,
      MS1 = 3800;
    await go(dist + D1, MS1, 'in');
    if (g0 !== gen) return 0;
    const v = (2 * D1) / MS1; // px per ms at the end
    // inside: dark, lamps rushing past, an echoing whistle; the city is built meanwhile
    finale.phase = 'B';
    trDark.style.opacity = 1;
    objs.slice().forEach(o => !o.ride && drop(o));
    whistle(0, 0.5);
    whistle(0.35, 0.5);
    const lampT = setInterval(lamps, 170);
    timers.push(lampT);
    const MS2 = 2200,
      MS3 = 3400,
      stopAt = dist + v * MS2 + (v * MS3) / 2;
    city = true;
    trWorld.classList.add('city');
    sceneryLimit = Infinity;
    genTo = dist + v * MS2 - 300;
    trHills.innerHTML = [...Array(26)]
      .map((_, i) => {
        const w = 26 + ((i * 37) % 30),
          h = 30 + ((i * 53) % 60);
        return `<rect x="${i * 39 - 10}" y="${100 - h}" width="${w}" height="${h}" fill="${i % 2 ? '#b07aa0' : '#9b6b93'}"/>`;
      })
      .join('');
    const cy = stopAt + TRAIN_Y;
    stops.push({ y: cy, side: 0, r: 420, kind: 'city', objs: [] });
    for (const side of [-1, 1]) {
      const px = TRACK + side * 130;
      add(
        '<div class="trFl" style="left:-70px;top:-330px;width:140px;height:660px;background:#d8cfc4;border:4px solid #f1ebe3;border-radius:6px"></div>' +
          box(140, 660, 10, ['#d8cfc4', '#a89d90', '#b7ac9f']),
        px,
        cy
      );
      for (let i = 0; i < 6; i++) {
        const p = add(PERSON(PCOL[(i * 3 + (side > 0 ? 1 : 0)) % 8], ''), px + side * (i % 2 ? 18 : -10), cy - 150 + i * 78, 10);
        p.el.classList.add('trWave');
        p.el.querySelector('.arm').style.animationDelay = i * 0.07 + 's';
      }
    }
    add(BUNTING(), TRACK, cy + 400);
    go(dist + v * MS2, MS2, 'lin');
    // the light at the end grows, then floods the screen
    await wait(MS2 - 1300);
    trExit.animate(
      [
        { opacity: 0, transform: 'scale(.3)' },
        { opacity: 1, transform: 'scale(4)' },
      ],
      { duration: 1000, easing: 'ease-in', fill: 'forwards' }
    );
    await wait(1000);
    trExit.animate(
      [
        { opacity: 1, transform: 'scale(4)' },
        { opacity: 1, transform: 'scale(70)' },
      ],
      { duration: 400, easing: 'ease-in', fill: 'forwards' }
    );
    await new Promise(r => {
      const c = () => (moving && g0 === gen ? requestAnimationFrame(c) : r());
      c();
    });
    clearInterval(lampT);
    if (g0 !== gen) return 0;
    // out into the evening city, slowing to the big station
    finale.phase = 'C';
    trDark.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-out', fill: 'forwards' }).onfinish =
      () => {
        trDark.getAnimations().forEach(a => a.cancel());
        trDark.style.opacity = 0;
        trExit.getAnimations().forEach(a => a.cancel());
      };
    await go(stopAt, MS3, 'out');
    if (g0 !== gen) return 0;
    whistle(0, 1.1);
    for (let i = 0; i < 8; i++) later(i * 120, () => puff(true));
    confetti(90);
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.15 + i * 0.13, 0.25, 'triangle', 0.07));
    finale.phase = 'done';
    if (!fireworks) return 2000;
    const w = trWorld.offsetWidth,
      h = trWorld.offsetHeight;
    [0, 1, 2, 3, 4, 5].forEach(i =>
      later(700 + i * 420, () => {
        burst(w * (0.2 + Math.random() * 0.6), h * (0.08 + Math.random() * 0.22), 30);
        sweep(300, 1400, 0.3, 'sine', 0.05);
        noiseBurst(0.25, 0.12, 0.3);
      })
    );
    return 3800;
  }
  function finish(perfect, mode) {
    ending = true;
    trRing.classList.remove('on');
    loop();
    if (!perfect) {
      toot();
      return 900;
    }
    app.classList.add('biting');
    return tunnelToCity(mode === 'fireworks');
  }

  // ---------- starting over, and drawing progress ----------
  // The view is always 820 tall, scaled to the screen's height, and as wide as the screen's shape
  // needs: every screen frames the train the same, and wider ones see more countryside.
  function fit() {
    const r = trWorld.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const sc = r.height / VH;
    trView.style.width = r.width / sc + 'px';
    trView.style.transform = `translateX(-50%) scale(${sc})`;
  }
  function reset() {
    gen++;
    timers.splice(0).forEach(clearTimeout); // clears the lamp interval too
    app.classList.remove('biting');
    trW.innerHTML = '';
    trFx.innerHTML = '';
    trDark.getAnimations().forEach(a => a.cancel());
    trExit.getAnimations().forEach(a => a.cancel());
    trDark.style.opacity = 0;
    [...trDark.querySelectorAll('.trLamp')].forEach(e => e.remove());
    trRing.classList.remove('on');
    trWorld.classList.remove('city');
    trHills.innerHTML = HILLS;
    objs = [];
    cars = [];
    stops = [];
    onTrain = [];
    dist = 0;
    genTo = 0;
    sceneryLimit = Infinity;
    city = false;
    turn = null;
    moving = null;
    speed = 0;
    job = null;
    at = -1;
    ending = false;
    finale = null;
    rnd = 7;
    strip(true);
    camSet(CAM0);
    buildTrain();
    buildRoute(GAME.goal(8));
    scenery(dist + 3600);
    dirty = true;
    fit();
    loop();
  }
  // Where the train should be for the answers so far, without the show.
  function sync() {
    if (ending) return;
    reset();
    const good = Math.min(GAME.good(), stops.length);
    for (let k = 0; k < good - 1; k++) quietJob(stops[k]);
    if (good > 0) {
      const st = stops[good - 1];
      dist = st.y - carY(st.kind);
      genTo = Math.max(genTo, dist - 600);
      scenery(dist + 3600);
      arrive(st);
    }
    dirty = true;
  }

  // ---------- taps on the scene ----------
  trRing.addEventListener('pointerdown', e => {
    e.stopPropagation();
    ac();
    if (job && !job.done && !ending) doJob(job.st, true);
  });
  trWorld.addEventListener('pointerdown', e => {
    const t = e.target;
    if (t.closest && t.closest('[data-job]') && job && !job.done && !ending) {
      ac();
      doJob(job.st, true);
      return;
    }
    if (t.closest && t.closest('[data-tap="train"]')) {
      ac();
      toot();
      logTap('whistle');
      return;
    }
    const cow = t.closest && t.closest('.trCow');
    if (cow) {
      ac();
      retrigger(cow, 'trMoo', 900);
      sweep(190, 140, 0.9, 'sawtooth', 0.05);
      sweep(380, 280, 0.9, 'sine', 0.03);
      logTap('cow');
    }
  });
  addEventListener('resize', fit);

  // for tests
  window.__train = {
    at: () => at,
    job: () => (job && !job.done ? job.st.kind : null),
    loaded: () => onTrain.length,
    stops: () => stops.map(s => s.kind),
    turning: () => !!turn,
    phase: () => finale && finale.phase,
  };
  return { reset, sync, reward, finish, fit, loop };
})();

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

registerChannel('train', {
  name: 'Train',
  thumb: `<rect width="160" height="100" fill="#bfe8ff"/><circle cx="136" cy="18" r="9" fill="#ffd23f"/><path d="M0 58Q30 34 62 50T124 44T160 48V100H0Z" fill="#a5d88d"/><path d="M0 70Q40 56 90 66T160 62V100H0Z" fill="#8cc97a"/><rect x="2" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="14" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="26" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="38" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="50" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="62" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="74" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="86" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="98" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="110" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="122" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="134" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="146" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><rect x="158" y="80" width="4" height="10" rx="1" fill="#8a5a2b"/><path d="M0 82H160M0 88H160" stroke="#8e97aa" stroke-width="2.5"/><g><circle cx="60" cy="22" r="5" fill="#fff" opacity=".9"/><circle cx="68" cy="14" r="6.5" fill="#fff" opacity=".8"/><circle cx="78" cy="8" r="8" fill="#fff" opacity=".7"/><rect x="54" y="30" width="10" height="16" rx="2" fill="#33334a"/><rect x="51" y="28" width="16" height="5" rx="2" fill="#4a4a5e"/><rect x="44" y="44" width="44" height="26" rx="11" fill="#e63946"/><rect x="44" y="56" width="44" height="14" rx="6" fill="#c9343a"/><rect x="50" y="46" width="30" height="4" rx="2" fill="#ff8c7f"/><circle cx="44" cy="57" r="9" fill="#ffd23f"/><circle cx="44" cy="57" r="5" fill="#fff6c2"/><rect x="86" y="30" width="34" height="40" rx="5" fill="#3a86ff"/><rect x="86" y="62" width="34" height="8" rx="3" fill="#2f6fd6"/><rect x="92" y="36" width="22" height="14" rx="4" fill="#bfe9ff"/><rect x="82" y="26" width="42" height="7" rx="3" fill="#33334a"/><path d="M30 72L42 62V74Z" fill="#9aa3b5"/><g fill="#33334a"><circle cx="56" cy="76" r="8"/><circle cx="76" cy="76" r="8"/><circle cx="104" cy="74" r="10"/></g><g fill="#cfd6e4"><circle cx="56" cy="76" r="3"/><circle cx="76" cy="76" r="3"/><circle cx="104" cy="74" r="4"/></g><path d="M56 76H104" stroke="#9aa3b5" stroke-width="3"/></g>`,
  label: 'Train cam 7',
  lead: 'Listen carefully and drive the train!',
  win: 'All aboard! We made it!',
  soso: 'Great driving!',
  again: 'Ride again',
  endings: [
    ['tunnel', 'Tunnel to the big city'],
    ['fireworks', 'Big city fireworks'],
  ],
  init() {
    TRAIN_RIDE.reset();
  },
  reset() {
    TRAIN_RIDE.reset();
  },
  sync() {
    TRAIN_RIDE.sync();
  },
  idle() {
    TRAIN_RIDE.reset();
  },
  reward(tile) {
    return TRAIN_RIDE.reward(tile);
  },
  music() {
    return playSong(TRAIN_POLKA);
  },
  pickEnding(perfect) {
    if (!perfect) return '';
    return Math.random() < 0.15 ? 'fireworks' : 'tunnel';
  },
  finish(perfect, mode) {
    return TRAIN_RIDE.finish(perfect, mode);
  },
});
