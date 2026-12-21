// ================= picture trials (experimental) =================
// Trials use photographs only. Two sources:
//  - the built-in pack (assets/photos, embedded by build.py as PHOTO_PACK with credits)
//  - photos added on this device in settings (IndexedDB), which replace a built-in photo
//    of the same word. A word with no photo cannot appear in picture trials.
const PHOTOS = {};
// A word can have several built-in photos (exemplars). Each trial picks one per word, so the
// sample and its match are the same photo, and different trials show different photos.
PHOTO_PACK.forEach(p => {
  const e = { src: p.src, from: 'pack', file: p.file, credit: p.credit, license: p.license };
  if (PHOTOS[p.word]) PHOTOS[p.word].ex.push(e);
  else PHOTOS[p.word] = { ...e, ex: [e] };
});
// Weak matches start Off; the clinician can turn them on in settings.
const PHOTO_OFF = new Set(PHOTO_PACK.filter(p => p.off).map(p => p.word));
let CUR_EX = {};
const picNewTrial = () => {
  CUR_EX = {};
};
const picFile = w => {
  const p = PHOTOS[w];
  if (!p) return '';
  const ex = p.ex || [p];
  if (CUR_EX[w] == null) CUR_EX[w] = Math.floor(Math.random() * ex.length);
  return ex[CUR_EX[w]];
};
const PACK_PHOTOS = { ...PHOTOS };
let PIC_WORDS = Object.keys(PHOTOS).sort();
const refreshPicWords = () => {
  PIC_WORDS = Object.keys(PHOTOS).sort();
};
const picImg = w => {
  const e = picFile(w);
  return e ? `<img src="${e.src}" alt="" draggable="false">` : '';
};
const photoLabel = (w, files) => {
  const p = PHOTOS[w];
  return !p
    ? 'none'
    : p.from === 'device'
      ? `your photo (${p.file})`
      : `${files.join(', ')} (${p.credit}, ${p.license})`;
};

// --- photos added on this device ---
const PDB = {
  open() {
    return new Promise((ok, no) => {
      try {
        const r = indexedDB.open('sharkSnackPhotos', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('photos');
        r.onsuccess = () => ok(r.result);
        r.onerror = () => no(r.error);
      } catch (e) {
        no(e);
      }
    });
  },
  async run(mode, fn) {
    const db = await this.open();
    return new Promise((ok, no) => {
      const tx = db.transaction('photos', mode),
        st = tx.objectStore('photos'),
        r = fn(st);
      tx.oncomplete = () => ok(r && r.result);
      tx.onerror = () => no(tx.error);
    });
  },
};
async function loadDevicePhotos() {
  try {
    const db = await PDB.open();
    await new Promise(ok => {
      const tx = db.transaction('photos'),
        st = tx.objectStore('photos'),
        cur = st.openCursor();
      cur.onsuccess = () => {
        const c = cur.result;
        if (c) {
          PHOTOS[c.key] = { ...c.value, from: 'device' };
          c.continue();
        }
      };
      tx.oncomplete = ok;
      tx.onerror = ok;
    });
  } catch (e) {}
  refreshPicWords();
  if (!$('#settings').hidden) renderWordStatus();
}
// File name gives the word: "dog.jpg", "Dog 2.png", "teddy_bear.jpg" -> "dog", "dog", "teddy bear".
const wordFromFile = n =>
  n
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s*\(?\d+\)?\s*$/, '')
    .trim()
    .toLowerCase();
