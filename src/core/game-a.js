const $ = s => document.querySelector(s);
// What a response counts as is decided in scoring.js; this file shows the outcome.
const SC = window.ClicketyScoring;
const $$ = s => [...document.querySelectorAll(s)];
const esc = s =>
  String(s).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const DEF = {
  afterErr: 'small',
  freePlay: 10,
  picMode: false,
  picRatio: 3,
  picPass: 2,
  picSessions: 2,
  picReinf: 'mix',
  music: true,
  words: ['cat', 'dog', 'ball', 'fish', 'cup', 'sun', 'book', 'car', 'shoe', 'apple', 'cookie', 'bed'],
  perGame: 8,
  maxTrials: 20,
  choices: 3,
  onWrong: 'retry',
  prefix: '',
  textCase: 'lower',
  rate: 0.85,
  voice: '',
  sfx: true,
  flip: true,
};
const WRONG = { retry: 'repeat the instruction and retry', show: 'highlight the answer', next: 'move on' };
let S = { ...DEF };
let G = null;
let voices = [];
let AC = null;
const synth = window.speechSynthesis;
const tiles = $('#tiles');
const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : d;
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  },
};

// ---------- tablets that can't keep up ----------
// How smoothly the rewards play is watched. If the screen misses its beat through three of them, the app
// goes easy on the tablet for the rest of the day (LITE): the drawn effects are a little less sharp, and the
// background holds still while the cards are up. Nothing about the trials changes.
let LITE = store.get('liteDay', '') === new Date().toDateString();
const canvasScale = max => (LITE ? 1 : Math.min(max, window.devicePixelRatio || 1));
let paceBad = 0;
function goLite() {
  LITE = true;
  store.set('liteDay', new Date().toDateString());
  document.getElementById('app').classList.add('lite');
  dispatchEvent(new Event('resize')); // the canvases take their size again
}
function watchPace() {
  if (LITE) return;
  const t0 = performance.now();
  let last = t0,
    n = 0,
    slow = 0;
  requestAnimationFrame(function step(t) {
    const d = t - last;
    last = t;
    if (document.hidden || d > 1000) return; // put away for a moment: this one doesn't count
    n++;
    if (d > 45) slow++;
    if (t - t0 < 2400) return requestAnimationFrame(step);
    if (slow > n * 0.35 && ++paceBad >= 3) goLite();
  });
}
if (LITE) document.getElementById('app').classList.add('lite');

const shuffle = a => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const fmt = w =>
  S.textCase === 'upper'
    ? w.toUpperCase()
    : S.textCase === 'cap'
      ? w.charAt(0).toUpperCase() + w.slice(1)
      : w.toLowerCase();

function loadVoices() {
  if (!synth) return;
  voices = synth.getVoices().filter(v => /^en/i.test(v.lang));
  $('#voice').innerHTML =
    '<option value="">Default</option>' +
    voices.map(v => `<option value="${esc(v.voiceURI)}">${esc(v.name)} (${esc(v.lang)})</option>`).join('');
  $('#voice').value = S.voice;
}
// done() runs once when the speech ends, or after a length-based fallback if the
// device never reports the end (or has no speech at all).
function speak(t, pitch, done, onStart) {
  let began = false;
  const st = () => {
    if (!began) {
      began = true;
      clearTimeout(sfb);
      if (onStart) onStart();
    }
  };
  let fired = false;
  const fin = () => {
    st();
    if (!fired) {
      fired = true;
      clearTimeout(fb);
      if (done) done();
    }
  };
  // if the device never reports the start of speech, carry on after 1 s
  const sfb = setTimeout(st, 1000);
  // Browsers often report the end of speech late (or never), which made taps right after the
  // word seem ignored. So responses unlock at whichever comes first: the reported end, an
  // estimate of the word's length counted from when speech actually starts, or a fallback.
  const r = S.rate || 1,
    fb = setTimeout(fin, Math.min(2500, 900 + (t.length * 90) / r));
  if (!synth) {
    st();
    return;
  }
  try {
    const u = new SpeechSynthesisUtterance(t);
    u.rate = S.rate;
    u.lang = 'en-US';
    if (pitch) u.pitch = pitch;
    const v = voices.find(x => x.voiceURI === S.voice);
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    }
    musicDuck(1500 + (t.length * 120) / r);
    u.onstart = () => {
      st();
      setTimeout(fin, Math.min(1600, 180 + (t.length * 65) / r));
    };
    u.onend = u.onerror = () => {
      musicDuck(0);
      fin();
    };
    if (synth.speaking || synth.pending) {
      synth.cancel();
      setTimeout(() => synth.speak(u), 80);
    } else synth.speak(u);
  } catch (e) {
    fin();
  }
}
const say = done => {
  if (G && G.cur && !G.cur.done) speak(G.cur.text, 0, done);
};
// Present the instruction, then accept responses only once it has finished.
// Responses count from the moment the word starts (and the cards are showing). A tap before
// that is not scored: the card gives a small "wait" pulse and the tap is logged as early.
// A tap up to 150 ms before the device reports the start of speech still counts, because
// some tablets report it late.
function presentSD(c, visibleMs) {
  c.sdPending = true;
  let started = false,
    visible = !visibleMs;
  const open = () => {
    if (!started || !visible || !G || G.cur !== c || c.done || !c.sdPending) return;
    c.sdPending = false;
    c.t0 = Date.now();
    G.lock = false;
    app.classList.add('trialOn', 'inert');
    const held = SC.takeHeld(c, G, Date.now(), b => b.isConnected);
    if (held) tap(held);
  };
  if (visibleMs)
    setTimeout(() => {
      visible = true;
      open();
    }, visibleMs);
  if (G && G.cur && !G.cur.done)
    speak(c.text, 0, null, () => {
      started = true;
      open();
    });
  else {
    started = true;
    open();
  }
}
function earlyTap(b) {
  SC.earlyTap(G.cur, G, b, Date.now());
  b.classList.remove('wait');
  void b.offsetWidth;
  b.classList.add('wait');
  setTimeout(() => b.classList.remove('wait'), 400);
}

// The sound engine. Some browsers leave it stuck ("suspended" or "interrupted", often after
// speech or switching tabs) even after resume(). If it is still stuck the next time the child
// taps, it is replaced with a fresh one (created inside the tap, so the browser allows it).
let acTries = 0,
  acFresh = 0,
  lastTap = 0;
