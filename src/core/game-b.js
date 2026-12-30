function copyText(txt, btn, label) {
  const show = () => {
    const bx = $('#copybox');
    bx.value = txt;
    bx.hidden = false;
    bx.focus();
    bx.select();
  };
  try {
    navigator.clipboard
      .writeText(txt)
      .then(() => {
        btn.textContent = 'Copied';
        setTimeout(() => (btn.textContent = label), 1500);
      })
      .catch(show);
  } catch (e) {
    show();
  }
}

function openSettings() {
  $('#words').value = S.words.join('\n');
  $('#perGame').value = S.perGame;
  $('#maxTrials').value = S.maxTrials || 20;
  $('#freePlay').value = S.freePlay;
  $('#choices').value = S.choices;
  $('#afterErr').value = S.afterErr || 'small';
  $('#onWrong').value = S.onWrong;
  $('#prefix').value = S.prefix;
  $('#textCase').value = S.textCase;
  $('#rate').value = S.rate;
  $('#sfx').checked = S.sfx;
  $('#music').checked = S.music !== false;
  $('#flip').checked = S.flip;
  $('#setMode').innerHTML = MODE_ORDER.map(
    id => `<option value="${id}">${esc(MODES[id].label)}</option>`
  ).join('');
  $('#setMode').value = chosenMode().id;
  renderModeOpts();
  renderWordStatus();
  renderCredits();
  const off = S.channelsOff || [];
  $('#chanChecks').innerHTML = CHANNEL_ORDER.map(
    id =>
      `<label class="check"><input type="checkbox" data-ch="${id}"${off.includes(id) ? '' : ' checked'}> ${CHANNELS[id].num} ${esc(CHANNELS[id].name)}</label>`
  ).join('');
  loadVoices();
  $('#setErr').hidden = true;
  const hist = store.get('sharkSnackSessions', []);
  $('#history').innerHTML = hist.length
    ? hist
        .slice(0, 10)
        .map(h => `<li>${esc(h.when)}: ${esc(h.ok)} of ${esc(h.n)} first-try correct</li>`)
        .join('')
    : '<li>No sessions yet.</li>';
  $('#settings').hidden = false;
}
// The settings of the mode picked in the Mode menu
function renderModeOpts() {
  const m = MODES[$('#setMode').value];
  $('#setModeBlurb').textContent = m.blurb;
  $('#setModeOpts').innerHTML = modeSelects(m);
  $('#picBox').open = !!m.usesPhotos;
}
$('#setMode').addEventListener('change', renderModeOpts);
function readWords() {
  const seen = new Set();
  return $('#words')
    .value.split('\n')
    .map(w => w.trim())
    .filter(w => w && !seen.has(w.toLowerCase()) && seen.add(w.toLowerCase()));
}