function shrinkPhoto(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file),
      im = new Image();
    im.onload = () => {
      const k = Math.min(1, 360 / Math.max(im.width, im.height)),
        c = document.createElement('canvas');
      c.width = Math.round(im.width * k);
      c.height = Math.round(im.height * k);
      const x = c.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.85));
    };
    im.onerror = () => {
      URL.revokeObjectURL(url);
      no(new Error('not an image'));
    };
    im.src = url;
  });
}
async function addDevicePhotos(files) {
  const done = [],
    bad = [];
  for (const f of files) {
    const w = wordFromFile(f.name);
    if (!w) {
      bad.push(f.name);
      continue;
    }
    try {
      const src = await shrinkPhoto(f),
        rec = { src, file: f.name, added: new Date().toLocaleDateString() };
      await PDB.run('readwrite', st => st.put(rec, w));
      PHOTOS[w] = { ...rec, from: 'device' };
      done.push(w);
    } catch (e) {
      bad.push(f.name);
    }
  }
  refreshPicWords();
  renderWordStatus();
  $('#photoMsg').textContent =
    (done.length ? `Added: ${done.join(', ')}.` : '') +
    (bad.length ? ` Could not use: ${bad.join(', ')}.` : '');
}
async function removeDevicePhoto(w) {
  try {
    await PDB.run('readwrite', st => st.delete(w));
  } catch (e) {}
  if (PACK_PHOTOS[w]) PHOTOS[w] = PACK_PHOTOS[w];
  else delete PHOTOS[w];
  refreshPicWords();
  renderWordStatus();
}
const WS_KEY = 'sharkSnackWords';
const WS_LABEL = { probe: 'Probe', teach: 'Teach', known: 'Known', off: 'Off' };
// Status per word: {status, passes (sessions passed in a row), missed (maintenance misses in a row), last}
function wordStatus() {
  const s = store.get(WS_KEY, {});
  PIC_WORDS.forEach(w => {
    if (!s[w]) s[w] = { status: PHOTO_OFF.has(w) ? 'off' : 'probe', passes: 0, missed: 0 };
  });
  return s;
}

// ---------- session ----------
// Each probe word gets its probes in a row in the queue (w1,w1,w2,w2,...); reinforced
// trials fall between probes, so they are still spaced. Unfinished words carry no pass or fail.
function picSessionStart() {
  const ws = wordStatus(),
    words = shuffle(PIC_WORDS.filter(w => ws[w].status === 'probe')),
    q = [];
  words.forEach(w => {
    for (let r = 0; r < S.picPass; r++) q.push(w);
  });
  G.pic = { ws, queue: q, res: {}, maint: [], since: 0, last: null };
}
const picPool = () => PIC_WORDS.filter(w => G.pic.ws[w].status !== 'off');
const picPlayable = () => {
  const ws = wordStatus();
  return PIC_WORDS.filter(w => ws[w].status !== 'off').length >= 2;
};
function choosePicTrial() {
  const P = G.pic,
    ws = P.ws,
    pool = picPool(),
    lr = PIC_WORDS.filter(w => ['known', 'teach'].includes(ws[w].status));
  // Receptive ID (quick start): every word that is not Off, every trial reinforced, no probes.
  if (S.mode === 'rid') {
    const on = PIC_WORDS.filter(w => ws[w].status !== 'off'),
      opts = on.filter(w => w !== P.last),
      w = pick(opts.length ? opts : on);
    P.last = w;
    return { type: 'lr', pic: true, word: w, text: (S.prefix.trim() ? S.prefix.trim() + ' ' : '') + w, pool };
  }
  P.since++;
  if (S.picRatio && P.since >= S.picRatio) {
    const known = PIC_WORDS.filter(w => ws[w].status === 'known' && !P.maint.some(m => m.word === w));
    let w = null,
      maint = false;
    if (known.length && (Math.random() < 0.2 || !P.queue.length)) {
      w = pick(known);
      maint = true;
    } else if (P.queue.length) w = P.queue.shift();
    if (w) {
      P.since = 0;
      P.last = w;
      return { type: 'probe', probe: true, maint, pic: true, word: w, text: w, pool };
    }
  }
  let kind =
    S.picReinf === 'match' || !lr.length
      ? 'match'
      : S.picReinf === 'lr'
        ? 'lr'
        : Math.random() < 0.5
          ? 'match'
          : 'lr';
  const src = kind === 'match' ? pool : lr,
    opts = src.filter(w => w !== P.last),
    w = pick(opts.length ? opts : src);
  P.last = w;
  if (kind === 'match') return { type: 'match', pic: true, word: w, text: 'match', pool };
  return {
    type: 'lr',
    pic: true,
    word: w,
    text: (S.prefix.trim() ? S.prefix.trim() + ' ' : '') + w,
    teach: ws[w].status === 'teach',
    pool,
  };
}
function picProbeResult(c) {
  SC.probeResult(G.pic, c);
}
// Apply this session's probes to each word's status and save.
function picSessionEnd() {
  const P = G.pic,
    ws = wordStatus(),
    today = new Date().toLocaleDateString();
  P.changes = SC.applyProbes(P, ws, S.picPass, S.picSessions, today);
  store.set(WS_KEY, ws);
  P.ws = ws;
}
function picSummary(g) {
  const P = g.pic,
    out = [
      `Picture trials (experimental): probe 1 in every ${S.picRatio || '—'} trials; pass = ${S.picPass} of ${S.picPass} correct in a session; Known after ${S.picSessions} passing session(s)`,
    ];
  const res = Object.entries(P.res);
  out.push(
    'Probes: ' +
      (res.length
        ? res.map(([w, r]) => `${w} ${r.ok}/${r.n}${r.note ? ' (' + r.note + ')' : ''}`).join('; ')
        : 'none')
  );
  if (P.maint.length)
    out.push('Maintenance probes: ' + P.maint.map(m => `${m.word} ${m.ok ? 'correct' : 'error'}`).join('; '));
  if (P.changes && P.changes.length) out.push('Changes: ' + P.changes.join('; '));
  const ws = P.ws,
    cnt = k => PIC_WORDS.filter(w => ws[w].status === k).length;
  const used = {};
  g.trials.forEach(t => {
    if (t.word && t.photo) (used[t.word] = used[t.word] || new Set()).add(t.photo);
  });
  const uw = Object.keys(used);
  if (uw.length)
    out.push('Photos used (target): ' + uw.map(w => `${w} = ${photoLabel(w, [...used[w]])}`).join('; '));
  out.push(`Words: ${cnt('known')} Known, ${cnt('teach')} Teach, ${cnt('probe')} Probe, ${cnt('off')} Off`);
  return out;
}