addEventListener(
  'pointerdown',
  () => {
    lastTap = Date.now();
  },
  true
);
addEventListener(
  'keydown',
  () => {
    lastTap = Date.now();
  },
  true
);
// Muted (top-bar speaker): music and sound effects stop; the spoken instruction still plays.
let MUTED = (() => {
  try {
    return localStorage.getItem('muted') === '1';
  } catch (e) {
    return false;
  }
})();
function ac() {
  if (MUTED) {
    if (AC && AC.state === 'running')
      try {
        AC.suspend();
      } catch (e) {}
    return AC;
  }
  if (AC && AC.state === 'closed') AC = null;
  if (
    AC &&
    AC.state !== 'running' &&
    acTries >= 1 &&
    Date.now() - lastTap < 1000 &&
    Date.now() - acFresh > 1500
  ) {
    try {
      AC.close();
    } catch (e) {}
    AC = null;
    RVB = null;
    acTries = 0;
    if (MUS) {
      MUS = null;
      setTimeout(() => {
        if (!MUS) playMusic();
      }, 50);
    }
  }
  if (!AC) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (C)
      try {
        AC = new C();
        acFresh = Date.now();
        AC.onstatechange = () => {
          if (AC && AC.state === 'running') acTries = 0;
        };
      } catch (e) {}
  }
  if (AC && AC.state !== 'running') {
    acTries++;
    try {
      const p = AC.resume();
      if (p && p.then)
        p.then(
          () => {
            if (AC && AC.state === 'running') acTries = 0;
          },
          () => {}
        );
    } catch (e) {}
  }
  return AC;
}
function tone(f, t0, d, type, vol, f2) {
  if (MUTED) return;
  const a = ac();
  if (!a || !S.sfx) return;
  const o = a.createOscillator(),
    g = a.createGain(),
    t = a.currentTime + t0;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  g.connect(a.destination);
  o.start(t);
  o.stop(t + d + 0.05);
}
const sfxBloop = () => tone(330, 0, 0.2, 'sine', 0.1, 250);
function ding(t0 = 0) {
  tone(1568, t0, 1, 'sine', 0.34);
  tone(3136, t0, 0.55, 'sine', 0.1);
  tone(4327, t0, 0.25, 'sine', 0.05);
  tone(2093, t0 + 0.09, 0.9, 'sine', 0.2);
}
function sweep(f1, f2, d, type, vol, t0, lr, ld) {
  if (MUTED) return;
  const a = ac();
  if (!a || !S.sfx) return;
  const t = a.currentTime + (t0 || 0),
    o = a.createOscillator(),
    g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f1, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + d);
  if (lr) {
    const l = a.createOscillator(),
      lg = a.createGain();
    l.frequency.value = lr;
    lg.gain.value = ld;
    l.connect(lg);
    lg.connect(o.frequency);
    l.start(t);
    l.stop(t + d + 0.05);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.setValueAtTime(vol, t + d * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  g.connect(a.destination);
  o.start(t);
  o.stop(t + d + 0.05);
}

// The token board: one gold star for each correct answer he has earned, and an empty ring for each to go.
// award: this answer has just earned one, so the newest star drops into its ring.
const TOKEN =
  '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="21" fill="#e79a0c"/><circle cx="22" cy="21" r="18.5" fill="#ffc62e"/><circle cx="22" cy="21" r="15" fill="none" stroke="#f0a818" stroke-width="2"/><path d="M22 9.5l3.6 7.5 8.2 1.1-6 5.7 1.5 8.2-7.300-4-7.300 4 1.5-8.2-6-5.7 8.2-1.1z" fill="#fff"/></svg>';
function renderPips(award) {
  const box = $('#pips');
  box.classList.toggle('on', !!G);
  box.innerHTML = G
    ? '<div class="tokens">' +
      Array.from({ length: G.n }, (w, i) => {
        const got = i < G.good;
        return `<span class="pip${got ? ' done' : i === G.good ? ' now' : ''}${award === true && i === G.good - 1 ? ' new' : ''}">${got ? TOKEN : ''}</span>`;
      }).join('') +
      '</div>'
    : '';
  if (!G) return;
  box.setAttribute('aria-label', `${Math.min(G.good, G.n)} of ${G.n} tokens`);
  if (award === true) retrigger(box.firstChild, 'bump', 700);
  fitPips();
}
// as big as the bar allows: the fewest rows that give the largest tokens, with the rows evenly filled
function fitPips() {
  const box = $('#pips'),
    b = box.firstChild;
  if (!G || !b) return;
  const gap = 6,
    W = box.clientWidth - 26,
    H = 58;
  let best = { s: 0, cols: G.n };
  for (let rows = 1; rows <= 4; rows++) {
    const cols = Math.ceil(G.n / rows),
      s = Math.floor(Math.min(44, (W - gap * (cols - 1)) / cols, (H - gap * (rows - 1)) / rows));
    if (s > best.s) best = { s, cols };
  }
  b.style.setProperty('--tk', Math.max(10, best.s) + 'px');
  b.style.gridTemplateColumns = `repeat(${best.cols},var(--tk))`;
}
addEventListener('resize', fitPips);

const SILENT =
  'data:audio/wav;base64,UklGRl4RAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YToRAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
document.addEventListener(
  'pointerdown',
  () => {
    if (AC) ac();
  },
  true
);
// ================= music =================
// Songs are note lists played by a small look-ahead scheduler on the shared AudioContext.
// A channel opts in with music(): return playSong(SONG). Speech ducks the music.
let MUS = null,
  duckUntil = 0;
function musicDuck(ms) {
  duckUntil = ms ? Date.now() + ms : 0;
}
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
// A music output: fades in, ducks while words are spoken, fades out on stop().
// Any channel's music player should send its sound into bus.out.
function musicBus(vol) {
  const a = ac();
  if (!a) return null;
  const out = a.createGain();
  out.connect(a.destination);
  out.gain.setValueAtTime(0.0001, a.currentTime);
  out.gain.exponentialRampToValueAtTime(vol, a.currentTime + 1.5);
  let ducked = false;
  const iv = setInterval(() => {
    const now = a.currentTime,
      d = Date.now() < duckUntil || (synth && synth.speaking);
    if (d !== ducked) {
      ducked = d;
      out.gain.cancelScheduledValues(now);
      out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), now);
      out.gain.exponentialRampToValueAtTime(d ? vol * 0.12 : vol, now + (d ? 0.15 : 0.8));
    }
  }, 60);
  return {
    a,
    out,
    stop() {
      clearInterval(iv);
      const now = a.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), now);
      out.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
      setTimeout(() => {
        try {
          out.disconnect();
        } catch (e) {}
      }, 1200);
    },
  };
}
// Shared reverb (a generated 3 s hall) for big moments.
let RVB = null;
function reverb() {
  const a = ac();
  if (!a) return null;
  if (RVB && RVB.context === a) return RVB;
  const len = a.sampleRate * 3,
    b = a.createBuffer(2, len, a.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  RVB = a.createConvolver();
  RVB.buffer = b;
  RVB.connect(a.destination);
  return RVB;
}
function playSong(song) {
  const bus = musicBus(song.vol);
  if (!bus) return () => {};
  const a = bus.a,
    out = bus.out,
    lp = a.createBiquadFilter(),
    dl = a.createDelay(1),
    fb = a.createGain(),
    wet = a.createGain();
  lp.type = 'lowpass';
  lp.frequency.value = song.lowpass || 2600;
  dl.delayTime.value = song.echo || 0.33;
  fb.gain.value = song.fb ?? 0.32;
  wet.gain.value = song.wet ?? 0.28;
  lp.connect(out);
  lp.connect(dl);
  dl.connect(fb);
  fb.connect(dl);
  dl.connect(wet);
  wet.connect(out);
  const beat = 60 / song.bpm,
    barLen = beat * song.beats,
    loop = song.bars.length * barLen;
  let t0 = a.currentTime + 0.15,
    nextBar = 0,
    alive = true;
  function note(f, t, d, type, vol, vib) {
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = type;
    o.frequency.value = f;
    if (vib) {
      const l = a.createOscillator(),
        lg = a.createGain();
      l.frequency.value = 5;
      lg.gain.value = f * 0.006;
      l.connect(lg);
      lg.connect(o.frequency);
      l.start(t);
      l.stop(t + d + 0.3);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.06, d / 3));
    g.gain.setValueAtTime(vol, t + d * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.25);
    o.connect(g);
    g.connect(lp);
    o.start(t);
    o.stop(t + d + 0.3);
  }
  function scheduleBar(i, t) {
    const [chord, mel] = song.bars[i];
    const [root, ...tri] = song.chords[chord];
    note(midi(root + 12), t, beat * 0.9, 'triangle', 0.2); // oom (up an octave so iPad speakers can play it)
    for (let b = 1; b < song.beats; b++)
      tri.forEach(n => note(midi(n), t + b * beat, beat * 0.55, 'sine', 0.06)); // pah pah
    let bt = 0;
    mel.forEach(([n, len]) => {
      if (n) {
        const d = len * beat * (song.stacc || 0.95);
        note(midi(n), t + bt * beat, d, song.lead || 'triangle', song.leadVol || 0.22, !song.noVib);
        note(midi(n + 12), t + bt * beat, d, 'sine', 0.05);
      }
      bt += len;
    });
  }
  const iv = setInterval(() => {
    if (!alive) return;
    const now = a.currentTime;
    while (t0 + nextBar * barLen < now + 0.4) {
      const i = nextBar % song.bars.length;
      scheduleBar(i, t0 + nextBar * barLen);
      nextBar++;
    }
  }, 60);
  return () => {
    alive = false;
    clearInterval(iv);
    bus.stop();
  };
}
function stopMusic() {
  if (MUS) {
    MUS();
    MUS = null;
  }
}
function playMusic() {
  stopMusic();
  if (MUTED || !G || onMenu() || !S.music || !CH().music || G.good >= G.n || G.trials.length >= G.max) return;
  MUS = CH().music();
}
function unlockAudio() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch (e) {}
  try {
    const a = new Audio(SILENT);
    a.setAttribute('playsinline', '');
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
  try {
    if (synth && synth.paused) synth.resume();
  } catch (e) {}
  try {
    if (synth && !unlockAudio.done) {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      synth.speak(u);
      unlockAudio.done = true;
    }
  } catch (e) {}
}
const sceneEl = $('.scene');
const TYPES = {
  word: 'Word match',
  match: 'Picture match',
  lr: 'Receptive ID',
  probe: 'Probe',
  cat: 'Categories (BT-scored)',
};
const AFTER_ERR = {
  full: 'the full reward',
  small: 'a brief acknowledgment, no reward or progress',
  none: 'nothing, the game moves on',
};
const MODES = {
  rid: 'Receptive ID (photos)',
  match: 'Picture matching (photos)',
  words: 'Word matching',
  cat: 'Categories, BT-scored (experimental)',
  custom: 'Custom (settings)',
};
const modeName = () => MODES[S.mode] || MODES.custom;
const FOODS = [
  [
    'cupcake',
    '<path d="M24 54L33 94H67L76 54Z" fill="#ff7aa8"/><path d="M38 56L42 92M50 56V92M62 56L58 92" stroke="#ffb3cf" stroke-width="4"/><path d="M16 56C10 42 24 34 32 38C30 22 50 14 58 26C72 20 88 34 82 46C92 50 88 60 78 58Z" fill="#fff4f8"/><g><rect x="30" y="40" width="7" height="3" rx="1.5" fill="#4cc9f0" transform="rotate(-30 33 41)"/><rect x="50" y="32" width="7" height="3" rx="1.5" fill="#ffd23f" transform="rotate(20 53 33)"/><rect x="64" y="44" width="7" height="3" rx="1.5" fill="#7bd389" transform="rotate(-10 67 45)"/><rect x="44" y="48" width="7" height="3" rx="1.5" fill="#b17cf0" transform="rotate(40 47 49)"/></g><path d="M58 14q4-8 10-10" stroke="#5a8f3c" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="57" cy="18" r="7" fill="#e63946"/><circle cx="55" cy="16" r="2" fill="#fff" opacity=".7"/>',
  ],
  [
    'hamburger',
    '<path d="M12 50C12 20 88 20 88 50Z" fill="#f4a340"/><g fill="#fff3d6"><ellipse cx="34" cy="34" rx="3" ry="1.8"/><ellipse cx="50" cy="28" rx="3" ry="1.8"/><ellipse cx="66" cy="34" rx="3" ry="1.8"/><ellipse cx="44" cy="40" rx="3" ry="1.8"/><ellipse cx="58" cy="41" rx="3" ry="1.8"/></g><path d="M10 52Q18 46 26 52T42 52T58 52T74 52T90 52L88 58H12Z" fill="#6cc24a"/><path d="M14 58H86L80 70H60L56 76L52 70H20Z" fill="#ffd23f"/><rect x="12" y="62" width="76" height="12" rx="6" fill="#7a4a2a"/><path d="M12 78H88V82C88 90 80 92 50 92C20 92 12 90 12 82Z" fill="#f4a340"/>',
  ],
  [
    'pizza',
    '<path d="M18 24L82 24L50 94Z" fill="#ffd166"/><path d="M14 18Q50 8 86 18L84 30Q50 20 16 30Z" fill="#e39b3a"/><g fill="#d64545"><circle cx="38" cy="38" r="7"/><circle cx="60" cy="42" r="6"/><circle cx="48" cy="62" r="6"/></g><path d="M66 34q3 10 1 16" stroke="#ffe7a3" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="40" cy="80" r="2" fill="#6cc24a"/><circle cx="56" cy="52" r="2" fill="#6cc24a"/>',
  ],
  [
    'donut',
    '<path fill-rule="evenodd" d="M50 14A36 36 0 1 1 49.9 14ZM50 40A10 10 0 1 0 50.1 40Z" fill="#e8b06a"/><path fill-rule="evenodd" d="M50 18C66 16 82 28 82 44C86 56 76 74 62 78C52 84 36 80 28 72C16 64 16 46 22 36C28 24 40 18 50 18ZM50 40A10 10 0 1 0 50.1 40Z" fill="#ff7aa8"/><g stroke-width="3.5" stroke-linecap="round"><path d="M32 34l5 3" stroke="#4cc9f0"/><path d="M62 28l4-4" stroke="#ffd23f"/><path d="M70 50l5 2" stroke="#7bd389"/><path d="M38 64l-3 5" stroke="#fff"/><path d="M58 66l5 3" stroke="#b17cf0"/><path d="M28 50l-4 3" stroke="#ffd23f"/></g>',
  ],
  [
    'ice cream',
    '<path d="M30 50L50 96L70 50Z" fill="#e9a23b"/><path d="M36 58L58 82M44 52L64 70M64 58L42 82M56 52L36 70" stroke="#c97f22" stroke-width="2.5"/><circle cx="40" cy="44" r="15" fill="#8fe3c0"/><circle cx="60" cy="44" r="15" fill="#ff9ad5"/><circle cx="50" cy="28" r="15" fill="#fff4d6"/><circle cx="50" cy="12" r="5" fill="#e63946"/><circle cx="44" cy="24" r="3" fill="#fff" opacity=".7"/>',
  ],
  [
    'watermelon',
    '<path d="M8 36A42 42 0 0 0 92 36Z" fill="#3fae5a"/><path d="M14 36A36 36 0 0 0 86 36Z" fill="#c9f2b0"/><path d="M18 36A32 32 0 0 0 82 36Z" fill="#ff5a6e"/><g fill="#2b1a1a"><ellipse cx="36" cy="46" rx="2" ry="3.5"/><ellipse cx="50" cy="52" rx="2" ry="3.5"/><ellipse cx="64" cy="46" rx="2" ry="3.5"/><ellipse cx="44" cy="58" rx="2" ry="3.5"/><ellipse cx="57" cy="60" rx="2" ry="3.5"/></g>',
  ],
  [
    'taco',
    '<path d="M10 74C10 40 30 24 50 24C70 24 90 40 90 74Z" fill="#f4c04a"/><path d="M18 70C18 44 34 32 50 32C66 32 82 44 82 70" fill="#7a4a2a"/><path d="M18 52Q26 40 34 48T50 40T66 48T82 52" stroke="#6cc24a" stroke-width="8" fill="none" stroke-linecap="round"/><g fill="#e63946"><circle cx="34" cy="44" r="4"/><circle cx="56" cy="38" r="4"/><circle cx="70" cy="48" r="4"/></g><path d="M10 74C10 40 30 24 50 24" stroke="#e0a630" stroke-width="5" fill="none"/>',
  ],
  [
    'hot dog',
    '<rect x="8" y="42" width="84" height="26" rx="13" fill="#d0533a"/><path d="M12 52C12 72 88 72 88 52L88 64C88 84 12 84 12 64Z" fill="#f4a340"/><path d="M18 50Q26 44 34 50T50 50T66 50T82 50" stroke="#ffd23f" stroke-width="4" fill="none" stroke-linecap="round"/>',
  ],
  [
    'fries',
    '<g fill="#ffd23f"><rect x="26" y="14" width="8" height="46" rx="3" transform="rotate(-12 30 60)"/><rect x="36" y="8" width="8" height="46" rx="3" transform="rotate(-4 40 54)"/><rect x="46" y="12" width="8" height="46" rx="3" transform="rotate(3 50 58)"/><rect x="56" y="6" width="8" height="46" rx="3" transform="rotate(8 60 52)"/><rect x="64" y="14" width="8" height="46" rx="3" transform="rotate(14 68 60)"/><rect x="41" y="20" width="8" height="46" rx="3" transform="rotate(-8 45 66)"/></g><path d="M20 46H80L72 94H28Z" fill="#e63946"/><path d="M38 64a12 12 0 0 0 24 0" fill="#fff" opacity=".9"/>',
  ],
  [
    'popsicle',
    '<rect x="44" y="70" width="12" height="26" rx="6" fill="#e9c08a"/><path d="M26 22C26 8 74 8 74 22V72H26Z" fill="#ff8fb1"/><path d="M26 46H74V72H26Z" fill="#8fe3c0"/><path d="M34 20v40" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>',
  ],
];
function nextFood() {
  if (!G) return pick(FOODS);
  if (!G.foods || !G.foods.length) G.foods = shuffle(FOODS);
  return G.foods.pop();
}
// The scene starts to act once the token has landed and the cards are out of the way.
const whenCardsClear = fn => setTimeout(fn, 700);
const BACK =
  '<span class="back"><svg viewBox="0 0 60 40"><path d="M6 34C18 30 26 16 30 4C34 18 40 28 54 34Z" fill="#fff"/><path d="M2 36q7-5 14 0t14 0t14 0t14 0" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg></span>';
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- choosing a trial ----------
// Word mode: spoken word -> printed word. Picture mode (experimental): see pictures.js.
// The mode is fixed when a game starts; switching it in Settings applies next game.
function chooseTrial() {
  if (G.cat) return catTrial();
  if (G.pic) return choosePicTrial();
  const w = G.words[G.wi++ % G.words.length];
  return { type: 'word', word: w, text: (S.prefix.trim() ? S.prefix.trim() + ' ' : '') + w };
}
// Picture mode needs photos of 2+ words that are not Off; until then a game plays word matching.
const usePics = () => S.picMode && picPlayable();
const canPlay = () => S.mode === 'cat' || usePics() || S.words.length >= 2;