$('#setForm').addEventListener('submit', e => {
  e.preventDefault();
  const words = readWords();
  const chOff = [...document.querySelectorAll('#chanChecks input')]
    .filter(x => !x.checked)
    .map(x => x.dataset.ch);
  const mode = MODES[$('#setMode').value],
    photoWords = [...document.querySelectorAll('#wsGrid select')].filter(x => x.value !== 'off').length;
  const err =
    chOff.length >= CHANNEL_ORDER.length
      ? 'Pick at least one channel.'
      : mode.check
        ? mode.check({ words, photoWords })
        : '';
  if (err) {
    $('#setErr').textContent = err;
    $('#setErr').hidden = false;
    return;
  }
  $('#setErr').hidden = true;
  saveWordStatus();
  const afterErr = $('#afterErr').value;
  S = {
    ...S,
    mode: mode.id,
    words,
    perGame: Math.max(1, Math.min(60, parseInt($('#perGame').value, 10) || 8)),
    maxTrials: Math.max(1, Math.min(99, parseInt($('#maxTrials').value, 10) || 20)),
    choices: +$('#choices').value,
    onWrong: $('#onWrong').value,
    prefix: $('#prefix').value,
    textCase: $('#textCase').value,
    rate: +$('#rate').value,
    voice: $('#voice').value,
    sfx: $('#sfx').checked,
    music: $('#music').checked,
    flip: $('#flip').checked,
    theme,
    freePlay: (v => (isNaN(v) ? DEF.freePlay : Math.max(0, Math.min(60, v))))(
      parseInt($('#freePlay').value, 10)
    ),
    channelsOff: chOff,
    afterErr,
  };
  readModeSelects(mode, S);
  store.set('sharkSnack', S);
  $('#settings').hidden = true;
  if (!offered().includes(theme)) {
    const menu = onMenu();
    if (menu) resetChannels();
    applyTheme(offered()[0], menu);
    S.theme = theme;
    store.set('sharkSnack', S);
    playMusic();
  }
  updateChan();
  if (!S.music) stopMusic();
  else if (!MUS) playMusic();
});
$('#cancelSet').addEventListener('click', () => {
  $('#settings').hidden = true;
});
$('#endPreview').addEventListener('click', e => {
  const btn = e.target.closest('[data-end]');
  if (!btn) return;
  const mode = btn.dataset.end;
  unlockAudio();
  ac();
  $('#settings').hidden = true;
  showScreen(null);
  if (!G) {
    channelsNewGame();
    G = { n: 8, i: 8, good: 8, trials: [], taps: {}, started: new Date() };
  }
  G.lock = true;
  G.cur = null;
  G.text = '';
  G.i = G.n;
  G.good = mode === 'miss' ? Math.round(G.n * 0.6) : G.n;
  stopFreePlay();
  stopMusic();
  clearTrial();
  modeHook('leave');
  tiles.innerHTML = '';
  renderPips();
  updateChan();
  resetChannels();
  CH().sync();
  setTimeout(() => {
    const perfect = mode !== 'miss',
      endMs = CH().finish(perfect, perfect ? mode : '');
    endTitles(perfect);
    $('#endSub').textContent = 'Ending preview (no data saved)';
    $('#score').textContent = 'Preview';
    $('#misses').innerHTML = '';
    $('#copybox').hidden = true;
    Promise.resolve(endMs).then(ms => setTimeout(() => showScreen('endScreen'), ms));
  }, 1150);
});
$('#testVoice').addEventListener('click', () => {
  unlockAudio();
  ac();
  const r = S.rate,
    v = S.voice;
  S.rate = +$('#rate').value;
  S.voice = $('#voice').value;
  speak(readWords()[0] || 'apple');
  S.rate = r;
  S.voice = v;
});
$('#copyAll').addEventListener('click', e => {
  const t = store
    .get('sharkSnackSessions', [])
    .map(h => h.text)
    .join('\n\n');
  if (t) {
    $('#settings').hidden = true;
    showScreen('endScreen');
    copyText(t, $('#copy'), 'Copy results');
  }
});