// ---------- settings: word status list ----------
function renderWordStatus() {
  const ws = wordStatus(),
    cnt = k => PIC_WORDS.filter(w => ws[w].status === k).length;
  $('#wsSum').textContent =
    `${cnt('known')} Known · ${cnt('teach')} Teach · ${cnt('probe')} Probe · ${cnt('off')} Off`;
  $('#wsGrid').innerHTML = PIC_WORDS.map(w => {
    const s = ws[w],
      note =
        s.status === 'probe'
          ? s.passes
            ? `passed ${s.passes} of ${S.picSessions}`
            : ''
          : s.status === 'known' && s.missed
            ? `missed ${s.missed} maintenance`
            : '';
    const dev = PHOTOS[w].from === 'device';
    return `<label class="wsItem ${s.status}">${picImg(w)}<b>${esc(w)}${dev ? ` <button type="button" class="wsDel" data-del="${esc(w)}" title="Remove your photo" aria-label="Remove your photo of ${esc(w)}">×</button>` : ''}</b><select data-w="${esc(w)}">${Object.entries(
      WS_LABEL
    )
      .map(([k, l]) => `<option value="${k}"${k === s.status ? ' selected' : ''}>${l}</option>`)
      .join('')}</select>${note ? `<small>${esc(note)}</small>` : ''}</label>`;
  }).join('');
}
function saveWordStatus() {
  const ws = wordStatus();
  document.querySelectorAll('#wsGrid select').forEach(sel => {
    const s = ws[sel.dataset.w];
    if (s.status !== sel.value) {
      s.status = sel.value;
      s.passes = 0;
      s.missed = 0;
    }
  });
  store.set(WS_KEY, ws);
}
$('#wsGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-del]');
  if (b) {
    e.preventDefault();
    removeDevicePhoto(b.dataset.del);
  }
});
$('#photoIn').addEventListener('change', e => {
  const f = [...e.target.files];
  e.target.value = '';
  if (f.length) addDevicePhotos(f);
});
function renderCredits() {
  const by = {};
  PHOTO_PACK.forEach(p => {
    (by[p.word] = by[p.word] || []).push(p.file);
  });
  const p0 = PHOTO_PACK[0];
  $('#credits').innerHTML = p0
    ? `<li>${esc(p0.credit)}. ${esc(p0.license)}. Photos resized and cropped for the game.</li>` +
      Object.keys(by)
        .sort()
        .map(w => `<li>${esc(w)}: ${by[w].map(esc).join(', ')}</li>`)
        .join('')
    : '<li>No built-in photos yet.</li>';
}
$('#wsReset').addEventListener('click', () => {
  const ws = {};
  PIC_WORDS.forEach(w => (ws[w] = { status: 'probe', passes: 0, missed: 0 }));
  store.set(WS_KEY, ws);
  renderWordStatus();
});
