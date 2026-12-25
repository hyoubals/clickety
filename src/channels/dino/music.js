// ---------- the valley's music (original): D minor pentatonic, 96 bpm, sixteen bars round and round ----------
// Only sounds that could be made with skin, wood, stone, bone and shell: a big hide drum that walks like
// something heavy, two log drums, a seed rattle, a marimba of ringing stones, a bone flute and a shell horn.
// Numbers are midi notes and beats; every bar is four beats.
const DM_BEAT = 60 / 96;
const DM_FLUTE = {
  4: [
    [0, 74, 1.5],
    [1.5, 77, 0.5],
    [2, 79, 1],
    [3, 81, 1],
  ],
  5: [
    [0, 84, 0.5],
    [0.5, 81, 1.5],
    [2, 79, 0.5],
    [2.5, 77, 0.5],
    [3, 79, 0.9],
  ],
  6: [
    [0, 77, 1],
    [1, 74, 0.5],
    [1.5, 72, 0.5],
    [2, 74, 1],
    [3, 77, 1],
  ],
  7: [
    [0, 79, 0.5],
    [0.5, 81, 0.5],
    [1, 79, 0.5],
    [1.5, 77, 0.5],
    [2, 74, 1.8],
  ],
  12: [
    [0, 81, 1],
    [1, 84, 1],
    [2, 86, 1.5],
    [3.5, 84, 0.5],
  ],
  13: [
    [0, 81, 0.5],
    [0.5, 79, 0.5],
    [1, 81, 2],
  ],
  14: [
    [0, 77, 1],
    [1, 79, 1],
    [2, 81, 0.5],
    [2.5, 79, 0.5],
    [3, 77, 1],
  ],
  15: [[0, 74, 3]],
};
// the stones: two bars that repeat under everything, and a tune of their own in the middle
const DM_STONES = [
  [
    [0, 62],
    [0.75, 69],
    [1.5, 72],
    [2, 69],
    [2.75, 67],
    [3.5, 65],
  ],
  [
    [0, 62],
    [0.75, 69],
    [1.5, 74],
    [2.25, 72],
    [3, 69],
    [3.5, 67],
  ],
];
const DM_STONE_TUNE = {
  8: [
    [0, 74],
    [0.5, 77],
    [1, 79],
    [1.5, 81],
    [2.5, 79],
    [3, 77],
  ],
  9: [
    [0, 79],
    [0.75, 77],
    [1.5, 74],
    [2.5, 72],
    [3, 74],
  ],
  10: [
    [0, 74],
    [0.5, 77],
    [1, 79],
    [1.5, 84],
    [2.5, 81],
    [3, 79],
  ],
  11: [
    [0, 81],
    [0.75, 79],
    [1.5, 77],
    [2.25, 74],
    [3, 74],
    [3.25, 74],
    [3.5, 74],
  ],
};
const DM_HORN = { 0: [50, 57], 3: [48, 55], 8: [50, 57], 11: [45, 52] };
// one bar of it, starting at time t
function dmBar(a, out, i, t) {
  const at = b => t + b * DM_BEAT,
    osc = (type, f, t0, d, to, bend) => {
      const o = a.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f, t0);
      if (bend) o.frequency.exponentialRampToValueAtTime(bend, t0 + d * 0.5);
      o.connect(to);
      o.start(t0);
      o.stop(t0 + d + 0.05);
      return o;
    },
    hit = (v, t0, d) => {
      const g = a.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(v, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      g.connect(out);
      return g;
    },
    air = (type, f, q, to, t0, d) => {
      const s = a.createBufferSource(),
        n = a.createBiquadFilter();
      s.buffer = noiseBuf(a);
      s.loop = true;
      n.type = type;
      n.frequency.value = f;
      n.Q.value = q;
      s.connect(n);
      n.connect(to);
      s.start(t0, Math.random() * 0.8);
      s.stop(t0 + d + 0.05);
    };
  // a footstep: deep skin, with enough middle to be heard on a tablet
  const stomp = (b, v) => {
    osc('sine', 118, at(b), 0.5, hit(v, at(b), 0.5), 54);
    osc('triangle', 210, at(b), 0.16, hit(v * 0.45, at(b), 0.16), 95);
    air('lowpass', 420, 0.7, hit(v * 0.5, at(b), 0.09), at(b), 0.1);
  };
  const log = (b, f, v) => {
    osc('sine', f, at(b), 0.2, hit(v, at(b), 0.2), f * 0.94);
    osc('sine', f * 2.42, at(b), 0.07, hit(v * 0.35, at(b), 0.07));
    air('bandpass', f * 4, 3, hit(v * 0.3, at(b), 0.03), at(b), 0.04);
  };
  const stone = (b, n, v) => {
    const f = midi(n),
      t0 = at(b) + Math.random() * 0.008;
    osc('sine', f, t0, 0.8, hit(v, t0, 0.8));
    osc('sine', f * 2.76, t0, 0.28, hit(v * 0.3, t0, 0.28));
    osc('sine', f * 5.4, t0, 0.09, hit(v * 0.14, t0, 0.09));
  };
  const flute = (b, n, len) => {
    const f = midi(n),
      t0 = at(b),
      d = len * DM_BEAT * 0.96,
      g = a.createGain(),
      br = a.createGain(),
      v = 0.23;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + 0.06);
    g.gain.linearRampToValueAtTime(v * 0.78, t0 + d * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t0 + d + 0.05);
    g.connect(out);
    [
      ['sine', 1, 1],
      ['sine', 2, 0.22],
      ['triangle', 3, 0.05],
    ].forEach(([type, k, m]) => {
      const p = a.createGain(),
        o = osc(type, f * k * 0.955, t0, d + 0.05, p);
      p.gain.value = m;
      p.connect(g);
      o.frequency.linearRampToValueAtTime(f * k, t0 + 0.07); // blown up to the note
      if (len < 1) return;
      const l = a.createOscillator(),
        lg = a.createGain();
      l.frequency.value = 4.8;
      lg.gain.setValueAtTime(0, t0 + 0.25);
      lg.gain.linearRampToValueAtTime(f * k * 0.009, t0 + 0.6);
      l.connect(lg);
      lg.connect(o.frequency);
      l.start(t0);
      l.stop(t0 + d + 0.1);
    });
    br.gain.value = 0.55;
    br.connect(g);
    air('bandpass', f * 1.5, 2.2, br, t0, d);
    air('highpass', 3000, 0.5, hit(0.04, t0, 0.07), t0, 0.08);
  };
  const horn = (n, len, v) => {
    const t0 = at(0),
      d = len * DM_BEAT,
      lp = a.createBiquadFilter(),
      g = a.createGain();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, t0);
    lp.frequency.linearRampToValueAtTime(760, t0 + d * 0.4);
    lp.frequency.linearRampToValueAtTime(280, t0 + d);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + d * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t0 + d);
    lp.connect(g);
    g.connect(out);
    const o = osc('sawtooth', midi(n) * 0.97, t0, d, lp);
    o.frequency.linearRampToValueAtTime(midi(n), t0 + 0.35);
    osc('triangle', midi(n) * 1.003, t0, d, lp);
  };

  const p = i % 16,
    mid = p >= 8 && p < 12;
  stomp(0, 0.95);
  stomp(2, 0.8);
  if (p % 2) stomp(3.5, 0.42);
  else stomp(1.5, 0.42);
  [
    [0.75, 294, 0.24],
    [1, 220, 0.34],
    [1.75, 294, 0.24],
    [2.5, 220, 0.3],
    [3, 294, 0.34],
    [3.25, 220, 0.2],
  ].forEach(l => log(...l));
  if (p % 4 === 3) [3.5, 3.625, 3.75, 3.875].forEach((b, k) => log(b, k % 2 ? 294 : 220, 0.18 + k * 0.05));
  for (let e = 0; e < 8; e++) {
    const g = a.createGain(),
      v = e % 2 ? 0.075 : 0.035,
      t0 = at(e / 2 + (e % 2 ? 0.05 : 0)); // the off-beats lean back a little
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
    g.connect(out);
    air('bandpass', 5600, 1.1, g, t0, 0.12);
  }
  DM_STONES[p % 2].forEach(([b, n]) => stone(b, n, mid ? 0.09 : 0.17));
  (DM_STONE_TUNE[p] || []).forEach(([b, n]) => stone(b, n, 0.27));
  (DM_FLUTE[p] || []).forEach(n => flute(...n));
  (DM_HORN[p] || []).forEach((n, k) => horn(n, p === 3 || p === 11 ? 4 : 8, k ? 0.1 : 0.17));
}
function playValley() {
  const bus = musicBus(0.12);
  if (!bus) return () => {};
  const a = bus.a,
    bar = DM_BEAT * 4,
    t0 = a.currentTime + 0.15;
  let next = 0;
  const iv = setInterval(() => {
    const now = a.currentTime;
    if (t0 + next * bar < now - bar) next = Math.ceil((now - t0) / bar); // the tablet slept: carry on from here
    while (t0 + next * bar < now + 0.4) {
      dmBar(a, bus.out, next, t0 + next * bar);
      next++;
    }
  }, 60);
  return () => {
    clearInterval(iv);
    bus.stop();
  };
}
