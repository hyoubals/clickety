// ---------- the desk at night (original): a slow jazz ballad in E flat, 32 bars (A A B A), 76 beats a minute ----------
// A vibraphone sings, a soft piano answers it, a double bass strolls and brushes sweep a snare. Off-beats are
// swung: "and" is two thirds of the way through a beat. Numbers are midi notes and beats, four to a bar.
const CJ_BEAT = 60 / 76;
let cbJazz = null; // {a, t0} while it plays, so the cat can nod along
// chords: the bass note, its fifth (or another good second note), and the piano's hand
const CJ_CH = {
  Fm: [41, 48, [56, 60, 63, 67]],
  Bb: [46, 41, [56, 60, 62, 67]],
  Eb: [39, 46, [55, 58, 62, 65]],
  Cm: [36, 43, [55, 58, 63, 67]],
  Gm: [43, 50, [53, 58, 62, 67]],
  C7: [36, 43, [52, 58, 61, 67]],
  Ab: [44, 39, [55, 60, 63, 70]],
  Db: [37, 44, [53, 59, 63, 68]],
  Bs: [46, 41, [56, 60, 63, 68]],
  Bb9: [46, 41, [56, 59, 62, 68]],
};
const CJ_A = [['Fm'], ['Bb'], ['Eb'], ['Cm'], ['Fm'], ['Bb'], ['Eb'], ['Gm', 'C7']],
  CJ_B = [['Ab'], ['Db'], ['Gm'], ['C7'], ['Fm'], ['Fm'], ['Bs'], ['Bb9']];
