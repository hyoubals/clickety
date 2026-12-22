// ================= train channel =================
// You ride along just above a little train. Each first-try correct answer sends it on to the next
// stop; a wrong answer leaves it waiting at the platform. Every stop has a job: passengers get on
// or off through the side doors, a forklift loads or unloads a pallet of crates, or (once, partway)
// a switch is thrown and the train turns off the main line onto a branch. In play time the
// job wiggles; the child can tap it, and a job left undone is done for them as the train leaves. A perfect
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
    trW = $('#trW'),
    trFar = $('#trFar'),
    trTunnel = $('#trTunnel'),
    trFace = $('#trFace'),
    trHills = $('#trHills'),
    trDark = $('#trDark'),
    trGlare = $('#trGlare'),
    trTurf = $('#trTurf'),
    trTies = $('#trTies'),
    trFx = $('#trFx'),
    trJob = $('#trJob');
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
  // the finale's route: T is the mountain face, TUN the tunnel's length, BLOCK one city block and its cross street
  const TUN = 2400,
    TUN_W = 130,
    BLOCK = 680,
    CAM_Y = -174; // where the finale camera sits, from dist
  const HILLS =
    '<path d="M0 100L70 58L130 84L215 30L290 76L345 52L420 88L520 60L590 82L690 26L770 74L835 48L905 80L1000 40V100Z" fill="#b9cfe0"/><path d="M0 100V60Q120 10 260 55T520 40T780 50T1000 35V100Z" fill="#a8d5a0"/><path d="M0 100V75Q160 45 330 72T700 62T1000 70V100Z" fill="#94c98a"/>';
  // the city's far skyline, in the haze
  const SKYLINE = [...Array(34)]
    .map((_, i) => {
      const w = 22 + ((i * 37) % 22),
        h = 34 + ((i * 53) % 64);
      return `<rect x="${i * 30 - 8}" y="${100 - h}" width="${w}" height="${h}" fill="${i % 2 ? '#d99a92' : '#cf8d8c'}"/>`;
    })
    .join('');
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
  // Things that lie on the ground (track, platforms, boxes) take its tilt. Upright drawings are put
  // straight at their spot in front of the camera, facing it, with their feet LIFT clear of the
  // ground's layers, so a platform doesn't cut through them (see inScene).
  const LIFT = 3.2;
  let tilt = (CAM0[1] * Math.PI) / 180;
  const onGround = (x, y, z, rot) =>
    `translate3d(0,${G_H}px,0) rotateX(var(--tilt,73deg)) translate3d(${x}px,${-y}px,${z}px) rotateZ(${rot || 0}rad)`;
  const upright = (x, y, z) => {
    z += LIFT;
    const c = Math.cos(tilt),
      sn = Math.sin(tilt);
    return `translate3d(${x}px,${G_H - y * c - z * sn}px,${z * c - y * sn}px)`;
  };
  function place(o) {
    o.dirty = false;
    if (o.hide) {
      o.el.style.display = 'none';
      return;
    }
    const [lx, py, tw] = view(o),
      rot = (o.rot || 0) + tw;
    o.el.style.transform = o.up ? upright(lx, py, o.z || 0) : onGround(lx, py, o.z || 0, rot);
    o.el.style.display = py < -400 || py > G_H ? 'none' : '';
    if (o.fade) {
      // far city things fade in out of the haze (on their leaves: fading a parent would flatten it)
      const a = Math.max(0, Math.min(1, (G_H - py) / 500));
      if (a !== o._a) {
        o._a = a;
        o.fade.forEach(e => (e.style.opacity = a));
      }
    }
  }
  // Five scenes stacked back to front, each sorted by depth only within itself: the ground
  // (#trSlab), far things (mountains, the city, a turn's tracks), the tunnel, the mountain's face
  // (later the station's arches), and #trW with the train and everything near it. Big things are kept apart because, to sort by
  // depth, Chrome cuts a drawing where another's plane passes through it, and a big one then loses
  // pieces.
  let scene = trW; // where add() puts things
  function inScene(root, fn) {
    const was = scene;
    scene = root;
    const r = fn();
    scene = was;
    return r;
  }
  function add(html, x, y, z, cls) {
    const el = document.createElement('div');
    el.className = 'trO' + (cls ? ' ' + cls : '');
    el.innerHTML = html;
    el.querySelectorAll('canvas[data-paint]').forEach(cv => {
      const p = paints[cv.dataset.paint],
        g = cv.getContext('2d');
      g.scale(p.res, p.res);
      g.translate(-p.x, -p.y);
      p.fn(g);
    });
    paints.length = 0;
    scene.appendChild(el);
    const o = { el, x, y, z: z || 0, up: !!el.querySelector(':scope > .trBb') };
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
  // A big picture, painted once (at res times its size) in pieces of at most 500 by 500, which the
  // browser can keep whole. add() does the painting.
  const paints = [];
  function canvas(w, h, res, style, fn, cls) {
    const nx = Math.ceil(w / 500),
      ny = Math.ceil(h / 500),
      pw = Math.ceil(w / nx),
      ph = Math.ceil(h / ny);
    let html = '';
    for (let r = 0; r < ny; r++)
      for (let q = 0; q < nx; q++) {
        const x = q * pw,
          y = r * ph,
          cw = Math.min(pw + 1, w - x), // one over, so no seam shows
          ch = Math.min(ph + 1, h - y);
        html += `<canvas data-paint="${paints.push({ res, fn, x, y }) - 1}" width="${Math.round(cw * res)}" height="${Math.round(ch * res)}" style="width:${cw}px;height:${ch}px;left:${x}px;top:${y}px"></canvas>`;
      }
    return `<div class="trPic ${cls || ''}" style="width:${w}px;height:${h}px;${style}">${html}</div>`;
  }
  const fillP = (g, d, c, rule) => {
      g.fillStyle = c;
      g.fill(new Path2D(d), rule || 'nonzero');
    },
    lineP = (g, d, c, w, dash) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.setLineDash(dash || []);
      g.stroke(new Path2D(d));
    };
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
  const PEAK = (w, h, c, snow) =>
    canvas(w, h, 1, `left:${-w / 2}px`, g => {
      fillP(g, `M0 ${h}L${w * 0.5} 0L${w} ${h}Z`, c);
      fillP(g, `M${w * 0.5} 0L${w} ${h}H${w * 0.62}L${w * 0.54} ${h * 0.5}Z`, 'rgba(0,0,0,.09)');
      if (snow) fillP(g, `M${w * 0.5} 0L${w * 0.62} ${h * 0.24}L${w * 0.55} ${h * 0.2}L${w * 0.5} ${h * 0.27}L${w * 0.44} ${h * 0.2}L${w * 0.38} ${h * 0.24}Z`, '#fff');
    }, 'trBb');
  // a wide drawing across the track, in pieces: x is this piece's middle
  const wall = (svg, w, h, x) =>
    `<div class="trBb" style="width:${w}px;height:${h}px;left:${(x || 0) - w / 2}px"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${svg}</svg></div>`;
  // The mountain the tunnel goes through, 1400 wide and 560 tall: rock, snow, and a stone arch round
  // a hole the shape of the tunnel lining behind it.
  const FACE = () =>
    canvas(1400, 560, 1.4, 'left:-700px', g => {
      const hole = 'M570 560V400A130 72 0 0 1 830 400V560';
      fillP(g, 'M0 560L90 430L170 400L300 210L390 180L560 40L700 0L850 60L960 170L1080 220L1210 380L1310 420L1400 560Z', '#7d8a73');
      fillP(g, 'M700 0L850 60L960 170L1080 220L1210 380L1310 420L1400 560H1080L990 400L900 330L820 180Z', '#6d7a64');
      fillP(g, 'M560 40L700 0L850 60L905 114L850 104L810 140L760 96L700 128L640 92L590 128L500 90Z', '#fff');
      fillP(g, 'M250 430l60-50 50 40 40-20 40 60zM960 500l50-60 70 50 40-10 40 60zM420 300l50-46 60 40zM880 290l50-30 40 44z', '#8f9c84');
      lineP(g, hole, '#b8ab90', 44);
      lineP(g, hole, '#94876c', 44, [3, 27]);
      fillP(g, hole + 'Z', '#3b3540');
      lineP(g, hole, '#5f5846', 5);
      g.globalCompositeOperation = 'destination-out';
      fillP(g, 'M590 562V416L630 346H770L810 416V562Z', '#000');
    }, 'trBb');
  // one length of tunnel lining: two walls, two slopes and a roof, in one flat colour each
  function LINING(len, i) {
    const shade = i % 2 ? ['#3b3540', '#332e39', '#2b2731'] : ['#4a424c', '#403944', '#352f3a'],
      a = Math.atan2(80, 46),
      sl = Math.ceil(Math.hypot(80, 46)),
      side = (sd, w, x, z, ang, c) =>
        `<i class="trLn" style="position:absolute;width:${w}px;height:${len + 1}px;left:${x}px;top:${-len / 2}px;background:${c};transform-origin:0 0;transform:translateZ(${z}px) rotateY(${sd * ang}rad)"></i>`;
    return (
      side(-1, 150, -TUN_W, 0, Math.PI / 2, shade[0]) +
      side(-1, 150, TUN_W, 0, Math.PI / 2, shade[0]) +
      side(-1, sl, -TUN_W, 148, a, shade[1]) +
      side(-1, sl, TUN_W, 148, Math.PI - a, shade[1]) +
      side(-1, 172, -86, 227, 0, shade[2]) +
      [-130, 60].map(x => `<i style="position:absolute;width:70px;height:${len + 1}px;left:${x}px;top:${-len / 2}px;background:#17141b;transform:translateZ(.3px)"></i>`).join('') +
      `<i style="position:absolute;width:120px;height:${len + 1}px;left:-60px;top:${-len / 2}px;background:rgba(8,7,14,.62);transform:translateZ(2.8px)"></i>`
    );
  }
  const TLAMP = () => '<div class="trBb trTl"></div>';

  // ---------- art: the big city ----------
  const WALLS = [
    ['#d9825b', '#b96a47'],
    ['#8fa3c4', '#7387aa'],
    ['#e0b070', '#c29456'],
    ['#a98bb8', '#8d709d'],
    ['#7fb0a8', '#66958d'],
    ['#c9737a', '#aa5a62'],
    ['#b9a48f', '#9b8773'],
  ];
  // a tower block beside the avenue: the wall along the track (shopfront below) and the end facing us
  function TOWER(sd, w, l, h, c, i) {
    const shop = ['#e63946', '#2a9d8f', '#ffb703', '#3a86ff'][i % 4],
      face = (fw, col, shops) => g => {
        g.fillStyle = col;
        g.fillRect(0, 0, fw, h);
        g.fillStyle = 'rgba(255,255,255,.18)';
        g.fillRect(0, 0, fw, 8);
        const cols = Math.floor((fw - 14) / 38),
          x0 = (fw - cols * 38 + 14) / 2;
        for (let y = 24; y < h - 78; y += 34)
          for (let q = 0; q < cols; q++) {
            g.fillStyle = R() < 0.55 ? ['#ffe9a8', '#ffd98a', '#fff1c9'][i % 3] : ['#5d6b92', '#6b7299'][i % 2];
            g.fillRect(x0 + q * 38, y, 24, 20);
          }
        if (!shops) return;
        // shops: lit glass, an awning, a dark step
        g.fillStyle = '#ffe7ad';
        g.fillRect(6, h - 40, fw - 12, 34);
        g.fillStyle = '#7a5b46';
        for (let x = 34; x < fw - 30; x += 62) g.fillRect(x, h - 40, 5, 34);
        for (let x = 6, q = 0; x < fw - 6; x += 12, q++) {
          g.fillStyle = q % 2 ? '#fff5e2' : shop;
          g.fillRect(x, h - 54, 12, 14);
        }
        g.fillStyle = '#33364a';
        g.fillRect(0, h - 6, fw, 6);
      };
    // both stand up off the ground on their bottom edge: one along the track, one across it
    return (
      canvas(l, h, 1.3, `left:0;bottom:${l / 2}px;transform-origin:0 100%;transform:rotateZ(${-sd * 90}deg) translateX(${sd > 0 ? -l : 0}px) rotateX(-90deg)`, face(l, c[1], true), 'trSide') +
      canvas(w, h, 1.3, `left:${sd > 0 ? 0 : -w}px;bottom:${-l / 2}px`, face(w, c[0], true), 'trWall')
    );
  }
  // a far-off tower on the skyline behind the station
  const SKY = (w, h, c, top) =>
    bb(
      `${top ? `<path d="M${w / 2 - 3} 60L${w / 2} 0L${w / 2 + 3} 60Z" fill="${c}"/><path d="M${w * 0.2} 96L${w * 0.32} 56H${w * 0.68}L${w * 0.8} 96Z" fill="${c}"/>` : ''}<rect y="${top ? 94 : 0}" width="${w}" height="${h}" fill="${c}"/>` +
        [...Array(Math.floor((h - 110) / 26))]
          .map((_, r) =>
            [...Array(Math.floor((w - 12) / 18))]
              .map((__, q) =>
                R() < 0.6 ? `<rect x="${9 + q * 18}" y="${108 + r * 26}" width="9" height="13" fill="#ffe9a8"/>` : ''
              )
              .join('')
          )
          .join(''),
      w,
      h
    );
  const AUTO = (c, taxi) =>
    box(38, 78, 15, [c, c, c]) +
    at3(0, 4, 15, box(32, 42, 13, [c, '#2b3a55', '#2b3a55'])) +
    at3(0, 39, 6, box(32, 2, 5, ['#ff5a4d', '#ff5a4d', '#ff5a4d'])) +
    (taxi ? at3(0, 2, 28, box(14, 6, 6, ['#fff', '#fff', '#fff'])) : '');
  const PLANTER = () =>
    bb(
      '<rect x="14" y="58" width="32" height="16" rx="3" fill="#8a7f78"/><rect x="27" y="40" width="6" height="20" fill="#7a5534"/><circle cx="30" cy="27" r="24" fill="#4c9a4a"/><circle cx="22" cy="20" r="10" fill="#69b75c"/>',
      60,
      74
    );
  const SLAMP = sd =>
    bb(
      `<rect x="28" y="22" width="5" height="108" fill="#3d4352"/><path d="M30 24Q30 8 ${sd > 0 ? 12 : 48} 10" fill="none" stroke="#3d4352" stroke-width="4"/><circle cx="${sd > 0 ? 11 : 49}" cy="14" r="10" fill="#ffe08a" opacity=".45"/><circle cx="${sd > 0 ? 11 : 49}" cy="14" r="5" fill="#fff6d0"/>`,
      60,
      130
    );
  // the station's canopy: a steel arch over the track and both platforms
  const TRUSS = i =>
    canvas(440, 262, 2, 'left:-220px', g => {
      lineP(g, 'M8 262V150A212 140 0 0 1 432 150V262', '#5a6b8c', 12);
      lineP(g, 'M26 160A194 122 0 0 1 414 160M8 150L70 92M432 150L370 92M120 44L150 62M320 44L290 62M220 10V38', '#8fa3c4', 4);
      [70, 145, 295, 370].forEach((x, q) => {
        const y = q % 3 ? 98 : 132;
        lineP(g, `M${x} ${y - 28}V${y}`, '#3d4352', 2);
        fillP(g, `M${x - 14} ${y}a14 14 0 1 0 28 0a14 14 0 1 0-28 0Z`, 'rgba(255,224,138,.4)');
        fillP(g, `M${x - 7} ${y}a7 7 0 1 0 14 0a7 7 0 1 0-14 0Z`, '#fff6d0');
      });
      if (!i) for (let q = 0; q < 10; q++) fillP(g, `M${110 + q * 22} 66h20l-10 20z`, PCOL[q % 8]);
    }, 'trBb');
  // the station itself: a grand front across the end of the line, with an arch the tracks run into
  const HALL = () => {
    const col = x => `<rect x="${x}" y="150" width="14" height="190" fill="#f3e6cf"/><rect x="${x - 3}" y="144" width="20" height="8" fill="#fff5e2"/>`,
      win = x =>
        `<path d="M${x} 300V212a21 21 0 0 1 42 0V300Z" fill="#ffd98a"/><path d="M${x + 21} 192V300M${x} 236H${x + 42}M${x} 268H${x + 42}" stroke="#b08a5a" stroke-width="3"/>`,
      wing = x0 =>
        `<rect x="${x0}" y="150" width="225" height="190" fill="#e3cfae"/><rect x="${x0}" y="132" width="225" height="20" fill="#f3e6cf"/><rect x="${x0}" y="126" width="225" height="8" fill="#6d9c94"/>${[0, 1, 2].map(i => win(x0 + 22 + i * 70)).join('')}${[0, 1, 2, 3].map(i => col(x0 + 2 + i * 69)).join('')}`,
      mid = `<rect x="225" y="100" width="310" height="240" fill="#ead8b8"/><path d="M215 104L380 22L545 104Z" fill="#6d9c94"/><path d="M247 98L380 34L513 98Z" fill="#f3e6cf"/>
  <rect x="225" y="100" width="310" height="36" fill="#1d2f55"/><text x="380" y="127" text-anchor="middle" font-size="27" font-weight="800" letter-spacing="5" fill="#ffd98a" font-family="Fredoka,system-ui,sans-serif">BIG CITY</text>
  <path d="M280 340V240a100 96 0 0 1 200 0V340Z" fill="#fff5e2"/><path d="M290 340V240a90 86 0 0 1 180 0V340Z" fill="#5a4038"/><path d="M290 240a90 86 0 0 1 180 0Z" fill="#ffd98a"/><path d="M380 154V240M335 166L356 240M425 166L404 240M290 240H470" stroke="#b08a5a" stroke-width="4"/>
  ${[...Array(13)].map((_, q) => `<path d="M${230 + q * 23.2} 138h21l-10 17z" fill="${PCOL[q % 8]}"/>`).join('')}<circle cx="380" cy="70" r="23" fill="#fff"/><circle cx="380" cy="70" r="23" fill="none" stroke="#1d2f55" stroke-width="4"/><path d="M380 70V55M380 70L391 75" stroke="#1d2f55" stroke-width="4" stroke-linecap="round"/>`;
    return wall(`${wing(0)}`, 226, 342, -267) + wall(`<g transform="translate(-535 0)">${wing(535)}</g>`, 226, 342, 267) + wall(`<g transform="translate(-215 0)">${mid}</g>`, 330, 342);
  };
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
    el.style.transform = onGround(TRACK, y, 4);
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
        { transform: `${upright(chim.x, chim.y, chim.z)} scale(${0.5 * s})` },
        { transform: `${upright(chim.x + dx, chim.y + 120, chim.z + 90)} scale(${1.8 * s})` },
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
    for (let y = dist - 600; y < J + 4400; y += 400) inScene(trFar, () => add(TRACKSEG(404), TRACK, y + 200));
    const pts = [];
    for (let s0 = -200; s0 < C; s0 += 50) {
      const p = turnPath(s0 + 25);
      inScene(trFar, () => add(TRACKSEG(53, p.phi), p.x, p.y)).branch = true;
      pts.push(p);
    }
    for (let s0 = C; s0 < C + 4000; s0 += 400) {
      const p = turnPath(s0 + 200);
      inScene(trFar, () => add(TRACKSEG(404, p.phi), p.x, p.y)).branch = true;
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
  const strip = on => [$('#trBed'), trTies, $('#trRails')].forEach(e => (e.style.visibility = on ? '' : 'hidden'));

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
          m.ease ? m.ease(k) : k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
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
    if (finale && finale.tick) finale.tick(dt);
    if (turn) {
      turn.f = turnPath(dist + TRAIN_Y - turn.J);
      if (dist + TRAIN_Y - turn.J > turn.C + 80) endTurn();
    }
    if (dirty) {
      // the grass and the ties slide by one repeat and start again (moving them is much cheaper than repainting)
      trTurf.style.transform = `translate3d(0,${dist % BLOCK}px,0)`;
      trTies.style.transform = `translate3d(0,${dist % 34}px,1px)`;
      objs.forEach(place);
      scenery(dist + 3600);
      dirty = false;
    } else objs.forEach(o => o.dirty && place(o));
    hints();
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
    trJob.classList.remove('on');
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
  // The things that do the job at a stop. In play time they wiggle, and #trJob (invisible, and
  // roomier than they are) is laid over them to catch the tap.
  function jobThings(st) {
    if (st.kind === 'board') return st.people.map(p => p.el);
    if (st.kind === 'off') return [PASS];
    if (st.kind === 'switch') return [st.stand.el];
    return (st.kind === 'load' ? st.crates : onTrain).map(c => c.el); // the pallet and its crates
  }
  let hinted = [];
  function hints() {
    const on = !!(job && !job.done && !ending && !moving && GAME.playTime());
    if (on === !!hinted.length) return;
    hinted.forEach(e => e.classList.remove('trHint'));
    hinted = on ? jobThings(job.st) : [];
    trJob.classList.toggle('on', on);
    if (!on) return;
    const w = trWorld.getBoundingClientRect();
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    hinted.forEach((e, i) => {
      e.querySelectorAll('.trBb,.trBox>i').forEach(q => {
        const r = q.getBoundingClientRect();
        x0 = Math.min(x0, r.left);
        y0 = Math.min(y0, r.top);
        x1 = Math.max(x1, r.right);
        y1 = Math.max(y1, r.bottom);
      });
      e.style.setProperty('--hd', (i % 4) * 0.13 + 's');
      e.classList.add('trHint');
    });
    const cx = (x0 + x1) / 2 - w.left,
      cy = (y0 + y1) / 2 - w.top;
    trJob.style.left = cx + 'px';
    trJob.style.top = cy + 'px';
    trJob.style.width = Math.max(84, x1 - x0 + 24) + 'px';
    trJob.style.height = Math.max(84, y1 - y0 + 24) + 'px';
  }
  function arrive(st) {
    at = st.k;
    if (st.kind === 'switch') buildTurn(st);
    job = { st, done: st.kind === 'unload' && !onTrain.length, running: null };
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
    tilt = (v[1] * Math.PI) / 180;
    dirty = true;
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
  // The ground's surface: plain-coloured strips, so the browser has nothing to paint or store (one
  // painted sheet this size used up its drawing memory, and other things lost pieces). It is one
  // BLOCK longer than the ground and slides by up to one BLOCK.
  function ground(town) {
    const strip = (x, y, w, h, c, z) =>
        `<i style="left:${x}px;bottom:${y}px;width:${w}px;height:${h}px;background:${c};transform:translateZ(${z}px)"></i>`,
      rows = f => [0, 1, 2, 3, 4, 5].map(b => f(b * BLOCK)).join('');
    let h = '';
    if (!town) {
      h = strip(0, 0, 4000, G_H + BLOCK, '#8fc75a', 0) + rows(y => strip(0, y + 170, 4000, 170, '#86bf52', 0.1) + strip(0, y + 510, 4000, 170, '#86bf52', 0.1));
    } else {
      // paving, a road with kerbs each side of the railway, and a cross street every block
      h = strip(0, 0, 4000, G_H + BLOCK, '#c9bbac', 0);
      for (const x of [TRACK - 358, TRACK + 222]) h += strip(x, 0, 136, G_H + BLOCK, '#efe8dc', 0.08) + strip(x + 8, 0, 120, G_H + BLOCK, '#6f727c', 0.16);
      h += rows(y => strip(0, y + 532, 4000, 148, '#efe8dc', 0.12) + strip(0, y + 540, 4000, 132, '#6f727c', 0.2));
    }
    trTurf.innerHTML = h;
  }
  // ---------- the finale's scenery ----------
  // Everything is built before the camera tilts up, and put away once it is behind us.
  function buildMountain(T) {
    const parts = [inScene(trFace, () => add(FACE(), TRACK, T - 34))]; // it faces us, so it leans back: its top meets the lining
    // the range either side, kept clear of the tunnel
    [
      [-1, 620, 330, '#8894a0', 1],
      [1, 640, 380, '#8894a0', 1],
      [-1, 1010, 420, '#95a2b0', 1],
      [1, 1060, 340, '#95a2b0', 1],
      [-1, 1420, 300, '#a3b1c0', 0],
      [1, 1450, 360, '#a3b1c0', 1],
    ].forEach(([sd, dx, h, c, sn], i) => parts.push(inScene(trFar, () => add(PEAK(Math.round(h * 1.6), h, c, sn), TRACK + sd * dx, T + 60 + i * 14))));
    // foothills: pines thicken towards the rock
    for (let y = T - 900; y < T - 20; y += 90)
      for (const sd of [-1, 1])
        if (R() < 0.45 + (0.5 * (y - T + 900)) / 900)
          parts.push(add(PINE(1 + R() * 0.7), TRACK + sd * (165 + R() * 420), y + R() * 50));
    return parts;
  }
  function buildTunnel(T) {
    const parts = [],
      len = 200;
    for (let i = 0; i * len < TUN; i++) {
      parts.push(add(LINING(len, i), TRACK, T + (i + 0.5) * len));
      if (i % 2) for (const sd of [-1, 1]) parts.push(add(TLAMP(), TRACK + sd * 98, T + (i + 0.5) * len, 104));
    }
    // the far end is dark until we're inside; then daylight comes up in it
    const plug = add(wall('<rect width="264" height="232" fill="#0d0b12"/>', 264, 232), TRACK, T + TUN - 4);
    plug.leaf = plug.el.firstChild;
    parts.push(plug);
    return { parts, plug };
  }
  function buildCity(E, stopAt) {
    const n0 = objs.length,
      cy = stopAt + PASS_Y, // the middle of the platforms
      hallY = stopAt + TRAIN_Y + 560,
      far = o => {
        o.fade = [...o.el.querySelectorAll('.trBox>i,svg,canvas')];
        return place(o), o;
      };
    // city blocks both sides of the avenue, lined up with the cross streets painted on the ground
    let n = 0;
    for (let b = Math.ceil((E - 200) / BLOCK) * BLOCK; b < hallY + 100; b += BLOCK)
      for (const sd of [-1, 1])
        for (let j = 0; j < 2; j++) {
          n++;
          const h = [330, 470, 390, 560, 300, 510][(n * 5 + j) % 6];
          far(add(TOWER(sd, 300, 246, h, WALLS[(n * 3 + (sd > 0 ? 2 : 0)) % 7], n), TRACK + sd * 380, b + 126 + j * 262));
        }
    // the street: lamps and trees by the kerb, traffic, and people out walking
    for (let y = E + 120; y < cy - 480; y += 170)
      for (const sd of [-1, 1]) {
        const cross = (y % BLOCK) / BLOCK;
        if (cross > 0.72) continue;
        far(add(n++ % 2 ? SLAMP(sd) : PLANTER(), TRACK + sd * 205, y));
        if (n % 3 === 0) far(add(PERSON(PCOL[n % 8], n % 2 ? '#8a5a35' : ''), TRACK + sd * (130 + R() * 40), y + 70));
      }
    for (let i = 0; i < 9; i++) {
      const sd = i % 2 ? 1 : -1, // keep right: the right-hand road goes our way
        o = far(add(AUTO(i % 3 ? PCOL[(i * 3) % 8] : '#ffc21a', !(i % 3)), TRACK + sd * 290, E + 300 + i * 330));
      o.vy = sd * (120 + R() * 60);
      o.stop = hallY - 170; // nobody drives into the station
    }
    // the station: platforms full of people under a steel canopy, and the grand hall across the end
    for (const sd of [-1, 1]) {
      far(add(box(150, 900, 10, ['#d8cfc4', '#a89d90', '#b7ac9f'], '<div style="position:absolute;top:0;bottom:0;width:8px;' + (sd > 0 ? 'left:4px' : 'right:4px') + ';background:#ffd23f"></div>'), TRACK + sd * 140, cy + 60));
      for (let i = 0; i < 9; i++) {
        const p = far(add(PERSON(PCOL[(i * 3 + (sd > 0 ? 1 : 0)) % 8], i % 4 === 2 ? '#8a5a35' : ''), TRACK + sd * (i % 2 ? 158 : 112), cy - 200 + i * 66, 10));
        p.el.classList.add('trWave');
        p.el.querySelector('.arm').style.animationDelay = i * 0.07 + 's';
      }
    }
    // the arches go over everything else in the station (the mountain's face is long gone by then)
    [-470, -230, 10, 250].forEach((dy, i) => inScene(trFace, () => far(add(TRUSS(i), TRACK, cy + dy))));
    far(add(HALL(), TRACK, hallY));
    [
      [-250, 130, 520, '#8a6f9e', 0],
      [-95, 120, 690, '#7b6390', 1],
      [70, 140, 560, '#9a7dac', 0],
      [230, 120, 640, '#846a99', 1],
    ].forEach(([dx, w, h, c, top], i) => far(add(SKY(w, h, c, top), TRACK + dx, hallY + 50 + i * 12)));
    // hidden until we're in the tunnel: it can't be seen, and drawing it would crowd out the mountain
    const all = objs.slice(n0);
    all.forEach(o => ((o.hide = true), place(o)));
    return all;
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
  // Through the mountain and out into the big city. Resolves with ms until the end screen.
  // One continuous ride: speed up, run through the tunnel, slow to a stop in the station.
  async function tunnelToCity(fireworks) {
    const g0 = gen;
    if (turn) cancelTurn();
    const T = dist + TRAIN_Y + 2300, // the mountain face
      E = T + TUN, // the way out
      V = 0.92, // cruising speed, px per ms
      MS1 = 2600,
      MS3 = 4600,
      stopAt = E - CAM_Y + 350 + (V * MS3) / 2,
      D = stopAt - dist,
      MS2 = D / V - MS1 / 2 - MS3 / 2,
      MS = MS1 + MS2 + MS3,
      ride = k => {
        const t = k * MS;
        if (t < MS1) return (V * t * t) / (2 * MS1) / D;
        if (t < MS1 + MS2) return (V * (t - MS1 / 2)) / D;
        return 1 - (V * (MS - t) * (MS - t)) / (2 * MS3) / D;
      };
    // clear what stands where the mountain goes (too far off to be seen yet), then build it all
    objs.slice().forEach(o => !o.ride && o.y > T - 950 && drop(o));
    sceneryLimit = T - 950;
    const rocks = buildMountain(T),
      tun = inScene(trTunnel, () => buildTunnel(T));
    const town = inScene(trFar, () => buildCity(E, stopAt));
    let inside = false,
      out = false,
      echo = false;
    const ease = x => Math.max(0, Math.min(1, x));
    finale = {
      phase: 'A',
      T,
      tick(dt) {
        const cam = dist + CAM_Y;
        if (!echo && dist + ENG_Y > T) {
          echo = true;
          for (let i = 0; i < 3; i++) later(i * 330, () => whistle(0, 0.5 - i * 0.1));
        }
        if (!inside && cam > T + 60) {
          // the mountain closes over us: outside, the country becomes the city
          inside = true;
          finale.phase = 'B';
          const mine = new Set(tun.parts);
          town.forEach(o => (o.hide = false));
          objs.slice().forEach(o => !o.ride && !mine.has(o) && o.y < T + 200 && drop(o));
          rocks.forEach(o => objs.includes(o) && drop(o));
          trWorld.classList.add('city');
          trHills.innerHTML = SKYLINE;
          ground(true);
        }
        // dim inside the tunnel, daylight growing at the far end, and a moment's glare coming out
        trDark.style.opacity = 0.75 * ease((cam - T + 350) / 450) * ease((E - 100 - cam) / 700);
        // (while it's further off than we draw, the dark waits at the edge of view)
        tun.plug.y = Math.min(E - 4, dist + G_H - 60);
        trWorld.classList.toggle('under', cam > T - 20 && cam < T + 250); // nothing but tunnel to see
        tun.plug.leaf.style.opacity = 1 - ease((cam - T - 250) / 500);
        trGlare.style.opacity = 0.75 * ease((cam - E + 420) / 420) * ease((E + 420 - cam) / 420);
        if (!out && cam > E + 60) {
          out = true;
          finale.phase = 'C';
          tun.parts.forEach(drop);
        }
        objs.forEach(o => {
          if (!o.vy || !inside) return;
          o.y += o.vy * dt;
          if (o.y > o.stop) o.y = o.stop;
          o.dirty = true;
        });
      },
    };
    whistle(0, 1.2);
    for (let i = 0; i < 6; i++) later(i * 120, () => puff(true));
    camTo(CAMF, 2000);
    await wait(500);
    if (g0 !== gen) return 0;
    await go(stopAt, MS, ride);
    if (g0 !== gen) return 0;
    whistle(0, 1.1);
    for (let i = 0; i < 8; i++) later(i * 120, () => puff(true));
    confetti(90);
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.15 + i * 0.13, 0.25, 'triangle', 0.07));
    finale.phase = 'done';
    if (!fireworks) return 3200;
    const w = trWorld.offsetWidth,
      h = trWorld.offsetHeight;
    [0, 1, 2, 3, 4, 5].forEach(i =>
      later(700 + i * 420, () => {
        burst(w * (0.2 + Math.random() * 0.6), h * (0.08 + Math.random() * 0.22), 30);
        sweep(300, 1400, 0.3, 'sine', 0.05);
        noiseBurst(0.25, 0.12, 0.3);
      })
    );
    return 4200;
  }
  function finish(perfect, mode) {
    ending = true;
    trJob.classList.remove('on');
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
    timers.splice(0).forEach(clearTimeout);
    app.classList.remove('biting');
    [trFar, trTunnel, trFace, trW].forEach(e => (e.innerHTML = ''));
    trFx.innerHTML = '';
    trDark.style.opacity = trGlare.style.opacity = 0;
    hinted = [];
    trJob.classList.remove('on');
    trWorld.classList.remove('city', 'under');
    trHills.innerHTML = HILLS;
    ground(false);
    objs = [];
    cars = [];
    stops = [];
    onTrain = [];
    dist = 0;
    genTo = 0;
    sceneryLimit = Infinity;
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
  trJob.addEventListener('pointerdown', e => {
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
    toFace: () => (finale ? finale.T - dist : null), // how far off the mountain is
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