function startGame() {
  unlockAudio();
  if (!canPlay()) {
    openSettings();
    return;
  }
  ac();
  channelsNewGame(); // before G: keeps the random order of word shuffles the same as when the core did this
  G = {
    n: S.perGame,
    max: Math.max(S.maxTrials || 20, S.perGame),
    i: 0,
    good: 0,
    trials: [],
    lock: false,
    lastPos: -1,
    started: new Date(),
    taps: {},
    words: shuffle(S.words),
    wi: 0,
    chan: [],
    startTheme: theme,
    cat: S.mode === 'cat',
  };
  if (!G.cat && usePics()) picSessionStart();
  $('#catBar').hidden = !G.cat;
  stopFreePlay();
  resetChannels();
  applyTheme(theme);
  playMusic();
  showScreen(null);
  nextTrial(true);
}

function clearTrial() {
  app.classList.remove('trialOn', 'inert', 'cardsUp', 'catOn');
  $('#sample').hidden = true;
  if (G && G.cat) catApply();
}
// Lower the card layer once the response is over; the field is tappable again.
const cardsDown = ms =>
  setTimeout(() => {
    if (G && G.cur && G.cur.done) app.classList.remove('cardsUp');
  }, ms || 0);
function nextTrial(now) {
  clearTrial();
  setTimeout(updateChan, 0);
  if (G.good >= G.n || G.trials.length >= G.max) return finish();
  let sp;
  try {
    sp = chooseTrial();
  } catch (e) {
    // Never leave him stuck on a blank shelf: fall back to a word trial, or end the game.
    console.error('trial choice failed', e);
    if (S.words.length >= 2) {
      const w = pick(S.words);
      sp = { type: 'word', word: w, text: w };
    } else return finish();
  }
  G.cur = {
    ...sp,
    first: null,
    firstDesc: null,
    ok: null,
    err: null,
    attempts: 0,
    latency: null,
    prompted: false,
    fed: false,
    t0: Date.now(),
    down: !!S.flip,
  };
  G.lock = false;
  renderPips();
  if (sp.type === 'cat') {
    catStart(G.cur);
    return;
  }
  const word = sp.word,
    pool = sp.pool || S.words,
    k = Math.min(S.choices, pool.length);
  // Position of the correct card: truly random (repeats allowed, so "not where it was last
  // time" is no cue), but never more than 3 trials in a row in the same place.
  const P = G.posHist || (G.posHist = []);
  let pos = Math.floor(Math.random() * k);
  if (P.length >= 3 && P.slice(-3).every(p => p === pos)) {
    const o = [...Array(k).keys()].filter(p => p !== pos);
    pos = o[Math.floor(Math.random() * o.length)];
  }
  P.push(pos);
  const ch = shuffle(pool.filter(w => w !== word)).slice(0, k - 1);
  ch.splice(pos, 0, word);
  G.lastPos = pos;
  G.cur.choices = ch;
  G.cur.pos = pos;
  if (sp.pic) {
    picNewTrial();
    const e = picFile(word);
    G.cur.photo = e && e.file;
  }
  const face = w => (sp.pic ? picImg(w) : esc(fmt(w)));
  tiles.innerHTML = ch
    .map(
      w =>
        `<button class="tile${sp.pic ? ' pic' : ''}${S.flip ? ' down' : ''}" data-w="${esc(w)}"><span class="face">${face(w)}</span>${BACK}</button>`
    )
    .join('');
  app.classList.add('cardsUp');
  if (sp.type === 'match') {
    const s = $('#sample');
    s.innerHTML = `<div class="tile pic sampleCard"><span class="face">${picImg(word)}</span></div>`;
    s.hidden = false;
  }
  lastLook = Date.now();
  lookEl(tiles);
  if (S.flip) {
    setMouth(false);
    return;
  }
  setMouth(true);
  G.lock = true;
  const c0 = G.cur;
  c0.sdPending = true;
  setTimeout(
    () => {
      if (G && G.cur === c0) presentSD(c0);
    },
    now ? 0 : 450
  );
}
function reveal() {
  const c = G.cur;
  if (!c || !c.down) return;
  c.down = false;
  G.lock = true;
  updateChan();
  // Quick turn: cards land about 0.25 s after the word, so the gap feels immediate.
  const ts = [...tiles.children],
    flipAll = () =>
      ts.forEach((t, i) =>
        setTimeout(() => {
          t.classList.add('flipping');
          setTimeout(() => t.classList.remove('down'), 120);
          setTimeout(() => t.classList.remove('flipping'), 250);
        }, i * 35)
      );
  const flipMs = ts.length * 35 + 150;
  setMouth(true);
  tone(660, 0, 0.12, 'sine', 0.08, 990);
  // Matching: "match" first, choices turn over after it. Words: cards turn over, then the word.
  // Either way responses count only once the instruction has finished.
  // Picture match: the choices turn over as soon as "match" starts (not after the device reports its end,
  // which can lag); responses still count only once the word has finished and the cards are up.
  if (c.type === 'match') {
    let flipped = false,
      spoken = false,
      up = false;
    const unlock = () => {
      if (spoken && up && G && G.cur === c && !c.done) {
        c.t0 = Date.now();
        G.lock = false;
        app.classList.add('trialOn', 'inert');
      }
    };
    const turn = () => {
      if (flipped || !(G && G.cur === c)) return;
      flipped = true;
      flipAll();
      setTimeout(() => {
        up = true;
        unlock();
      }, flipMs);
    };
    if (G && G.cur === c && !c.done)
      speak(
        c.text,
        0,
        () => {
          spoken = true;
          turn();
          unlock();
        },
        turn
      );
  } else {
    flipAll();
    if (G && G.cur === c) presentSD(c, flipMs - 30);
  }
}