const gear = $('#gear');
let hold = null;
const hEnd = () => {
  clearTimeout(hold);
  gear.classList.remove('holding');
};
gear.addEventListener('pointerdown', e => {
  e.preventDefault();
  gear.classList.add('holding');
  hold = setTimeout(() => {
    hEnd();
    openSettings();
  }, 1200);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(t => gear.addEventListener(t, hEnd));
gear.addEventListener('contextmenu', e => e.preventDefault());

// pointerdown answers on touch (a quick or slightly sliding tap still counts); click covers keyboards
tiles.addEventListener('pointerdown', e => {
  const b = e.target.closest('.tile');
  if (b && e.isPrimary !== false) tap(b);
});
tiles.addEventListener('click', e => {
  if (e.detail !== 0) return;
  const b = e.target.closest('.tile');
  if (b) tap(b);
});
function setMute(m) {
  MUTED = m;
  try {
    localStorage.setItem('muted', m ? '1' : '0');
  } catch (e) {}
  const b = $('#mute');
  b.classList.toggle('muted', m);
  b.setAttribute('aria-pressed', m);
  b.setAttribute('aria-label', m ? 'Turn music and sounds back on' : 'Mute music and sounds');
  if (m) {
    stopMusic();
    if (AC && AC.state === 'running')
      try {
        AC.suspend();
      } catch (e) {}
  } else {
    unlockAudio();
    ac();
    if (!MUS) playMusic();
  }
}
$('#mute').addEventListener('click', () => setMute(!MUTED));
setMute(MUTED);
$('#play').addEventListener('click', startGame);
$('#again').addEventListener('click', startGame);
$('#copy').addEventListener('click', e => {
  if (G && G.text && G.text.length) copyText(G.text, e.currentTarget, 'Copy results');
});

document.querySelector('#world').insertAdjacentHTML(
  'afterbegin',
  Array.from({ length: 16 }, (_, i) => {
    const s = 2 + (i % 3) * 1.5;
    return `<span class="mote" style="left:${(i * 61) % 100}%;top:0;width:${s}px;height:${s}px;opacity:${0.25 + (i % 3) * 0.15};animation-duration:${18 + ((i * 7) % 16) - (i % 3) * 4}s;animation-delay:-${(i * 5) % 20}s"></span>`;
  }).join('')
);

$('#sndTest').addEventListener('click', () => {
  const was = AC ? AC.state : 'not started',
    on = S.sfx;
  S.sfx = true;
  ac();
  ding();
  S.sfx = on;
  setTimeout(() => {
    $('#sndMsg').textContent =
      `You should hear a chime. Sound engine: ${AC ? AC.state : 'not available'} (was ${was}). Sound effects: ${$('#sfx').checked ? 'on' : 'off'}.` +
      (!$('#sfx').checked ? ' Turn on Sound effects and save.' : '');
  }, 300);
});
// ---------- quick start (opens first) ----------
const Q = { mode: null };
// Show which mode is picked, and that mode's own settings
function quickMode() {
  const m = MODES[Q.mode];
  $$('#qModes .qMode').forEach(b => b.classList.toggle('on', b.dataset.mode === Q.mode));
  $('#qModeOpts').innerHTML = m ? modeSegs(m) : '';
  $('#qChoices').hidden = !!(m && m.noCards);
}
function openQuick() {
  Q.mode = MODES[S.mode] ? S.mode : null;
  $('#qModes').innerHTML = MODE_ORDER.filter(id => MODES[id].quick !== false)
    .map(id => {
      const m = MODES[id];
      return `<button type="button" class="qMode" data-mode="${id}"><b>${esc(m.label)}${m.experimental ? ' <em class="exp">experimental</em>' : ''}</b><span>${esc(m.blurb)}</span></button>`;
    })
    .join('');
  quickMode();
  $$('#quick .seg').forEach(sg => {
    const v = String(S[sg.dataset.k]);
    if (sg.closest('#qOpts'))
      sg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  });
  $('#qMsg').hidden = true;
  closeGuide();
  $('#quick').hidden = false;
}
$('#qModes').addEventListener('click', e => {
  const b = e.target.closest('.qMode');
  if (!b) return;
  Q.mode = b.dataset.mode;
  quickMode();
});
$('#quick').addEventListener('click', e => {
  const b = e.target.closest('.seg button');
  if (!b) return;
  b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
});
$('#qGo').addEventListener('click', () => {
  const m = MODES[Q.mode];
  if (!m) {
    $('#qMsg').textContent = 'Pick a mode first.';
    $('#qMsg').hidden = false;
    return;
  }
  $$('#quick .seg').forEach(sg => {
    const on = sg.querySelector('button.on');
    if (on) S[sg.dataset.k] = sg.dataset.str ? on.dataset.v : +on.dataset.v;
  });
  S.mode = m.id;
  if (m.picked) m.picked();
  const why = modeReady(m);
  if (why) {
    $('#qMsg').textContent = why;
    $('#qMsg').hidden = false;
    return;
  }
  S.maxTrials = Math.max(S.maxTrials || 20, S.perGame * 2);
  store.set('sharkSnack', S);
  updateModeNote();
  $('#quick').hidden = true;
  ac();
  if (offered().length > 1) openGuide();
});
$('#qMore').addEventListener('click', () => {
  $('#quick').hidden = true;
  openSettings();
});
function updateModeNote() {
  $('#modeNote').textContent = MODES[S.mode] ? 'Mode: ' + MODES[S.mode].name : '';
}
// ---------- session data ----------
function openReview() {
  const h = store.get('sharkSnackSessions', []);
  $('#rvList').innerHTML = h.length
    ? h
        .map(
          (x, i) =>
            `<li><button type="button" data-i="${i}"><b>${esc(x.when)}</b> · ${esc(x.mode || '')}${x.chan ? ' · ' + esc(x.chan) : ''}<br><small>${x.ok} of ${x.n} correct on the first try${x.done === false ? ' · stopped early' : ''}</small></button></li>`
        )
        .join('')
    : '<li>No sessions yet.</li>';
  $('#rvText').hidden = true;
  qrHide();
  $('#review').hidden = false;
}
$('#rvList').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const h = store.get('sharkSnackSessions', [])[+b.dataset.i];
  if (!h) return;
  $$('#rvList button').forEach(x => x.classList.toggle('on', x === b));
  $('#rvText').value = h.text;
  $('#rvText').hidden = false;
});
const allSessions = () =>
  store
    .get('sharkSnackSessions', [])
    .map(h => h.text)
    .join('\n\n----------\n\n');