const CJ_FORM = [...CJ_A, ...CJ_A, ...CJ_B, ...CJ_A];
// the tune: [beat, note, length]
const CJ_TUNE_A = [
  [[1, 72, 0.6], [1.67, 75, 0.5], [2, 79, 1.8]],
  [[0, 77, 0.9], [1, 74, 0.6], [1.67, 72, 0.4], [2, 67, 1.8]],
  [[0, 74, 1.6], [2, 70, 0.6], [2.67, 67, 1.2]],
  [[2, 70, 0.6], [2.67, 72, 0.4], [3, 75, 0.9]],
  [[0, 79, 1.5], [1.67, 80, 0.3], [2, 79, 0.6], [2.67, 75, 1.2]],
  [[0, 74, 0.6], [0.67, 77, 0.4], [1, 79, 1.4], [2.67, 74, 0.4], [3, 72, 0.9]],
  [[0, 70, 3]],
  [],
];
const CJ_TUNE_A2 = [
  ...CJ_TUNE_A.slice(0, 4),
  [[0, 79, 0.9], [1, 82, 0.6], [1.67, 84, 1.8]],
  [[0, 82, 0.6], [0.67, 79, 0.4], [1, 77, 0.9], [2, 74, 0.6], [2.67, 72, 1]],
  [[0, 74, 1.6], [2, 72, 0.6], [2.67, 70, 1.4]],
  [],
];
const CJ_TUNE_B = [
  [[0, 72, 0.9], [1, 75, 0.6], [1.67, 79, 2]],
  [[0, 77, 1.5], [1.67, 75, 0.4], [2, 71, 1.8]],
  [[0, 70, 1.5], [2, 74, 0.6], [2.67, 77, 1.2]],
  [[0, 76, 1.5], [1.67, 73, 0.4], [2, 70, 1.8]],
  [[0, 67, 0.6], [0.67, 72, 0.4], [1, 75, 0.6], [1.67, 79, 2]],
  [[2, 77, 0.6], [2.67, 75, 0.4], [3, 72, 0.9]],
  [[0, 75, 1.9], [2, 72, 1.8]],
  [[0, 74, 1], [1.67, 71, 0.4], [2, 70, 1.8]],
];
const CJ_TUNE = [...CJ_TUNE_A, ...CJ_TUNE_A2, ...CJ_TUNE_B, ...CJ_TUNE_A2];
// the piano's little answers where the tune rests
const CJ_FILL = {
  7: [[0.67, 74, 0.3], [1, 77, 0.6], [1.67, 74, 0.3], [2, 73, 0.6], [2.67, 70, 0.3], [3, 67, 0.9]],
  15: [[1, 70, 0.3], [1.67, 74, 0.3], [2, 76, 0.6], [2.67, 79, 1]],
  31: [[0.67, 82, 0.3], [1, 79, 0.6], [1.67, 77, 0.3], [2, 76, 0.6], [2.67, 73, 1]],
};
// when the piano's hand comes down, bar by bar
const CJ_COMP = [[0, 2.67], [1.67], [0, 1.67], [0.67, 2.67]];
const cjHz = m => 440 * Math.pow(2, (m - 69) / 12);
// one bar of it, number i, starting at time t
function cjBar(a, out, i, t) {
  const n = i % 32,
    at = b => t + b * CJ_BEAT,
    env = (v, t0, up, d) => {
      const g = a.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(v, t0 + up);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + up + d);
      g.connect(out);
      return g;
    },
    osc = (type, f, t0, d, to) => {
      const o = a.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.connect(to);
      o.start(t0);
      o.stop(t0 + d);
      return o;
    },
    air = (type, f, q, to, t0, d) => {
      const s = a.createBufferSource(),
        k = a.createBiquadFilter();
      s.buffer = noiseBuf(a);
      s.loop = true;
      k.type = type;
      k.frequency.value = f;
      k.Q.value = q;
      s.connect(k);
      k.connect(to);
      s.start(t0, Math.random() * 0.8);
      s.stop(t0 + d);
      return k;
    };
  // vibraphone: a pure bar with its slow, turning shimmer
  const vibes = (m, t0, d, v) => {
    const f = cjHz(m),
      len = d + 1.3,
      g = env(v, t0, 0.005, len),
      wob = a.createGain(),
      w = a.createOscillator(),
      wg = a.createGain();
    wob.gain.value = 0.86;
    w.frequency.value = 4.6;
    wg.gain.value = 0.14;
    w.connect(wg);
    wg.connect(wob.gain);
    w.start(t0);
    w.stop(t0 + len);
    wob.connect(g);
    osc('sine', f, t0, len, wob);
    osc('sine', f * 4, t0, 0.35, env(v * 0.16, t0, 0.003, 0.3));
  };
  // felt piano
  const keys = (m, t0, d, v) => {
    const f = cjHz(m),
      g = env(v, t0, 0.008, d);
    osc('triangle', f, t0, d + 0.05, g);
    osc('sine', f * 2, t0, d * 0.5 + 0.05, env(v * 0.22, t0, 0.005, d * 0.5));
  };
  // double bass: a round pluck, with its octave so a small tablet's speaker carries it
  const bass = (m, t0, d, v) => {
    const f = cjHz(m);
    osc('sine', f, t0, d + 0.1, env(v, t0, 0.012, d));
    osc('triangle', f * 2, t0, d * 0.7 + 0.1, env(v * 0.42, t0, 0.008, d * 0.7));
    osc('sine', f * 3, t0, 0.12, env(v * 0.15, t0, 0.004, 0.1));
  };
  const chs = CJ_FORM[n],
    next = CJ_CH[CJ_FORM[(n + 1) % 32][0]][0],
    walk = n >= 16; // two to the bar at first; from the middle part on, it walks
  const step = to => (to - 1 < 36 ? to + 1 : to - 1); // a half step from the next note leads into it
  chs.forEach((c, j) => {
    const [root, fifth, hand] = CJ_CH[c],
      b0 = j * 2,
      then = j < chs.length - 1 ? CJ_CH[chs[j + 1]][0] : next;
    if (chs.length > 1) {
      bass(root, at(b0), 0.75, 0.42);
      bass(step(then), at(b0 + 1), 0.6, 0.32);
    } else if (walk) {
      const third = hand[0] - 12 < 38 ? hand[0] : hand[0] - 12;
      [root, third, fifth, step(then)].forEach((m, k) => bass(m, at(k), 0.72, k % 2 ? 0.34 : 0.42));
    } else {
      bass(root, at(0), 1.4, 0.44);
      bass(fifth, at(2), i % 2 ? 1.0 : 1.4, 0.36);
      if (i % 2) bass(step(then), at(3.67), 0.25, 0.26);
    }
    const hits = chs.length > 1 ? [b0 + (j ? 0 : 0.67)] : CJ_COMP[(i * 5 + (i >> 2)) % 4];
    hits.forEach(b => {
      if (CJ_FILL[n] && b > 0.6 && chs.length === 1) return;
      hand.forEach((m, k) => keys(m, at(b) + k * 0.012 + Math.random() * 0.008, b === 0 ? 1.9 : 1.1, 0.062));
    });
  });
  CJ_TUNE[n].forEach(([b, m, d]) => vibes(m, at(b) + 0.012, d * CJ_BEAT, 0.2));
  (CJ_FILL[n] || []).forEach(([b, m, d]) => keys(m, at(b), d * CJ_BEAT + 0.7, 0.11));
  // brushes: a sweep round the drum on every beat, a pat on two and four, and a whisper of cymbal
  for (let b = 0; b < 4; b++) {
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, at(b));
    g.gain.linearRampToValueAtTime(b % 2 ? 0.034 : 0.05, at(b + 0.45));
    g.gain.linearRampToValueAtTime(0.0001, at(b + 0.95));
    g.connect(out);
    const k = air('bandpass', 2600, 0.6, g, at(b), CJ_BEAT);
    k.frequency.linearRampToValueAtTime(4200, at(b + 0.9));
    if (b % 2) air('highpass', 3200, 0.5, env(0.075, at(b), 0.004, 0.11), at(b), 0.16);
  }
  [0, 1, 1.67, 2, 3, 3.67].forEach(b => air('highpass', 8500, 0.7, env(b % 1 ? 0.012 : 0.02, at(b), 0.003, 0.22), at(b), 0.28));
}
function playNightJazz() {
  const bus = musicBus(0.3);
  if (!bus) return () => {};
  const a = bus.a,
    bar = CJ_BEAT * 4,
    t0 = a.currentTime + 0.15,
    // the room: a short, dark echo
    echo = a.createDelay(1),
    back = a.createGain(),
    dark = a.createBiquadFilter(),
    mix = a.createGain();
  echo.delayTime.value = CJ_BEAT * 0.335;
  back.gain.value = 0.28;
  dark.type = 'lowpass';
  dark.frequency.value = 1700;
  mix.connect(bus.out);
  mix.connect(echo);
  echo.connect(dark);
  dark.connect(back);
  back.connect(echo);
  back.connect(bus.out);
  const me = (cbJazz = { a, t0 });
  let next = 0;
  const iv = setInterval(() => {
    const now = a.currentTime;
    if (t0 + next * bar < now - bar) next = Math.ceil((now - t0) / bar); // the tablet slept: carry on from here
    while (t0 + next * bar < now + 0.4) {
      cjBar(a, mix, next, t0 + next * bar);
      next++;
    }
  }, 60);
  return () => {
    clearInterval(iv);
    if (cbJazz === me) cbJazz = null;
    bus.stop();
  };
}