// ---------- responses ----------
function endResponse() {
  if (G && G.cur) G.cur.done = true;
  try {
    if (synth && (synth.speaking || synth.pending)) {
      synth.cancel();
      endResponse.cut = Date.now();
    }
  } catch (e) {}
}
function wrong(el, hint) {
  const c = G.cur;
  if (el) {
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    setTimeout(() => el.classList.remove('shake'), 500);
  }
  sfxBloop();
  const next = SC.afterError(c, S.onWrong);
  if (next === 'next') {
    endResponse();
    G.lock = true;
    G.trials.push(c);
    clearTrial();
    setMouth(false);
    const g0 = G;
    setTimeout(() => {
      if (G === g0 && G.cur === c) {
        G.i++;
        nextTrial();
      }
    }, 900);
    return;
  }
  if (next === 'show') hint();
  setTimeout(say, 700);
}
function tap(b) {
  if (!G || !G.cur || !G.cur.choices) return;
  if (G.lock) {
    if (G.cur.sdPending && !G.cur.down && !G.cur.done) {
      ac();
      earlyTap(b);
    }
    return;
  }
  ac();
  if (G.cur.down) {
    reveal();
    return;
  }
  const c = G.cur,
    r = SC.respond(c, b.dataset.w, S.afterErr, Date.now());
  // Probe: no feedback either way. Every card clears the same way, then the next trial.
  if (r.outcome === 'probe') {
    endResponse();
    G.lock = true;
    G.trials.push(c);
    picProbeResult(c);
    tiles.classList.add('probeOut');
    cardsDown(150);
    tone(520, 0, 0.07, 'sine', 0.05);
    const g0 = G;
    setTimeout(() => {
      tiles.classList.remove('probeOut');
      if (G === g0 && G.cur === c) {
        G.i++;
        nextTrial();
      }
    }, 900);
    return;
  }
  if (r.outcome === 'corrected') {
    // Corrected after an error: no food, no progress, no play time. "small" gives a brief
    // acknowledgment; "none" just moves on.
    endResponse();
    G.trials.push(c);
    G.lock = true;
    app.classList.remove('trialOn', 'inert');
    b.classList.add('ack');
    if (S.afterErr === 'small') tone(660, 0, 0.12, 'sine', 0.07);
    setTimeout(() => {
      cardsDown(0);
      b.classList.remove('ack');
    }, 500);
    const g0 = G;
    setTimeout(() => {
      if (G === g0 && G.cur === c) {
        G.i++;
        nextTrial();
      }
    }, 950);
    return;
  }
  if (r.outcome === 'correct') {
    endResponse();
    ding();
    c.fed = true;
    if (r.goal) G.good++;
    G.trials.push(c);
    app.classList.remove('trialOn', 'inert');
    feed(b);
    return;
  }
  wrong(b, () => {
    const t = [...tiles.children].find(x => x.dataset.w === c.word);
    if (t) t.classList.add('hint');
  });
}
// The next trial (or play time) starts when the reward is over: 2.7s, or as long as the channel's
// reward() says (ms, or a promise of ms). A promise that hasn't settled by REWARD_MAX moves on anyway.
const REWARD_MS = 2700,
  REWARD_MAX = 20000;
