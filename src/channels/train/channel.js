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

const TRAIN_RIDE = (() => {
  const trWorld = $('#trainWorld'),
    trView = $('#trView'),
    trW = $('#trW'),
    trFar = $('#trFar'),
    trTunnel = $('#trTunnel'),
    trFace = $('#trFace'),
    trLand = $('#trLand'),
    trHills = $('#trHills'),
    trDark = $('#trDark'),
    trGlare = $('#trGlare'),
    trGround = $('#trGround'),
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
    CAM0 = [4.25, 79, 700, 31, -58, 26], // k, tilt, perspective, perspective origin, ground bottom, hills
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
    tidied = 0, // where tidy() last ran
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
  let tilt = (CAM0[1] * Math.PI) / 180,
    cam = CAM0;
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
    if (o.land || o.tower) {
      landDirty = true;
      return;
    }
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
  // Six scenes stacked back to front, each sorted by depth only within itself: the ground (a canvas);
  // far and flat things (fields, mountains, the city, a turn's tracks); the tunnel; the mountain's
  // face (later the station's arches); the countryside's upright drawings (a canvas); and #trW with the train
  // and the stops. They are kept apart because, to sort by depth, Chrome cuts a drawing where
  // another's plane passes through it, and one drawn big then loses pieces.
  // The camera looks along the track, so of a box on the right only its left side shows, and the other way
  // round; of one on the track (the train, its load) neither does.
  function unseen(el, x) {
    el.querySelectorAll('.bxL,.bxR').forEach(f => {
      const left = f.classList.contains('bxL');
      if (left ? x < TRACK + 45 : x > TRACK - 45) f.remove();
    });
  }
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
    if (cls !== 'trTurned') unseen(el, x);
    const o = { el, x, y, z: z || 0, up: !!el.querySelector(':scope > .trBb') };
    objs.push(o);
    place(o);
    return o;
  }
  // ---------- the countryside: every tree, house and animal in one picture ----------
  // There are about 150 of them in view. As elements each was a layer of its own, which budget tablets
  // can't keep up with, so they are painted on #trLand, back to front, and only when something moved.
  // Each is painted once from its SVG at about the size it is seen, and that picture is used again.
  let landDirty = true,
    inTown = false,
    showTrack = true, // hidden while the train goes round the turn, which has its own
    spritePx = 0;
  const land = [],
    towers = [],
    sprites = new Map(),
    svgBox = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  // paints a simple SVG drawing (g, path, rect, circle, ellipse; fill, stroke, opacity, transform)
  function paintSvg(g, node, st) {
    for (const n of node.children) {
      const a = k => n.getAttribute(k),
        num = k => +a(k) || 0,
        s = {
          fill: a('fill') || st.fill,
          stroke: a('stroke') || st.stroke,
          w: +(a('stroke-width') || st.w),
          cap: a('stroke-linecap') || st.cap,
          join: a('stroke-linejoin') || st.join,
          o: st.o * +(a('opacity') || 1),
        };
      g.save();
      (a('transform') || '').replace(/(\w+)\(([^)]*)\)/g, (_, f, v) => {
        const [x, y, z] = v.split(/[\s,]+/).map(Number);
        if (f === 'translate') g.translate(x, y || 0);
        if (f === 'scale') g.scale(x, y === undefined ? x : y);
        if (f === 'rotate') {
          g.translate(y || 0, z || 0);
          g.rotate((x * Math.PI) / 180);
          g.translate(-(y || 0), -(z || 0));
        }
      });
      if (n.tagName === 'g') paintSvg(g, n, s);
      else {
        let p = new Path2D();
        if (n.tagName === 'path') p = new Path2D(a('d'));
        else if (n.tagName === 'circle') p.arc(num('cx'), num('cy'), num('r'), 0, 7);
        else if (n.tagName === 'ellipse') p.ellipse(num('cx'), num('cy'), num('rx'), num('ry'), 0, 0, 7);
        else if (n.tagName === 'rect') {
          const x = num('x'),
            y = num('y'),
            w = num('width'),
            h = num('height'),
            c = Math.min(num('rx'), w / 2, h / 2);
          p.moveTo(x + c, y);
          p.arcTo(x + w, y, x + w, y + h, c);
          p.arcTo(x + w, y + h, x, y + h, c);
          p.arcTo(x, y + h, x, y, c);
          p.arcTo(x, y, x + w, y, c);
          p.closePath();
        }
        g.globalAlpha = s.o;
        if (s.fill !== 'none') {
          g.fillStyle = s.fill;
          g.fill(p);
        }
        if (s.stroke !== 'none') {
          g.strokeStyle = s.stroke;
          g.lineWidth = s.w;
          g.lineCap = s.cap;
          g.lineJoin = s.join;
          g.stroke(p);
        }
      }
      g.restore();
    }
  }
  const PAD = 6; // room round a drawing for what sticks out of its box
  function sprite(o, scale) {
    const res = Math.pow(2, Math.max(-2, Math.min(3, Math.ceil(Math.log2(scale) - 0.25)))),
      key = res + o.svg;
    let c = sprites.get(key);
    if (c) return c;
    if (spritePx > 9e6) {
      sprites.clear();
      spritePx = 0;
    }
    c = document.createElement('canvas');
    c.width = Math.ceil((o.w + PAD * 2) * res);
    c.height = Math.ceil((o.h + PAD * 2) * res);
    c.res = res;
    spritePx += c.width * c.height;
    const g = c.getContext('2d');
    g.scale(res, res);
    g.translate(PAD, PAD);
    svgBox.innerHTML = o.svg;
    paintSvg(g, svgBox, { fill: '#000', stroke: 'none', w: 1, cap: 'butt', join: 'miter', o: 1 });
    sprites.set(key, c);
    return c;
  }
  // where a spot in the world (py ahead of the camera's end of the ground, z up) is on the screen, and its scale
  function project(x, py, z) {
    const [k, , P, po, gb] = cam,
      c = Math.cos(tilt),
      sn = Math.sin(tilt),
      s = P / (P - Math.min((z * c - py * sn) * k, P * 0.93)),
      oy = (VH * po) / 100;
    return { py, s: s * k, x: landW / 2 + (x - TRACK) * k * s, y: oy + (VH - gb - (py * c + z * sn) * k - oy) * s };
  }
  function onScreen(o) {
    const [x, py] = view(o);
    if (py < -400 || py > G_H || (((o.z || 0) + LIFT) * Math.cos(tilt) - py * Math.sin(tilt)) * cam[0] > cam[2] * 0.93) return null;
    return project(x, py, (o.z || 0) + LIFT);
  }
  let landW = 0,
    landK = 1;
  // The ground's surface: plain stripes of grass or, in the city, paving and roads. It slides by up to one
  // BLOCK and starts again.
  function drawGround() {
    const g = trGround.getContext('2d'),
      off = dist % BLOCK,
      strip = (x, y, w, h, c, z = 0, by = off) => {
        const y0 = Math.max(-150, y - by),
          y1 = y + h - by;
        if (y1 < y0) return;
        const a = project(x, y0, z),
          b = project(x + w, y0, z),
          d = project(x + w, y1, z),
          e = project(x, y1, z);
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.lineTo(d.x, d.y);
        g.lineTo(e.x, e.y);
        g.fill();
      },
      rows = f => [0, 1, 2, 3, 4, 5].forEach(b => f(b * BLOCK));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, trGround.width, trGround.height);
    g.setTransform(landK, 0, 0, landK, 0, 0);
    const all = G_H + BLOCK + off;
    if (!inTown) {
      strip(0, 0, 4000, all, '#8fc75a');
      rows(y => [170, 510].forEach(d => strip(0, y + d, 4000, 170, '#86bf52')));
    } else {
      // paving, a road with kerbs each side of the railway, and a cross street every block
      strip(0, 0, 4000, all, '#c9bbac');
      for (const x of [TRACK - 358, TRACK + 222]) {
        strip(x, 0, 136, all, '#efe8dc');
        strip(x + 8, 0, 120, all, '#6f727c');
      }
      rows(y => {
        strip(0, y + 532, 4000, 148, '#efe8dc');
        strip(0, y + 540, 4000, 132, '#6f727c');
      });
    }
    if (showTrack) {
      // the track: its bed, the ties (they slide by one repeat and start again) and the rails
      strip(TRACK - 60, 0, 120, G_H, '#b9a27f', 0.5, 0);
      for (let y = 0; y < G_H; y += 34) strip(TRACK - 50, y, 100, 10, '#7a5534', 1, dist % 34);
      for (const x of [-38, 32]) strip(TRACK + x, 0, 6, G_H, '#8a93a6', 2, 0);
    }
    // haze over the far end
    const at = py => project(TRACK, py, 1).y,
      top = at(G_H + BLOCK),
      low = at(G_H - 750),
      haze = g.createLinearGradient(0, top, 0, low),
      rgb = inTown ? '255,231,198' : '223,243,255';
    haze.addColorStop(0, `rgb(${rgb})`);
    for (let i = 0; i <= 8; i++) haze.addColorStop(Math.min(1, (at(G_H - (750 * i) / 8) - top) / (low - top)), `rgba(${rgb},${1 - i / 8})`);
    strip(0, G_H - 750, 4000, BLOCK + 750, haze, 1, 0);
    if (inTown) drawTowers(g);
  }
  function drawLand(t) {
    landDirty = false;
    drawGround();
    const g = trLand.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, trLand.width, trLand.height);
    const seen = [];
    for (const o of land) {
      const p = o.hide ? null : onScreen(o);
      if (!p || p.y - (o.h + PAD) * p.s > VH || p.y < 0 || Math.abs(p.x - landW / 2) > landW / 2 + o.w * p.s) continue;
      p.o = o;
      seen.push(p);
    }
    seen.sort((a, b) => b.py - a.py);
    for (const p of seen) {
      const o = p.o,
        c = sprite(o, p.s * landK),
        m = o.moo ? (t - o.moo) / 900 : 1; // a tapped animal hops
      let up = 0;
      if (m < 1) {
        landDirty = true;
        up = Math.max(0, Math.min(1, m / 0.3, (1 - m) / 0.3));
        up = up * up * (3 - 2 * up);
      }
      g.setTransform(landK * p.s, 0, 0, landK * p.s, landK * p.x, landK * p.y);
      if (up) {
        g.translate(0, -8 * up - o.h / 2);
        g.rotate(-0.07 * up);
        g.translate(0, o.h / 2);
      }
      g.drawImage(c, -o.w / 2 - PAD, -o.h - PAD, c.width / c.res, c.height / c.res);
    }
  }
  function addLand([svg, w, h], x, y, animal) {
    const o = { land: true, svg, w, h, x, y, z: 0, animal };
    land.push(o);
    objs.push(o);
    landDirty = true;
    return o;
  }
  function gone(o) {
    if (o.el) return o.el.remove();
    const from = o.tower ? towers : land;
    from.splice(from.indexOf(o), 1);
    landDirty = true;
  }
  function drop(o) {
    gone(o);
    const i = objs.indexOf(o);
    if (i >= 0) objs.splice(i, 1);
  }
  // sh: half the width of its shadow on the ground (the sun is behind us, to the left)
  // art() is for the countryside's canvas: [drawing, width, height]; bb() makes the same into an element
  const art = (svg, w, h, sh) => [
    (sh ? `<ellipse cx="${w / 2 + sh * 0.3}" cy="${h - 1}" rx="${sh}" ry="${sh * 0.24}" fill="#1d3a12" opacity=".26"/>` : '') + svg,
    w,
    h,
  ];
  const bb = (svg, w, h, sh) =>
    `<div class="trBb" style="width:${w}px;height:${h}px;left:${-w / 2}px"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art(svg, w, h, sh)[0]}</svg></div>`;
  // a box: w across, l along the track, h tall; colours: top, side, end, other side. The end facing away
  // from us is never seen, so it isn't made; unseen() also takes out the sides that face away.
  // extra: drawn on its top; near: an SVG drawn on the end facing us
  function box(w, l, h, c, extra, near) {
    const [top, side, end, side2] = c;
    return `<div class="trBox" style="left:${-w / 2}px;top:${-l / 2}px;width:${w}px;height:${l}px">
  <i style="width:${w}px;height:${h}px;top:${l}px;left:0;background:${end};transform-origin:0 0;transform:rotateX(90deg)">${near ? `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;transform:scaleY(-1)">${near}</svg>` : ''}</i>
  <i class="bxL" style="width:${h}px;height:${l}px;left:0;top:0;background:${side};transform-origin:0 0;transform:rotateY(-90deg)"></i>
  <i class="bxR" style="width:${h}px;height:${l}px;left:${w}px;top:0;background:${side2 || side};transform-origin:0 0;transform:rotateY(-90deg)"></i>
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
  const TREE = s => {
    s = Math.round(s * 10) / 10; // few sizes, so their pictures can be shared
    const [dk, md, lt] = [
      ['#2f8037', '#43a047', '#6cc060'],
      ['#3b8a3a', '#57a83f', '#86c95c'],
      ['#2b7a4b', '#3d9a5f', '#69bd7e'],
    ][Math.floor(R() * 3)];
    return art(
      `<g transform="scale(${s})"><path d="M27 92L28.5 62L20 52L23 50L30 57L37 48L40 50L32.5 62L34 92Z" fill="#7a5534"/><path d="M31 92L31 60L32.5 62L34 92Z" fill="#5f4026"/><g fill="${dk}"><circle cx="16" cy="46" r="15"/><circle cx="44" cy="46" r="15"/><circle cx="30" cy="52" r="15"/></g><g fill="${md}"><circle cx="30" cy="25" r="20"/><circle cx="15" cy="38" r="14"/><circle cx="43" cy="37" r="14"/><circle cx="29" cy="42" r="14"/></g><g fill="${lt}"><circle cx="23" cy="19" r="10"/><circle cx="12" cy="33" r="6"/><circle cx="37" cy="30" r="5"/></g></g>`,
      60 * s,
      92 * s,
      25 * s
    );
  };
  const PINE = (z, s = Math.round(z * 10) / 10) =>
    art(
      `<g transform="scale(${s})"><rect x="20" y="80" width="8" height="14" fill="#6b4a2d"/><path d="M24 34L48 82H0Z" fill="#23683a"/><path d="M24 18L43 58H5Z" fill="#2c7a43"/><path d="M24 0L38 34H10Z" fill="#378d4e"/><path d="M24 34L11 62L3 76L0 82H14L20 60ZM24 18L13 42L5 58H15L20 42ZM24 0L16 20L10 34H17Z" fill="#fff" opacity=".12"/></g>`,
      48 * s,
      94 * s,
      21 * s
    );
  const HOUSE = c =>
    art(
      `<rect x="54" y="8" width="9" height="20" fill="#a34a3a"/><rect x="6" y="40" width="68" height="46" fill="${c}"/><rect x="50" y="40" width="24" height="46" fill="#000" opacity=".07"/><path d="M0 45L40 6L80 45L74 48L40 15L6 48Z" fill="#9c3227"/><path d="M6 46L40 13L74 46Z" fill="#c8483a"/><circle cx="40" cy="33" r="6" fill="#fff3c9"/><rect x="33" y="60" width="15" height="26" rx="1" fill="#6d4a30"/><circle cx="45" cy="74" r="1.3" fill="#ffd23f"/><g fill="#fff"><rect x="11" y="54" width="17" height="17"/><rect x="53" y="54" width="17" height="17"/></g><g fill="#8fd0f5"><path d="M13 56h5.5v6H13zM20.5 56H26v6h-5.5zM13 64h5.5v5H13zM20.5 64H26v5h-5.5zM55 56h5.5v6H55zM62.5 56H68v6h-5.5zM55 64h5.5v5H55zM62.5 64H68v5h-5.5z"/></g><g fill="#4fa547"><circle cx="13" cy="84" r="6"/><circle cx="22" cy="85" r="5"/><circle cx="60" cy="85" r="5"/><circle cx="68" cy="84" r="6"/></g><g fill="#ff7aa8"><circle cx="12" cy="82" r="1.8"/><circle cx="21" cy="84" r="1.8"/><circle cx="67" cy="82" r="1.8"/></g>`,
      80,
      86,
      42
    );
  const BARN = () =>
    art(
      `<path d="M8 100V46L26 18L60 4L94 18L112 46V100Z" fill="#b8392f"/><path d="M76 11L94 18L112 46V100H76Z" fill="#000" opacity=".1"/><path d="M4 50L23 16L60 0L97 16L116 50L110 52L93 22L60 8L27 22L10 52Z" fill="#6e2b25"/><rect x="38" y="54" width="44" height="46" fill="#8f2b23"/><path d="M38 54H82V100H38ZM38 54L82 100M82 54L38 100M60 54V100" fill="none" stroke="#fff" stroke-width="3"/><rect x="50" y="24" width="20" height="18" fill="#5a2019"/><path d="M50 24H70V42H50Z" fill="none" stroke="#fff" stroke-width="2.5"/>`,
      120,
      100,
      62
    );
  const COW = () =>
    art(
      `<g fill="#e9e4dc"><rect x="13" y="36" width="5" height="16" rx="2"/><rect x="39" y="36" width="5" height="16" rx="2"/></g><g fill="#fff"><rect x="19" y="36" width="5" height="16" rx="2"/><rect x="33" y="36" width="5" height="16" rx="2"/><path d="M8 27Q8 16 20 16H42Q52 16 51 28Q50 41 40 41H18Q8 41 8 27Z"/></g><path d="M8 24q-6 6-3 16" fill="none" stroke="#e9e4dc" stroke-width="2.5"/><g fill="#33302e"><path d="M16 17q10-2 11 6t-8 8q-9-1-3-14zM36 24q8-2 9 5t-7 8q-8-3-2-13z"/></g><path d="M22 41h9v3q-4.5 3-9 0z" fill="#f6b3c8"/><path d="M46 14Q48 8 55 9Q63 10 62 20Q61 30 53 29Q45 27 46 14Z" fill="#fff"/><path d="M46 14l-6-2 5-3zM62 13l5-3-1 6z" fill="#33302e"/><ellipse cx="57" cy="25" rx="6.5" ry="4.5" fill="#f6b3c8"/><circle cx="52" cy="17" r="1.6" fill="#222"/><circle cx="59" cy="17" r="1.6" fill="#222"/>`,
      66,
      52,
      25
    );
  const SHEEP = () =>
    art(
      `<g fill="#4a4542"><rect x="13" y="26" width="4" height="11" rx="1.5"/><rect x="28" y="26" width="4" height="11" rx="1.5"/></g><g fill="#fdfaf3"><circle cx="13" cy="19" r="9"/><circle cx="23" cy="15" r="10"/><circle cx="32" cy="20" r="9"/><circle cx="22" cy="23" r="9"/></g><ellipse cx="41" cy="15" rx="5.5" ry="7" fill="#4a4542"/><circle cx="40" cy="9" r="4" fill="#fdfaf3"/><circle cx="43" cy="14" r="1.2" fill="#fff"/>`,
      48,
      37,
      17
    );
  const FLOWERS = () =>
    art(
      `<ellipse cx="30" cy="22" rx="28" ry="5" fill="#6fb244"/>` +
        [0, 1, 2, 3, 4, 5, 6]
          .map(i => {
            const x = 6 + i * 8,
              y = 7 + ((i * 5) % 7);
            return `<path d="M${x} ${y}V22" stroke="#3f8f38" stroke-width="1.8"/><circle cx="${x}" cy="${y}" r="4" fill="${['#ff6b8b', '#ffd23f', '#b17cf0', '#fff', '#ff8c42', '#ff6b8b', '#fff'][i]}"/><circle cx="${x}" cy="${y}" r="1.5" fill="#f2a51f"/>`;
          })
          .join(''),
      60,
      24
    );
  const BUSH = () =>
    art(
      '<g fill="#3c8f40"><circle cx="13" cy="19" r="11"/><circle cx="40" cy="19" r="11"/><circle cx="27" cy="15" r="14"/></g><g fill="#5bb053"><circle cx="11" cy="15" r="7"/><circle cx="24" cy="9" r="8"/><circle cx="38" cy="15" r="6"/></g>',
      52,
      30,
      25
    );
  const TUFT = () => art('<path d="M2 14Q6 6 3 1Q9 5 9 11Q11 4 15 2Q13 8 15 12Q19 6 23 6Q19 10 21 14Z" fill="#5fa73c"/>', 24, 14);
  const DAISIES = () =>
    art('<g fill="#5fa73c"><path d="M4 14L3 7L6 14ZM12 14L12 5L15 14ZM20 14L22 8L23 14Z"/></g><g fill="#fff"><circle cx="3" cy="6" r="3"/><circle cx="12" cy="4" r="3"/><circle cx="22" cy="7" r="3"/></g><g fill="#ffc93d"><circle cx="3" cy="6" r="1.2"/><circle cx="12" cy="4" r="1.2"/><circle cx="22" cy="7" r="1.2"/></g>', 26, 14);
  const ROCKS = () =>
    art('<path d="M2 20L7 7L18 3L27 10L30 20Z" fill="#a9adb0"/><path d="M18 3L27 10L30 20H19Z" fill="#8b9094"/><path d="M24 20L30 11L39 12L43 20Z" fill="#b9bdbf"/>', 44, 20, 20);
  const HAY = () =>
    art('<rect x="6" y="2" width="38" height="28" rx="5" fill="#d9b44a"/><ellipse cx="13" cy="16" rx="11" ry="14" fill="#efcf6a"/><path d="M13 16m-7 0a7 9 0 1 0 14 0a7 9 0 1 0-14 0M13 16m-3 0a3 4 0 1 0 6 0" fill="none" stroke="#c79d38" stroke-width="1.6"/><path d="M27 3V30M36 3V30" stroke="#c79d38" stroke-width="1.6"/>', 48, 31, 23);
  const POLE = () =>
    art('<rect x="19" y="0" width="5" height="128" fill="#7d5c3c"/><rect x="22" y="0" width="2" height="128" fill="#5f452c"/><rect x="2" y="10" width="39" height="4" fill="#6b4d31"/><rect x="7" y="22" width="29" height="4" fill="#6b4d31"/><g fill="#cfe8ea"><rect x="4" y="5" width="4" height="6" rx="1"/><rect x="35" y="5" width="4" height="6" rx="1"/><rect x="9" y="17" width="4" height="6" rx="1"/><rect x="30" y="17" width="4" height="6" rx="1"/></g>', 43, 128, 9);
  const FENCE = () =>
    art('<g fill="#fff"><rect x="0" y="8" width="120" height="4"/><rect x="0" y="18" width="120" height="4"/>' + [2, 31, 60, 89, 113].map(x => `<path d="M${x} 28V5L${x + 2.5} 1L${x + 5} 5V28Z"/>`).join('') + '</g><path d="M0 12h120M0 22h120" stroke="#cdd6cf" stroke-width="1"/>', 120, 28, 58);
  const MILL = () =>
    art('<path d="M34 130L41 52H69L76 130Z" fill="#f4ead8"/><path d="M58 52H69L76 130H60Z" fill="#000" opacity=".08"/><path d="M38 54Q55 26 72 54Z" fill="#b5533f"/><rect x="48" y="104" width="14" height="26" rx="7" fill="#6d4a30"/><rect x="50" y="76" width="10" height="12" rx="5" fill="#8fd0f5"/><g transform="rotate(20 55 50)"><path d="M55 50V-4M55 50V104M55 50H1M55 50H109" stroke="#7d5c3c" stroke-width="3"/><g fill="#fffaf0" stroke="#cdbf9f"><path d="M57 0H68V40H57zM53 60V100H42V60zM5 48V37H45V48zM65 52H105V63H65z"/></g></g><circle cx="55" cy="50" r="5" fill="#5f452c"/>', 110, 130, 28);
  // flat things on the ground (in the far scene, under everything that stands on it)
  const PATCH = (w, l, css) => `<div class="trFl" style="left:${-w / 2}px;top:${-l / 2}px;width:${w}px;height:${l}px;${css}"></div>`;
  const CROPS = [
    'background:repeating-linear-gradient(90deg,#e9cf6b 0 14px,#d9ba4f 14px 22px)', // wheat
    'background:repeating-linear-gradient(90deg,#9b6f47 0 13px,#83593a 13px 22px)', // ploughed
    'background:repeating-linear-gradient(90deg,#a48ad8 0 13px,#8468bd 13px 24px)', // lavender
    'background:repeating-linear-gradient(90deg,#5aa84c 0 13px,#3f8a3d 13px 24px)', // greens
  ];
  const POND = 'background:#59b4e8;border:7px solid #d8c48f;border-radius:50%;box-shadow:inset 0 14px 0 #7cc9f2';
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
  // A tower block beside the avenue: the wall along the track (shopfront below) and the end facing us.
  // Everything else in the city stands nearer the track, so the towers are painted on the ground's canvas.
  function addTower(sd, w, l, h, c, i, y) {
    const shop = ['#e63946', '#2a9d8f', '#ffb703', '#3a86ff'][i % 4],
      face = (fw, col) => g => {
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
    const o = { tower: true, sd, w, l, h, x: TRACK + sd * 380, y, col: c[1], shop, end: face(w, c[0]) };
    // the lit and dark windows of the wall along the track, by colour: [along, up]
    o.wins = {};
    for (let z = 24; z < h - 78; z += 34)
      for (let q = 0; q < 6; q++) {
        const k = R() < 0.55 ? ['#ffe9a8', '#ffd98a', '#fff1c9'][i % 3] : ['#5d6b92', '#6b7299'][i % 2];
        (o.wins[k] = o.wins[k] || []).push([16 + q * 38, h - z]);
      }
    towers.push(o);
    objs.push(o);
    return o;
  }
  // the end wall's picture, painted when it is first needed: full size, and small for when it is far off
  function endPic(o, small) {
    const key = small ? 'far' : 'pic',
      res = small ? 0.4 : 1.3;
    if (!o[key]) {
      const c = (o[key] = document.createElement('canvas'));
      c.width = o.w * res;
      c.height = o.h * res;
      const g = c.getContext('2d');
      if (small) g.drawImage(endPic(o), 0, 0, c.width, c.height);
      else {
        g.scale(res, res);
        o.end(g);
      }
    }
    return o[key];
  }
  function drawTowers(g) {
    const seen = towers.filter(o => !o.hide && o.y - dist > -400 && o.y - dist < G_H).sort((a, b) => b.y - a.y);
    for (const o of seen) {
      const py = o.y - dist,
        near = py - o.l / 2,
        from = Math.max(0, -150 - near), // the part of the wall that is behind us isn't drawn
        a = project(o.x, near + from, 0),
        b = project(o.x, py + o.l / 2, 0),
        small = a.s < 0.6;
      g.globalAlpha = Math.max(0, Math.min(1, (G_H - py) / 500)); // out of the haze
      if (Math.abs(b.x - a.x) * landK > 0.7) {
        // the wall along the track, in perspective: a patch of it from u0 to u1 along and z0 to z1 up
        const spot = u => project(o.x, near + Math.max(from, u), 0),
          patch = (p, q, z0, z1) => {
            g.moveTo(p.x, p.y - z0 * p.s);
            g.lineTo(q.x, q.y - z0 * q.s);
            g.lineTo(q.x, q.y - z1 * q.s);
            g.lineTo(p.x, p.y - z1 * p.s);
            g.closePath();
          },
          fill = (c, fn) => {
            g.fillStyle = c;
            g.beginPath();
            fn();
            g.fill();
          };
        fill(o.col, () => patch(a, b, 0, o.h));
        fill('rgba(255,255,255,.18)', () => patch(a, b, o.h - 8, o.h));
        fill('#ffe7ad', () => patch(a, b, 6, 40));
        if (a.s > 0.25) {
          const cols = [0, 1, 2, 3, 4, 5].map(q => [spot(16 + q * 38), spot(40 + q * 38)]);
          for (const c in o.wins) fill(c, () => o.wins[c].forEach(([u, z]) => u + 24 > from && patch(...cols[(u - 16) / 38], z - 20, z)));
          fill('#fff5e2', () => patch(a, b, 40, 54));
          fill(o.shop, () => {
            for (let u = 6; u < o.l - 6; u += 24) if (u + 12 > from) patch(spot(u), spot(u + 12), 40, 54);
          });
          fill('#7a5b46', () => {
            for (let u = 34; u < o.l - 30; u += 62) if (u + 5 > from) patch(spot(u), spot(u + 5), 6, 40);
          });
        }
        fill('#33364a', () => patch(a, b, 0, 6));
      }
      if (near > -150) g.drawImage(endPic(o, small), o.sd > 0 ? a.x : a.x - o.w * a.s, a.y - o.h * a.s, o.w * a.s, o.h * a.s);
    }
    g.globalAlpha = 1;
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
      ['#dba869', '#b07a42', '#c98f56'],
      '<div style="position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 8px,rgba(110,65,30,.35) 8px 9.5px)"></div><div style="position:absolute;inset:0;border:5px solid #a56f3c;box-sizing:border-box"></div>',
      '<path d="M8 0V36M16 0V36M24 0V36M32 0V36" stroke="#a9713d" stroke-width="1.2"/><path d="M5 31L35 5" stroke="#a56f3c" stroke-width="5"/><path d="M2.5 2.5H37.5V33.5H2.5Z" fill="none" stroke="#a56f3c" stroke-width="5"/><g fill="#6e4325"><circle cx="3" cy="3" r="1"/><circle cx="37" cy="3" r="1"/><circle cx="3" cy="33" r="1"/><circle cx="37" cy="33" r="1"/></g>'
    );
  const LOOKS = [
    ['#f2c9a0', '#5b3a29'],
    ['#8d5a3b', '#241a16'],
    ['#d9a27a', '#2b1d17'],
    ['#f6d5b5', '#c98a3a'],
    ['#6b4430', '#1c1412'],
    ['#e8b88f', '#7a3b22'],
  ];
  const PERSON = (c, bag) => {
    const n = Math.floor(R() * 60),
      [skin, hair] = LOOKS[n % 6],
      long = n % 5 < 2,
      hat = n % 7 === 3;
    return bb(
      `<g class="pp" transform="scale(1.25)">${long ? `<path d="M7 11Q7 3 16 3T25 11V20H7Z" fill="${hair}"/>` : ''}<path d="M10 38H15.5V48H10ZM17 38H22V48H17Z" fill="#3a4258"/><path d="M8 47.5h8v2.5H8zM16.5 47.5h8V50h-8z" fill="#2a2426"/><path d="M8 40V27Q8 20 16 20T24 27V40Z" fill="${c}"/><path d="M18 20.5Q24 21.5 24 27V40H19Z" fill="#000" opacity=".1"/><path d="M13 20L16 23L19 20Z" fill="${skin}"/><rect x="5" y="22" width="4" height="13" rx="2" fill="${c}"/><circle cx="7" cy="35.5" r="2" fill="${skin}"/>
  <circle cx="16" cy="12" r="7.5" fill="${skin}"/><path d="M8.3 12Q7 3.5 16 3.5T23.7 12Q22 7.5 16 8T8.3 12Z" fill="${hair}"/>${hat ? `<path d="M9 7Q9 1 16 1T23 7Z" fill="${PCOL[n % 8]}"/><rect x="6.5" y="6" width="19" height="2.6" rx="1.3" fill="${PCOL[n % 8]}"/>` : ''}<circle cx="13.3" cy="12.5" r="1" fill="#2a2426"/><circle cx="18.7" cy="12.5" r="1" fill="#2a2426"/><path d="M13.5 15.5Q16 17.5 18.5 15.5" fill="none" stroke="#2a2426" stroke-width=".9" stroke-linecap="round"/>
  <g class="arm"><rect x="23" y="22" width="4" height="13" rx="2" fill="${c}"/><circle cx="25" cy="35.5" r="2" fill="${skin}"/></g>${bag ? `<path d="M5 37v-2.5h4V37" fill="none" stroke="${bag}" stroke-width="1.5"/><rect x="1.5" y="37" width="11" height="10" rx="1.8" fill="${bag}"/><path d="M1.5 41h11" stroke="#000" opacity=".2"/>` : ''}</g>`,
      48,
      63,
      17
    );
  };
  const SIGN = k =>
    bb(
      `<rect x="9" y="28" width="4" height="46" fill="#5d6470"/><rect x="49" y="28" width="4" height="46" fill="#5d6470"/><rect x="0" y="2" width="62" height="32" rx="6" fill="#fff"/><rect x="3" y="5" width="56" height="26" rx="4" fill="#1f4f9c"/><text x="31" y="25" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">${k < 26 ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[k] : k + 1}</text>`,
      62,
      74,
      24
    );
  const BENCH = () =>
    bb('<g fill="#3d4352"><rect x="5" y="14" width="3" height="14"/><rect x="44" y="14" width="3" height="14"/></g><g fill="#c98f56"><rect x="0" y="0" width="52" height="4" rx="1"/><rect x="0" y="6" width="52" height="4" rx="1"/><rect x="0" y="15" width="52" height="5" rx="1"/></g>', 52, 28, 25);
  const TUB = () =>
    bb('<path d="M4 16H32L29 30H7Z" fill="#b5533f"/><rect x="2" y="13" width="32" height="5" rx="2" fill="#c9654f"/><g fill="#4fa547"><circle cx="9" cy="10" r="6"/><circle cx="18" cy="7" r="7"/><circle cx="27" cy="10" r="6"/></g><g fill="#ff7aa8"><circle cx="8" cy="7" r="2.5"/><circle cx="17" cy="3" r="2.5"/><circle cx="27" cy="7" r="2.5"/></g><g fill="#ffd23f"><circle cx="13" cy="9" r="2"/><circle cx="22" cy="8" r="2"/></g>', 36, 30, 15);
  const BARRELS = () => {
    const b = (x, y, c, d) => `<rect x="${x}" y="${y}" width="24" height="32" rx="4" fill="${c}"/><rect x="${x + 16}" y="${y}" width="8" height="32" rx="4" fill="${d}"/><path d="M${x} ${y + 9}h24M${x} ${y + 22}h24" stroke="#000" opacity=".25" stroke-width="2"/>`;
    return bb(b(0, 32, '#3a86ff', '#2c6fd6') + b(26, 32, '#e63946', '#c02c39') + b(52, 32, '#2a9d8f', '#1f7f74') + b(13, 0, '#ffb703', '#dd9b00') + b(39, 0, '#3a86ff', '#2c6fd6'), 76, 64, 38);
  };
  const PLAMP = () =>
    bb('<rect x="13" y="20" width="4" height="82" fill="#3d4352"/><rect x="9" y="98" width="12" height="4" rx="1" fill="#3d4352"/><path d="M6 22L9 8H21L24 22Z" fill="#fff3c4"/><path d="M5 22H25V25H5ZM8 9L15 2L22 9Z" fill="#3d4352"/>', 30, 102, 9);
  // a little station house beside a passenger platform, and a goods shed beside a cargo one
  const roof = (w, l, z, c) => at3(0, 0, z, box(w, l, 6, c)) + at3(0, 0, z + 6, box(w * 0.55, l - 16, 9, c));
  const DEPOT = sd => {
    // the wall along the platform (its left edge is the ground): a brick foot, two windows, a door
    const pane = y => `linear-gradient(#8fd0f5,#8fd0f5) 25px ${y + 3}px/18px 20px no-repeat,linear-gradient(#fff,#fff) 22px ${y}px/24px 26px no-repeat`,
      long = `linear-gradient(#2f6f63,#2f6f63) 0 61px/44px 28px no-repeat,${pane(20)},${pane(104)},linear-gradient(90deg,#b5533f 0 12px,#ecd09a 12px)`,
      wallC = ['#f6dfb0', long, '#f3d8a4', long];
    return (
      `<div class="trFl" style="left:${sd > 0 ? -40 : -60}px;top:-84px;width:100px;height:170px;background:rgba(29,58,18,.2);transform:translateZ(.2px)"></div>` +
      box(84, 150, 62, wallC, '', '<rect width="84" height="62" fill="#f3d8a4"/><rect y="50" width="84" height="12" fill="#b5533f"/><rect x="31" y="22" width="22" height="40" rx="2" fill="#2f6f63"/><rect x="34" y="26" width="16" height="13" fill="#bfe6ff"/><g fill="#fff"><rect x="7" y="22" width="18" height="21"/><rect x="59" y="22" width="18" height="21"/></g><path d="M9 24h6v8H9zM17 24h6v8h-6zM9 34h6v7H9zM17 34h6v7h-6zM61 24h6v8h-6zM69 24h6v8h-6zM61 34h6v7h-6zM69 34h6v7h-6z" fill="#8fd0f5"/><circle cx="42" cy="11" r="8.5" fill="#fff" stroke="#2f6f63" stroke-width="2"/><path d="M42 11V6M42 11h3.5" stroke="#222" stroke-width="1.5"/>') +
      roof(104, 168, 62, ['#2f8576', '#256b5f', '#2a786b'])
    );
  };
  const SHED = () =>
    `<div class="trFl" style="left:-60px;top:-104px;width:130px;height:212px;background:rgba(29,58,18,.2);transform:translateZ(.2px)"></div>` +
    box(110, 200, 78, ['#9fb0c0', 'linear-gradient(90deg,transparent 0 60px,#ffb703 60px 65px,transparent 65px) 0 58px/100% 84px no-repeat,linear-gradient(90deg,#3f4a58 0 60px,transparent 60px) 0 62px/100% 76px no-repeat,repeating-linear-gradient(0deg,#93a5b6 0 9px,#8294a6 9px 12px)', '#97a9ba'], '', '<rect width="110" height="78" fill="#97a9ba"/><path d="M6 0V78M14 0V78M94 0V78M102 0V78M22 0V20M30 0V20M38 0V20M46 0V20M54 0V20M62 0V20M70 0V20M78 0V20M86 0V20" stroke="#8496a8" stroke-width="2"/><rect x="20" y="22" width="70" height="56" fill="#3f4a58"/><rect x="26" y="52" width="24" height="26" fill="#b98048"/><rect x="52" y="56" width="22" height="22" fill="#c98f56"/><rect x="34" y="32" width="22" height="20" fill="#a9713d"/><path d="M16 78V18H94V78" fill="none" stroke="#ffb703" stroke-width="4"/>') +
    roof(122, 212, 78, ['#d9584a', '#b5443a', '#c64e42']);
  // a road over the line: two halves, a crossing sign each side
  const ROAD = 'background:linear-gradient(0deg,#e6dccb 0 5px,#7b7e88 5px 27px,#e9d36a 27px 30px,#7b7e88 30px 52px,#e6dccb 52px)';
  const XSIGN = () =>
    art('<rect x="21" y="14" width="4" height="66" fill="#777"/><g transform="rotate(35 23 16)"><rect x="1" y="12" width="44" height="8" rx="2" fill="#fff" stroke="#c0392b" stroke-width="1.5"/></g><g transform="rotate(-35 23 16)"><rect x="1" y="12" width="44" height="8" rx="2" fill="#fff" stroke="#c0392b" stroke-width="1.5"/></g><rect x="7" y="36" width="32" height="12" rx="6" fill="#1d2230"/><circle cx="14" cy="42" r="4" fill="#8d2a2a"/><circle cx="32" cy="42" r="4" fill="#8d2a2a"/>', 46, 80, 9);

  // ---------- the train (it stays put; the world moves) ----------
  function car(y, html) {
    const el = document.createElement('div');
    el.className = 'trO';
    el.dataset.tap = 'train';
    el.innerHTML = html;
    unseen(el, TRACK);
    el.style.transform = onGround(TRACK, y, 4);
    trW.appendChild(el);
    cars.push({ el, y });
    return el;
  }
  let PASS = null;
  function buildTrain() {
    // engine: low frame, long boiler with brass bands and a dome, tall cab at the back, chimney up front
    const shade = l => `<div class="trFl" style="left:-40px;top:${-l / 2}px;width:92px;height:${l}px;background:rgba(40,28,14,.3);transform:translateZ(-1px)"></div>`,
      coupler = l => at3(0, l / 2 + 7, 5, box(10, 16, 5, ['#4a4f5c', '#333845', '#3d4250']));
    car(
      ENG_Y,
      shade(150) +
        box(74, 150, 14, ['#3a3f4c', '#b3202c', '#2a2e39']) +
        coupler(150) +
        at3(0, -8, 14, box(56, 104, 40, ['#ea4a50', '#b5212e', '#c92c39', '#a51d29'], '<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.12),rgba(255,255,255,.22) 40%,rgba(0,0,0,.12))"></div><div style="position:absolute;left:0;right:0;top:22px;height:5px;background:#ffd23f"></div><div style="position:absolute;left:0;right:0;top:66px;height:5px;background:#ffd23f"></div>')) +
        at3(0, -4, 54, box(20, 20, 12, ['#ffe07a', '#d8a820', '#ffd23f'])) +
        at3(
          0,
          54,
          14,
          box(70, 44, 66, ['#1d2f63', '#2b4fae', '#2f58c2', '#1f3b80'], '', '<rect width="70" height="66" fill="#2f58c2"/><rect x="8" y="12" width="23" height="20" rx="4" fill="#ffd23f"/><rect x="39" y="12" width="23" height="20" rx="4" fill="#ffd23f"/><rect x="10.5" y="14.5" width="18" height="15" rx="3" fill="#bfe9ff"/><rect x="41.5" y="14.5" width="18" height="15" rx="3" fill="#bfe9ff"/>')
        ) +
        at3(0, 54, 80, box(80, 54, 5, ['#22397a', '#182a5c', '#ffd23f'], '<div style="position:absolute;inset:5px;border:2.5px solid #ffd23f;border-radius:5px"></div>')) +
        at3(0, -48, 54, box(18, 18, 26, ['#111', '#333', '#2a2a2a'])) +
        at3(0, -48, 80, box(24, 24, 6, ['#1a1a1a', '#ffd23f', '#ffd23f'])) +
        at3(0, -74, 30, box(30, 8, 14, ['#ffd23f', '#e0b51f', '#f0c42a']))
    );
    PASS = car(
      PASS_Y,
      shade(140) +
        coupler(140) +
        box(
          78,
          140,
          62,
          ['#3a86ff', '#2c6fd6', '#2f74e0', '#2560b8'],
          '<div style="position:absolute;inset:0;border:4px solid #ffd23f;box-sizing:border-box"></div>',
          '<rect width="78" height="62" fill="#3079ea"/><rect y="36" width="78" height="5" fill="#ffd23f"/><rect y="54" width="78" height="8" fill="#23324f"/><rect x="28" y="9" width="22" height="45" rx="3" fill="#2360c4"/><rect x="31.5" y="13" width="15" height="17" rx="2" fill="#c9ecff"/><rect x="6" y="11" width="17" height="19" rx="3" fill="#ffd23f"/><rect x="55" y="11" width="17" height="19" rx="3" fill="#ffd23f"/><rect x="8" y="13" width="13" height="15" rx="2" fill="#c9ecff"/><rect x="57" y="13" width="13" height="15" rx="2" fill="#c9ecff"/><path d="M8 24L17 13H21L10 28H8ZM57 24L66 13H70L59 28H57Z" fill="#fff" opacity=".6"/><circle cx="46" cy="36" r="1.6" fill="#ffd23f"/><circle cx="10" cy="48" r="4" fill="#ff4b45" stroke="#fff" stroke-width="1.5"/><circle cx="68" cy="48" r="4" fill="#ff4b45" stroke="#fff" stroke-width="1.5"/>'
        ) +
        // a raised roof with little windows along it, and two vents
        at3(0, 0, 62, box(42, 124, 9, ['#eef4ff', '#9cc3ff', '#dbe8ff'], '<div style="position:absolute;left:4px;right:4px;top:6px;bottom:6px;background:repeating-linear-gradient(0deg,#d3e2fb 0 2px,transparent 2px 22px)"></div>')) +
        at3(0, -34, 71, box(14, 14, 5, ['#8fa3c4', '#6d80a0', '#7b8eb0'])) +
        at3(0, 34, 71, box(14, 14, 5, ['#8fa3c4', '#6d80a0', '#7b8eb0']))
    );
    // flatcar: planks in a steel frame, striped buffer beam and tail lamps behind
    car(
      FLAT_Y,
      shade(140) +
        box(
          76,
          140,
          16,
          ['#a87245', '#4a5264', '#3d4456'],
          '<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,#a87245 0 12px,#7d5230 12px 13.5px,#b57f50 13.5px 25.5px,#7d5230 25.5px 27px)"></div><div style="position:absolute;inset:0;border:5px solid #566078;box-sizing:border-box"></div>' +
            [10, 66, 122].map(y => `<b style="position:absolute;left:8px;top:${y}px;width:5px;height:8px;border-radius:3px;background:#2d3342"></b><b style="position:absolute;right:8px;top:${y}px;width:5px;height:8px;border-radius:3px;background:#2d3342"></b>`).join(''),
          '<rect width="76" height="16" fill="#e9edf5"/><path d="M12 0h9l-9 16h-9zM30 0h9l-9 16h-9zM48 0h9l-9 16h-9zM66 0h9l-9 16h-9z" fill="#e63946"/><circle cx="7" cy="8" r="4.5" fill="#ff4b45" stroke="#fff" stroke-width="1.5"/><circle cx="69" cy="8" r="4.5" fill="#ff4b45" stroke="#fff" stroke-width="1.5"/>'
        )
    );
  }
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
  // The country changes with each stretch of line: farms, then forest, then a village, then lakes and
  // meadows. Each row is what stands there and how often.
  const ZONES = [
    [[TREE, 3], [COW, 3], [BARN, 1.2], [HAY, 2.5], [FENCE, 1.5], [BUSH, 1], [MILL, 0.5]],
    [[PINE, 6], [TREE, 4], [ROCKS, 1.2], [BUSH, 1.5], [FLOWERS, 0.5]],
    [[HOUSE, 4], [TREE, 3], [BUSH, 1.5], [FENCE, 1.5], [FLOWERS, 1.5]],
    [[TREE, 3], [SHEEP, 3], [FLOWERS, 3], [ROCKS, 1], [BUSH, 1.5], [PINE, 1.5], [MILL, 0.4]],
  ];
  const zoneAt = y => Math.floor(Math.max(0, y) / STOP_GAP) % 4;
  const BIG = new Set([BARN, MILL, HOUSE]),
    SMALL = new Set([FLOWERS, HAY, ROCKS, BUSH, SHEEP]);
  const landAdd = (what, x, y) => addLand(what, x, y);
  // one thing beside the line. near: only small things (they'd block the view of the stops)
  function scen(x, y, near) {
    const z = ZONES[zoneAt(y)].filter(([f]) => !near || SMALL.has(f) || f === COW);
    let r = R() * z.reduce((a, [, w]) => a + w, 0);
    const f = (z.find(([, w]) => (r -= w) < 0) || z[0])[0],
      html =
        f === TREE || f === PINE
          ? f(1 + R() * 0.7)
          : f === HOUSE
            ? HOUSE(['#ffe9bf', '#d6ebff', '#ffdbe3', '#e2f3cf', '#fff'][Math.floor(R() * 5)])
            : f(),
      o = landAdd(html, BIG.has(f) ? x + Math.sign(x - TRACK) * 90 : x, y);
    o.animal = f === COW ? 'cow' : f === SHEEP ? 'sheep' : '';
    o.scn = true;
    return o;
  }
  const clear = (y, side, r) => !stops.some(s => Math.abs((s.cy || s.y) - y) < (s.r || r) && (s.side === side || s.side === 0));
  const roadBy = y => Math.round((y - 2250) / 3000) * 3000 + 2250; // the crossing nearest y
  let polesTo = 0,
    roadsTo = -750, // so the first is at 2250
    fieldsTo = 0;
  function scenery(upTo) {
    upTo = Math.min(upTo, sceneryLimit);
    while (genTo < upTo) {
      genTo += 110 + R() * 90;
      for (const side of [-1, 1]) {
        if (!clear(genTo, side, 320)) continue;
        for (const x of [72 + R() * 30, 110 + R() * 160, 280 + R() * 300]) if (R() < 0.6) landAdd(R() < 0.75 ? TUFT() : DAISIES(), TRACK + side * x, genTo + R() * 100).scn = true;
        // the forest is thick: trees close to the line, and a second row behind
        if (zoneAt(genTo) === 1) {
          landAdd((R() < 0.7 ? PINE : TREE)(1 + R() * 0.6), TRACK + side * (165 + R() * 90), genTo + 20).scn = true;
          landAdd(PINE(1.3 + R() * 0.7), TRACK + side * (420 + R() * 200), genTo + 70).scn = true;
        }
        if (R() < 0.45) scen(TRACK + side * (120 + R() * 110), genTo + 50, true);
        scen(TRACK + side * (250 + R() * 330), genTo);
        if (R() < 0.6) scen(TRACK + side * (620 + R() * 520), genTo + 40);
      }
    }
    // telegraph poles down the left
    while (polesTo < upTo) {
      polesTo += 260;
      if (clear(polesTo, -1, 260)) landAdd(POLE(), TRACK - 128, polesTo).scn = true;
    }
    // a road over the line, midway between every other pair of stops, with a car waiting for us
    while (roadsTo + STOP_GAP * 2 < upTo) {
      roadsTo += STOP_GAP * 2;
      const y = roadsTo;
      if (!clear(y, -1, 330) || !clear(y, 1, 330)) continue;
      for (const side of [-1, 1]) {
        inScene(trFar, () => add(PATCH(1700, 57, ROAD), TRACK + side * 912, y)).scn = true;
        landAdd(XSIGN(), TRACK + side * 94, y - 44).scn = true;
      }
      const auto = add(AUTO(PCOL[Math.floor(R() * 8)]), TRACK + 170, y - 13, 0, 'trTurned');
      auto.scn = true;
      auto.rot = Math.PI / 2;
    }
    // fields and ponds, flat on the ground
    while (fieldsTo < upTo - 300) {
      fieldsTo += 430;
      const z = zoneAt(fieldsTo),
        lay = (html, x) => (inScene(trFar, () => add(html, x, fieldsTo)).scn = true);
      if (Math.abs(fieldsTo - roadBy(fieldsTo)) < 230) continue;
      for (const side of [-1, 1]) {
        if (!clear(fieldsTo, side, 470) || z === 1) continue;
        if (z === 3) R() < 0.6 && lay(PATCH(230 + R() * 120, 170 + R() * 90, POND), TRACK + side * 360);
        else if (R() < 0.75) lay(PATCH(300 + R() * 120, 330, CROPS[Math.floor(R() * 4)]), TRACK + side * (370 + R() * 60));
      }
    }
  }
  // what's behind us is taken away, so a long session doesn't slow down
  function tidy() {
    for (let i = objs.length - 1; i >= 0; i--) {
      const o = objs[i];
      if (!o.scn || o.hide) continue;
      if (view(o)[1] < -500) {
        gone(o);
        objs.splice(i, 1);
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
        `<div class="trFl" style="left:${-pw / 2 + 8}px;top:-164px;width:${pw + 6}px;height:344px;background:rgba(29,58,18,.22);transform:translateZ(.3px)"></div>` +
          box(
            pw,
            340,
            10,
            ['#d5d3cc', '#9a9a9c', '#b3b1ab'],
            // paving, and along the edge by the train a yellow line (at the goods stops, hazard stripes)
            `<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(90,85,75,.22) 0 1.5px,transparent 1.5px 34px),repeating-linear-gradient(90deg,rgba(90,85,75,.22) 0 1.5px,transparent 1.5px 30px)"></div><div style="position:absolute;top:0;bottom:0;${side > 0 ? 'left' : 'right'}:0;width:6px;background:#f3f1ea"></div><div style="position:absolute;top:0;bottom:0;${side > 0 ? 'left' : 'right'}:8px;width:7px;background:${cargo ? 'repeating-linear-gradient(135deg,#ffc21a 0 8px,#2a2e39 8px 16px)' : '#ffc21a'}"></div>`
          ),
        px,
        pc
      );
      if (cargo) {
        add(SHED(), TRACK + side * 345, y + 60);
        add(BARRELS(), TRACK + side * 185, y + 150, 10);
      } else {
        add(DEPOT(side), TRACK + side * 245, pc + 40);
        add(BENCH(), TRACK + side * 158, pc + 70, 10);
        add(TUB(), TRACK + side * 162, pc - 40, 10);
        add(PLAMP(), TRACK + side * 172, pc - 100, 10);
      }
      add(SIGN(k), TRACK + side * (cargo ? 118 : 150), pc + (cargo ? 158 : 146), 10);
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
        if (!nearMain(x, y)) scen(x, y, off < 230);
      }
    }
    for (let y = J + 150; y < J + 4200; y += 120 + R() * 80)
      for (const side of [-1, 1]) {
        const x = TRACK + side * (125 + R() * 720);
        if (!nearBranch(x, y)) scen(x, y, Math.abs(x - TRACK) < 230);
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
    genTo = polesTo = fieldsTo = turn.genEnd;
    roadsTo = roadBy(turn.genEnd);
    tidy();
    sceneryLimit = Infinity;
    turn = null;
    strip(true);
    dirty = true;
  }
  const strip = on => ((showTrack = on), (landDirty = true));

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
      landDirty = true;
      objs.forEach(place);
      scenery(dist + 3600);
      if (dist - tidied > 600 || dist < tidied) {
        tidied = dist;
        if (!turn) tidy();
      }
      dirty = false;
    } else objs.forEach(o => o.dirty && place(o));
    if (landDirty) drawLand(t);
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
      }
      if (st.kind === 'off') {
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
  function reward() {
    const g0 = gen,
      k = Math.min(GAME.good(), stops.length) - 1;
    loop();
    return new Promise(res => {
      const done = () => res(250);
      whenCardsClear(() => {
        if (g0 !== gen) return done();
        rideTo(k).then(done, done);
      });
    });
  }

  // ---------- endings ----------
  function camSet(v) {
    const s = trWorld.style;
    tilt = (v[1] * Math.PI) / 180;
    cam = v;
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
          parts.push(landAdd(PINE(1 + R() * 0.7), TRACK + sd * (165 + R() * 420), y + R() * 50));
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
          addTower(sd, 300, 246, h, WALLS[(n * 3 + (sd > 0 ? 2 : 0)) % 7], n, b + 126 + j * 262);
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
          inTown = true;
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
    landW = r.width / sc;
    landK = sc * canvasScale(1.5);
    [trGround, trLand].forEach(c => {
      c.width = Math.round(landW * landK);
      c.height = Math.round(VH * landK);
    });
    landDirty = true;
  }
  function reset() {
    gen++;
    timers.splice(0).forEach(clearTimeout);
    app.classList.remove('biting');
    [trFar, trTunnel, trFace, trW].forEach(e => (e.innerHTML = ''));
    land.length = towers.length = 0;
    landDirty = true;
    trFx.innerHTML = '';
    trDark.style.opacity = trGlare.style.opacity = 0;
    hinted = [];
    trJob.classList.remove('on');
    trWorld.classList.remove('city', 'under');
    trHills.innerHTML = HILLS;
    inTown = false;
    objs = [];
    cars = [];
    stops = [];
    onTrain = [];
    dist = 0;
    genTo = polesTo = fieldsTo = tidied = 0;
    roadsTo = -750;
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
      while (roadsTo + 3000 < dist - 600) roadsTo += 3000;
      polesTo = Math.max(polesTo, Math.floor((dist - 600) / 260) * 260);
      fieldsTo = Math.max(fieldsTo, Math.floor((dist - 600) / 430) * 430);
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
    // an animal in the countryside: the nearest one under the finger, with some room round it
    if (t.closest && t.closest('#trW .trO')) return; // a platform or a person is in front
    const w = trWorld.getBoundingClientRect(),
      x = ((e.clientX - w.left) / w.width) * landW,
      y = ((e.clientY - w.top) / w.height) * VH,
      hit = land
        .filter(o => o.animal && !o.hide)
        .map(o => ({ o, p: onScreen(o) }))
        .filter(({ o, p }) => p && Math.abs(x - p.x) < (o.w / 2) * p.s + 8 && y < p.y + 8 && y > p.y - o.h * p.s - 8)
        .sort((a, b) => a.p.py - b.p.py)[0];
    if (!hit) return;
    ac();
    hit.o.moo = performance.now();
    landDirty = true;
    if (hit.o.animal === 'sheep') [0, 0.12, 0.24, 0.36].forEach(d => sweep(430, 390, 0.1, 'sawtooth', 0.035, d));
    else {
      sweep(190, 140, 0.9, 'sawtooth', 0.05);
      sweep(380, 280, 0.9, 'sine', 0.03);
    }
    logTap(hit.o.animal);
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
  reward() {
    return TRAIN_RIDE.reward();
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