$('#rvCopy').addEventListener('click', e => {
  const t = allSessions();
  if (!t) return;
  const b = e.currentTarget;
  const done = () => {
    b.textContent = 'Copied';
    setTimeout(() => (b.textContent = 'Copy all'), 1500);
  };
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(t).then(done, () => {
      $('#rvText').value = t;
      $('#rvText').hidden = false;
      $('#rvText').select();
    });
  else {
    $('#rvText').value = t;
    $('#rvText').hidden = false;
    $('#rvText').select();
  }
});
// Download: inside the Claude artifact viewer this goes through its downloads capability
// (only the owner gets it; people opening a shared link don't, so the button hides and
// Copy all remains). Opened as a plain file or from a website, an ordinary download works.
let DL = null;
if (window.claude && window.claude.use) {
  $('#rvDown').hidden = true;
  window.claude.use('downloads').then(
    d => {
      DL = d;
      $('#rvDown').hidden = !d;
    },
    () => {}
  );
}
$('#rvDown').addEventListener('click', async e => {
  const t = allSessions();
  if (!t) return;
  const b = e.currentTarget,
    name = 'shark-snack-sessions-' + new Date().toISOString().slice(0, 10) + '.txt';
  if (DL) {
    try {
      await DL.save({ filename: name, data: t });
      b.textContent = 'Saved';
      setTimeout(() => (b.textContent = 'Download all'), 1500);
    } catch (err) {}
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1000);
});
// ---------- QR code export ----------
// Session data leaves the tablet as QR codes that a work phone or laptop camera scans.
// Nothing goes over the network. Long data is split into numbered codes of about 500 bytes,
// small enough to scan easily off a budget tablet screen.
const QR_BYTES = 500;
const utf8Len = s => new TextEncoder().encode(s).length;
function qrParts(txt) {
  const lines = String(txt).replace(/\r/g, '').split('\n'),
    chunks = [];
  let cur = '';
  const push = () => {
    chunks.push(cur);
    cur = '';
  };
  for (let ln of lines) {
    while (utf8Len(ln) > QR_BYTES) {
      // a very long line is cut at a space where possible
      let k = ln.length;
      while (utf8Len(ln.slice(0, k)) > QR_BYTES) k = Math.floor(k * 0.9);
      const sp = ln.lastIndexOf(' ', k);
      if (sp > k * 0.5) k = sp;
      if (cur) push();
      cur = ln.slice(0, k);
      push();
      ln = ln.slice(k).replace(/^ /, '');
    }
    const next = cur ? cur + '\n' + ln : ln;
    if (cur && utf8Len(next) > QR_BYTES) {
      push();
      cur = ln;
    } else cur = next;
  }
  if (cur || !chunks.length) push();
  const n = chunks.length;
  return chunks.map((c, i) => (n > 1 ? `Clickety part ${i + 1} of ${n}\n${c}` : c));
}
function qrSvg(str) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const q = qrcode(0, 'M');
  q.addData(str, 'Byte');
  q.make();
  const n = q.getModuleCount(),
    m = 4,
    s = n + m * 2;
  let d = '';
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