function feed(b) {
  G.lock = true;
  b.classList.add('served');
  renderPips(true);
  watchPace();
  const said = CH().reward(b);
  cardsDown(380);
  const g = G,
    next = ms =>
      setTimeout(() => {
        if (G === g) freePlay();
      }, ms);
  if (said && typeof said.then === 'function') {
    let gone = false;
    const once = ms => {
      if (gone) return;
      gone = true;
      next(ms);
    };
    said.then(ms => once(typeof ms === 'number' ? ms : 0), () => once(0));
    setTimeout(() => once(0), REWARD_MAX);
  } else next(typeof said === 'number' ? said : REWARD_MS);
}

// ---------- play time between trials ----------
// After a reinforced correct answer and its reward, the field stays open for S.freePlay
// seconds. A Go! button starts the next trial early. Probes and move-on errors skip this.
function freePlay() {
  if (!G || G.lock === false) return;
  const secs = Math.max(0, +S.freePlay || 0);
  if (!secs || G.good >= G.n || G.trials.length >= G.max) {
    G.i++;
    nextTrial();
    return;
  }
  G.free = true;
  G.freeT0 = Date.now();
  updateChan();
  const go = $('#goNext');
  go.style.setProperty('--t', secs + 's');
  go.hidden = false;
  go.classList.remove('run');
  void go.offsetWidth;
  go.classList.add('run');
  clearTimeout(G.goTimer);
  G.goTimer = setTimeout(endFreePlay, secs * 1000);
}
function endFreePlay() {
  if (!G || !G.free) return;
  clearTimeout(G.goTimer);
  G.free = false;
  G.freeMs = (G.freeMs || 0) + (Date.now() - G.freeT0);
  G.freeN = (G.freeN || 0) + 1;
  $('#goNext').hidden = true;
  G.i++;
  nextTrial();
}
function stopFreePlay() {
  if (G) {
    clearTimeout(G.goTimer);
    G.free = false;
  }
  $('#goNext').hidden = true;
}
$('#goNext').addEventListener('click', () => {
  ac();
  tone(880, 0, 0.1, 'triangle', 0.12);
  tone(1320, 0.08, 0.14, 'triangle', 0.1);
  endFreePlay();
});

function resultsText(g) {
  const all = g.trials,
    { n, ok } = SC.firstTry(all);
  const used = [...new Set(all.map(q => q.type))];
  const lines = [
    `Clickety: ${g.started.toLocaleString()}`,
    `Mode: ${modeName()}`,
    g.cat
      ? `Trial type: Categories, scored by the BT; example-picture grid ${S.catGrid === false ? 'off' : 'on'}, at ${S.catFade == null ? 100 : S.catFade}% at the end of the session; after an incorrect: grid at full strength, then a second try`
      : `Trial types: ${used.map(t => TYPES[t]).join(', ')}; ${S.choices} choices; after error: ${WRONG[S.onWrong]}`,
    `Goal: ${g.n} first-try correct, ${g.good >= g.n ? 'reached in ' + all.length + ' trials' : 'not reached (' + g.good + ' of ' + g.n + ' in ' + all.length + ' trials)'}`,
    `First-try correct (reinforced trials): ${ok}/${n} (${n ? Math.round((ok / n) * 100) : 0}%)`,
  ];
  used.forEach(t => {
    const tt = all.filter(x => x.type === t);
    if (tt.length) lines.push(`  ${TYPES[t]}: ${tt.filter(x => x.ok).length}/${tt.length}`);
  });
  lines.push(`Corrected answers (after an error) earn: ${AFTER_ERR[S.afterErr] || AFTER_ERR.small}`);
  if (g.cat) lines.push('', ...catSummary(g));
  else
    lines.push(
      `Response time is measured from the start of the spoken word. Early taps (before the word, not scored): ${g.early || 0}`
    );
  if (g.freeN)
    lines.push(
      `Play time between trials: ${Math.round(g.freeMs / 1000)} s in ${g.freeN} breaks (setting ${S.freePlay} s)`
    );
  if (g.pic) lines.push('', ...picSummary(g));
  lines.push('');
  all.forEach((t, i) =>
    lines.push(
      t.type === 'cat'
        ? catLine(t, i)
        : `${i + 1}. ${TYPES[t.type]}${t.maint ? ' (maintenance)' : ''}: "${t.type === 'match' ? t.word : t.text}" | choices: ${(t.choices || []).join(', ')} | first response: ${t.firstDesc || 'none'} | ${t.ok ? 'correct' : 'error' + (t.err ? ' (' + t.err + ')' : '')}${t.prompted ? ' (answer shown)' : ''}${!t.fed && !t.probe ? ' (moved on)' : ''} | ${t.latency != null ? t.latency.toFixed(1) + 's' : ''}${t.photo ? ' | photo: ' + t.photo : ''}${t.early ? ' | early taps: ' + t.early : ''}${t.pos != null ? ' | position: ' + (t.pos + 1) + ' of ' + (t.choices || []).length : ''}${t.corrected ? ' | corrected on try ' + t.corrected : ''}`
    )
  );
  const nmT = t => (CHANNELS[t] || { name: t }).name;
  const dinoDesign = g.notes && g.notes.dinoDesign;
  if (dinoDesign && (g.startTheme === 'dino' || (g.chan || []).some(c => c.to === 'dino')))
    lines.push(`Dino built: ${dinoDesign}`);
  lines.push(
    '',
    `Channels: started on ${nmT(g.startTheme || 'ocean')}` +
      ((g.chan || []).length
        ? '; ' + g.chan.map(c => `switched to ${nmT(c.to)} before trial ${c.before}`).join('; ')
        : '; no switches')
  );
  const ft = Object.entries(g.taps || {}).sort((a, b) => b[1] - a[1]);
  lines.push(
    '',
    ft.length ? 'Scene taps: ' + ft.map(([k, v]) => `${k} ${v}`).join(', ') : 'Scene taps: none'
  );
  return lines.join('\n');
}