// Which sessions: the one tapped in the list, or all of them. "Summary only" drops the
// numbered trial-by-trial lines so a session usually fits in one code.
const QRV = { parts: [], i: 0, kind: 'full', pick: null, label: '' };
function qrHide() {
  $('#rvQrBox').hidden = true;
  $('#rvList').hidden = false;
  $('#rvQR').textContent = 'Show QR code';
}
function qrBuild() {
  const h = store.get('sharkSnackSessions', []),
    pick = QRV.pick == null ? h : [h[QRV.pick]].filter(Boolean);
  let txt = pick.map(x => x.text).join('\n\n----------\n\n');
  if (QRV.kind === 'sum')
    txt = txt
      .split('\n')
      .filter(l => !/^\d+\. /.test(l))
      .join('\n')
      .replace(/\n{3,}/g, '\n\n');
  QRV.parts = qrParts(txt);
  QRV.i = 0;
  QRV.label =
    QRV.pick != null && pick[0] ? pick[0].when : pick.length === 1 ? '1 session' : pick.length + ' sessions';
  qrDraw();
}
function qrDraw() {
  const n = QRV.parts.length,
    i = QRV.i;
  try {
    $('#rvQrImg').innerHTML = qrSvg(QRV.parts[i]);
  } catch (e) {
    $('#rvQrImg').textContent = 'This code could not be made. Use Copy all instead.';
  }
  $('#rvQrCap').textContent = (n > 1 ? `Code ${i + 1} of ${n}: ` : '') + QRV.label;
  $('#rvQrPrev').hidden = $('#rvQrNext').hidden = n < 2;
  $('#rvQrPrev').disabled = i === 0;
  $('#rvQrNext').disabled = i >= n - 1;
}
$('#rvQR').addEventListener('click', () => {
  if (!$('#rvQrBox').hidden) {
    qrHide();
    return;
  }
  const h = store.get('sharkSnackSessions', []);
  if (!h.length) return;
  if (typeof qrcode !== 'function') {
    $('#rvText').value = 'The QR code maker did not load. Use Copy all instead.';
    $('#rvText').hidden = false;
    return;
  }
  const on = $('#rvList button.on');
  QRV.pick = on ? +on.dataset.i : null;
  $('#rvText').hidden = true;
  $('#rvList').hidden = true;
  $('#rvQrBox').hidden = false;
  $('#rvQR').textContent = 'Hide QR code';
  qrBuild();
});
$('#rvQrKind').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  QRV.kind = b.dataset.v;
  $$('#rvQrKind button').forEach(x => x.classList.toggle('on', x === b));
  qrBuild();
});
$('#rvQrPrev').addEventListener('click', () => {
  if (QRV.i > 0) {
    QRV.i--;
    qrDraw();
  }
});
$('#rvQrNext').addEventListener('click', () => {
  if (QRV.i < QRV.parts.length - 1) {
    QRV.i++;
    qrDraw();
  }
});
$('#review').addEventListener('keydown', e => {
  if ($('#rvQrBox').hidden) return;
  if (e.key === 'ArrowRight') $('#rvQrNext').click();
  if (e.key === 'ArrowLeft') $('#rvQrPrev').click();
});
$('#rvClose').addEventListener('click', () => {
  $('#review').hidden = true;
});
$('#qData').addEventListener('click', openReview);
$('#endData').addEventListener('click', openReview);
$('#endQuick').addEventListener('click', openQuick);
$('#startQuick').addEventListener('click', openQuick);

function boot(data) {
  const saved = (data && data.settings) || store.get('sharkSnack', null);
  S = { ...DEF, ...(saved || {}) }; // DEF now has every mode's own settings too
  if (saved) {
    // before there was a mode setting, photo trials were a switch of their own
    if (!S.mode && S.picMode && MODES.custom) S.mode = 'custom';
    ['picMode', 'types', 'lineShark', 'vary', 'place', 'preps'].forEach(k => delete S[k]);
  }
  applyTheme(S.theme);
  if (!synth) $('#noVoice').hidden = false;
  else {
    loadVoices();
    synth.onvoiceschanged = loadVoices;
  }
  CHANNEL_ORDER.forEach(id => {
    const c = CHANNELS[id];
    if (c.init) c.init();
  });
  loadDevicePhotos();
  updateModeNote();
  // the app opens on quick start for the adult, then the channel guide for the learner
  if (!window.__noBootGuide) openQuick();
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ settings: S }));
if (hot && hot.ready) hot.ready(boot);
else boot(hot && hot.data ? hot.data : {});