// Sessions are saved on the tablet (last 60). A session left mid-way is saved when the app
// is hidden or closed, marked "stopped early", and replaced if it is later finished.
function saveSession(final) {
  if (!G || !G.trials.length) return;
  if (!G.id) G.id = Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  const sc = SC.firstTry(G.trials),
    text = final ? G.text : resultsText(G) + '\n(stopped early)';
  const hist = store.get('sharkSnackSessions', []).filter(h => h.id !== G.id);
  hist.unshift({
    id: G.id,
    when: G.started.toLocaleString(),
    mode: modeName(),
    chan: (CHANNELS[G.startTheme] || {}).name || '',
    ok: sc.ok,
    n: sc.n,
    done: !!final,
    text,
  });
  store.set('sharkSnackSessions', hist.slice(0, 60));
}
addEventListener('pagehide', () => {
  if (G && !G.text) saveSession(false);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && G && !G.text) saveSession(false);
});

function finish() {
  stopFreePlay();
  G.lock = true;
  G.cur = null;
  clearTrial();
  $('#catBar').hidden = true;
  tiles.innerHTML = '';
  renderPips();
  if (G.pic) picSessionEnd();
  const { n, ok } = SC.firstTry(G.trials),
    rt = G.trials.filter(t => !t.probe);
  const perfect = G.good >= G.n;
  updateChan();
  stopMusic();
  const ch = CH(),
    endMs = ch.finish(perfect, ch.pickEnding(perfect));
  endTitles(perfect);
  $('#endSub').textContent = perfect
    ? ok === n
      ? 'right on the first try. Every single one!'
      : 'right on the first try. He reached the goal!'
    : 'right on the first try';
  $('#score').textContent = `${ok} of ${n}`;
  $('#misses').innerHTML = rt
    .filter(t => !t.ok)
    .map(
      t =>
        `<li><b>${esc(t.type === 'match' ? 'match ' + t.word : t.text)}</b>: ${esc(t.firstDesc || 'no response')}${t.prompted ? ' (answer shown)' : ''}</li>`
    )
    .join('');
  G.text = resultsText(G);
  saveSession(true);
  $('#copybox').hidden = true;
  $('#copy').textContent = 'Copy results';
  // a channel may return a number, or a promise of one when it must finish its own animation first.
  // Timers that move a game on check it is still the same game (G===g0): a game started in the
  // meantime must not have a trial skipped or an end screen put over it (tests/stale_timers.py).
  const g0 = G;
  Promise.resolve(endMs).then(ms =>
    setTimeout(() => {
      if (G === g0) showScreen('endScreen');
    }, ms)
  );
}

const app = $('#app');
let noiseRaf = null;
// ---------- small shared helpers for channels ----------
// Floating text at a screen point, inside a channel's scene container.
function popText(host, cls, txt, cx, cy) {
  const r = host.getBoundingClientRect(),
    el = document.createElement('div');
  el.className = cls;
  el.textContent = txt;
  el.style.left = cx - r.left + 'px';
  el.style.top = cy - r.top + 'px';
  host.appendChild(el);
  setTimeout(() => el.remove(), 1500);
}
// Restart a CSS animation class, then remove it after ms.
function retrigger(el, cls, ms) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  clearTimeout(el['_' + cls]);
  el['_' + cls] = setTimeout(() => el.classList.remove(cls), ms);
}
// Count a tap on a scene object (shows up in session data).
function logTap(k) {
  if (G) G.taps[k] = (G.taps[k] || 0) + 1;
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// one second of noise, made once and shared
function noiseBuf(a) {
  if (!a._nb) {
    const b = a.createBuffer(1, a.sampleRate, a.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    a._nb = b;
  }
  return a._nb;
}
function noiseBurst(d, vol, delay) {
  if (MUTED) return;
  const a = ac();
  if (!a || !S.sfx) return;
  const b = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate),
    ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(),
    g = a.createGain(),
    t = a.currentTime + (delay || 0);
  src.buffer = b;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(g);
  g.connect(a.destination);
  src.start(t);
}
function drawNoise() {
  const c = $('#static'),
    x = c.getContext('2d'),
    img = x.createImageData(c.width, c.height),
    p = img.data;
  for (let i = 0; i < p.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    p[i] = p[i + 1] = p[i + 2] = v;
    p[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  if (!reduce) noiseRaf = requestAnimationFrame(drawNoise);
}
function tween(ms, fn, done) {
  const t0 = performance.now();
  const step = t => {
    const k = Math.min(1, (t - t0) / ms);
    fn(k);
    if (k < 1) requestAnimationFrame(step);
    else if (done) done();
  };
  requestAnimationFrame(step);
}
// ================= channels =================
// A channel is a skin over the same trials. The trial engine, data, settings and
// cards never look at which channel is on; they only call the hooks below.
// Each channel lives in src/channels/<id>/ and ends with registerChannel(id,{...}).
//
//   name                channel name (session notes)
//   label, lead         camera label and start-screen line
//   win, soso, again    end-screen title (goal reached / not) and replay button
//   endings             [[mode,label],...] for Settings > Preview endings ("Not perfect" is added)
//   thumb               SVG markup (viewBox 0 0 160 100) for the channel guide card
//   reset()             new game: clear progress art and any ending in progress
//   sync()              draw progress from GAME (switching mid-game, ending previews)
//   reward(tile)        correct answer; the next trial starts 2.9s later, or return how long the
//                       reward needs (ms, or a promise of ms; a promise is given up on after 20s)
//   pickEnding(perfect) mode string; '' when the goal wasn't reached
//   finish(perfect,m)   play the ending; return ms until the end screen shows (or a promise of that)
//   init()              optional: one-time setup at boot
//   idle()              optional: no game yet (boot)
//   music()             optional: start background music, return a stop function
//   newGame()           optional: a game is starting (before its first trial); set up per-game state
//
// Channels learn about the game only through GAME (below), never through G, so the game's
// internals can change without touching a channel. build.py refuses a channel that uses G.
//
// The channel number is its position in src/channels.txt. See src/README.md.
const CHANNELS = {},
  CHANNEL_ORDER = [];
// What a channel may know about the game. Everything here is safe to call between games
// (menu, ending previews): it then reports no game.
const GAME = {
  playing: () => !!G, // a game has started
  good: () => (G ? G.good : 0), // first-try correct answers so far
  goal: fallback => (G ? G.n : fallback), // correct answers needed to win
  progress: (fallback = 8) => (G ? Math.min(1, G.good / (G.n || fallback)) : 0), // 0..1 toward the goal
  lastWasCorrect: () => !!(G && G.cur && G.cur.ok), // the current trial was right on the first try
  trialNumber: () => (G ? G.i : -1), // changes when a new trial starts
  trialKey: () => (G ? +G.started + ':' + G.trials.length : null), // changes per game and per answer recorded
  playTime: () => !!(G && G.free), // the field is open between trials (Settings > play time)
  // A note about this game for the session data (dinoDesign is written there), and reading one back.
  note: (k, v) => {
    if (G) (G.notes || (G.notes = {}))[k] = v;
  },
  noted: k => (G && G.notes ? G.notes[k] : undefined),
};
function channelsNewGame() {
  CHANNEL_ORDER.forEach(id => CHANNELS[id].newGame && CHANNELS[id].newGame());
}
const CHANNEL_NEEDS = [
  'name',
  'label',
  'lead',
  'win',
  'soso',
  'again',
  'endings',
  'thumb',
  'reset',
  'sync',
  'reward',
  'pickEnding',
  'finish',
];
function registerChannel(id, def) {
  const missing = CHANNEL_NEEDS.filter(k => def[k] === undefined);
  if (missing.length) throw new Error(`Channel "${id}" is missing: ${missing.join(', ')}`);
  if (CHANNELS[id]) throw new Error(`Channel "${id}" is registered twice`);
  def.id = id;
  CHANNELS[id] = def;
  CHANNEL_ORDER.push(id);
  def.num = CHANNEL_ORDER.length;
}
let theme = 'ocean';
const CH = () => CHANNELS[theme];
// Channels the grown-up has left on (Settings > Channels offered). Stored as the ones
// turned off, so channels added in a later update start out on.
const offered = () => {
  const off = S.channelsOff || [],
    o = CHANNEL_ORDER.filter(id => !off.includes(id));
  return o.length ? o : [CHANNEL_ORDER[0]];
};
function resetChannels() {
  CHANNEL_ORDER.forEach(id => CHANNELS[id].reset());
}
function endTitles(perfect) {
  const c = CH();
  $('#endTitle').textContent = perfect ? c.win : c.soso;
  $('#again').textContent = perfect ? c.again : 'Play again';
}
function renderEndPreview() {
  $('#endPreview').innerHTML = [...CH().endings, ['miss', 'Not perfect']]
    .map(([m, l]) => `<button type="button" class="btn" data-end="${m}">${esc(l)}</button>`)
    .join('');
}
function applyTheme(t, fresh) {
  if (!CHANNELS[t] || !offered().includes(t)) t = offered()[0];
  theme = t;
  const c = CH();
  CHANNEL_ORDER.forEach(id => app.classList.toggle('theme-' + id, id === t));
  $('#camLabel').textContent = c.label;
  $('#staticLabel').textContent = c.label + ': no signal';
  $('#startLead').textContent = c.lead;
  renderEndPreview();
  if (G && !fresh) c.sync();
  else if (c.idle) c.idle();
}
function showScreen(id) {
  ['startScreen', 'endScreen'].forEach(x => ($('#' + x).hidden = x !== id));
  app.classList.toggle('menu', !!id);
  updateChan();
}
const onMenu = () => !G || !$('#endScreen').hidden;
const canSwitch = () =>
  onMenu() || !!G.free || !!(G.cur && G.cur.down && !G.lock && !app.classList.contains('biting'));
function updateChan() {
  $('#chan').hidden = offered().length < 2;
  $('#chan').classList.toggle('spent', !!G && !canSwitch());
  if (!canSwitch()) closeGuide();
}
// Channel button: flips between two channels, or opens the guide when 3+ are offered.
function chanButton() {
  if (!canSwitch()) return;
  unlockAudio();
  ac();
  const o = offered();
  if (o.length >= 3) openGuide();
  else if (o.length === 2) switchChannel(o[(o.indexOf(theme) + 1) % 2]);
}
function openGuide(quiet) {
  $('#gGrid').innerHTML = offered()
    .map((id, i) => {
      const c = CHANNELS[id];
      return `<button type="button" class="gCard${id === theme ? ' on' : ''}" data-ch="${id}" style="animation-delay:${i * 40}ms"><svg viewBox="0 0 160 100" aria-hidden="true">${c.thumb}</svg><span class="gName"><span class="gNum">${c.num}</span>${esc(c.name)}</span></button>`;
    })
    .join('');
  $('#guide').hidden = false;
  if (!quiet) sfxBloop();
}
function closeGuide() {
  $('#guide').hidden = true;
}
$('#guide').addEventListener('click', e => {
  const card = e.target.closest('.gCard');
  closeGuide();
  if (card) {
    if (G && !onMenu()) G.guide = (G.guide || 0) + 1;
    if (card.dataset.ch !== theme) switchChannel(card.dataset.ch);
  }
});
function switchChannel(next) {
  if (!canSwitch() || !CHANNELS[next] || next === theme) return;
  unlockAudio();
  ac();
  const menu = onMenu();
  if (G && !menu) G.chan.push({ before: G.trials.length + 1, to: next });
  S.theme = next;
  store.set('sharkSnack', S);
  const sw = $('#staticWrap'),
    lab = $('#staticLabel');
  lab.textContent = 'Channel ' + CHANNELS[next].num;
  sw.hidden = false;
  drawNoise();
  noiseBurst(0.45, 0.12);
  setTimeout(() => {
    if (menu) resetChannels();
    applyTheme(next, menu);
    playMusic();
    if (menu) $('#again').textContent = 'Play again';
  }, 220);
  setTimeout(() => {
    cancelAnimationFrame(noiseRaf);
    noiseRaf = null;
    sw.hidden = true;
    lab.textContent = CHANNELS[next].label + ': no signal';
  }, 480);
}
$('#chan').addEventListener('click', chanButton);
