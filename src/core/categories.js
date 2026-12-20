// ================= Categories (experimental, BT-scored) =================
// The BT holds the tablet. Each trial shows the BT an instruction ("Tell me an animal"); the learner
// answers out loud or on his own AAC device; the BT scores it with hold-to-press buttons on a strip at
// the top. Errorless by default: a grid of example pictures for that category is up before he answers,
// at an opacity the BT fades over time with a slider (kept between trials, games and visits).
// An incorrect answer brings the grid back at full strength for a second try. Rewind undoes the last score.
const CATS = {
  animal: {
    sd: 'Tell me an animal',
    items: [
      ['p', 'dalmatian.jpg', 'dog'],
      ['p', 'cat.jpg', 'cat'],
      ['p', 'cow.jpg', 'cow'],
      ['p', 'horse.jpg', 'horse'],
      ['p', 'pig.jpg', 'pig'],
      ['p', 'duck01.jpg', 'duck'],
    ],
  },
  vegetable: {
    sd: 'Tell me a vegetable',
    items: [
      ['i', 'carrot'],
      ['i', 'tomato'],
      ['i', 'broccoli'],
      ['i', 'corn'],
      ['i', 'potato'],
      ['i', 'pepper'],
    ],
  },
  clothing: {
    sd: 'Tell me something you wear',
    items: [
      ['i', 'shirt'],
      ['i', 'pants'],
      ['p', 'sneaker03b.jpg', 'shoe'],
      ['p', 'sock01a.jpg', 'sock'],
      ['p', 'hat03b.jpg', 'hat'],
      ['i', 'jacket'],
    ],
  },
  vehicle: {
    sd: 'Tell me a vehicle',
    items: [
      ['p', 'car.jpg', 'car'],
      ['i', 'bus'],
      ['p', 'freighttruck.jpg', 'truck'],
      ['p', 'locomotive.jpg', 'train'],
      ['p', 'cessna.jpg', 'airplane'],
      ['p', 'sailboat.jpg', 'boat'],
    ],
  },
};
const CAT_LABEL = { animal: 'animals', vegetable: 'vegetables', clothing: 'clothing', vehicle: 'vehicles' };
// Drawn pictures where the photo library has none (all on a 100 x 100 box)
const CAT_ART = {
  carrot:
    '<path d="M30 30C22 18 16 12 10 12C14 18 20 24 26 32" fill="#4caf50"/><path d="M30 28C30 14 28 6 22 2C22 10 24 20 28 30" fill="#3d9a40"/><path d="M32 30C42 20 50 16 56 18C50 22 42 28 36 34" fill="#5cbf5f"/><path d="M26 30C36 22 50 26 56 36L88 86C90 92 84 94 80 90L28 48C20 42 20 34 26 30Z" fill="#ff8c2a"/><path d="M40 40l7 -4M50 52l7 -5M60 62l6 -5M70 73l5 -4M36 50l-5 3M48 62l-5 3M62 74l-4 3" stroke="#e0700f" stroke-width="3" stroke-linecap="round"/>',
  tomato:
    '<circle cx="50" cy="56" r="34" fill="#e63946"/><path d="M28 34C34 26 44 24 50 26" stroke="#ff8a93" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/><path d="M50 22L56 32L68 30L60 38L66 48L54 42L50 52L46 42L34 48L40 38L32 30L44 32Z" fill="#2e9e4f"/><path d="M50 26V12" stroke="#2e7d32" stroke-width="5" stroke-linecap="round"/>',
  broccoli:
    '<path d="M42 56H58L62 94H38Z" fill="#9ccc65"/><path d="M50 62L40 52M50 70L60 58" stroke="#9ccc65" stroke-width="7" stroke-linecap="round"/><g fill="#2e7d32"><circle cx="30" cy="44" r="16"/><circle cx="50" cy="32" r="20"/><circle cx="70" cy="44" r="16"/><circle cx="40" cy="54" r="12"/><circle cx="60" cy="54" r="12"/></g><g fill="#43a047"><circle cx="44" cy="26" r="6"/><circle cx="26" cy="40" r="5"/><circle cx="66" cy="38" r="6"/><circle cx="54" cy="44" r="5"/></g>',
  corn:
    '<path d="M50 96C26 80 22 50 30 30C34 50 42 66 50 74Z" fill="#66bb6a"/><path d="M50 96C74 80 78 50 70 30C66 50 58 66 50 74Z" fill="#4caf50"/><ellipse cx="50" cy="44" rx="17" ry="38" fill="#ffd54f"/>' +
    [...Array(7)]
      .map((_, r) =>
        [...Array(3)]
          .map((_, c) => `<circle cx="${42 + c * 8}" cy="${16 + r * 9}" r="3.4" fill="#f9b800"/>`)
          .join('')
      )
      .join('') +
    '<path d="M50 96C38 84 34 72 36 62C42 72 46 80 50 84Z" fill="#81c784"/>',
  potato:
    '<path d="M16 54C12 34 32 20 54 22C78 24 90 40 86 58C82 78 62 86 42 82C26 79 18 68 16 54Z" fill="#c8995f"/><path d="M24 46C28 36 38 30 50 30" stroke="#ddb77f" stroke-width="5" fill="none" stroke-linecap="round"/><g fill="#8d6331"><ellipse cx="36" cy="52" rx="3" ry="2"/><ellipse cx="58" cy="40" rx="3" ry="2"/><ellipse cx="66" cy="62" rx="3" ry="2"/><ellipse cx="46" cy="70" rx="3" ry="2"/></g>',
  pepper:
    '<path d="M50 30C36 24 18 30 18 52C18 74 30 90 42 88C46 87 48 84 50 84C52 84 54 87 58 88C70 90 82 74 82 52C82 30 64 24 50 30Z" fill="#43a047"/><path d="M50 32C46 50 46 70 50 84" stroke="#2e7d32" stroke-width="3" fill="none"/><path d="M28 44C30 38 36 34 42 34" stroke="#7bd389" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M50 32C50 22 54 14 62 12" stroke="#2e7d32" stroke-width="6" fill="none" stroke-linecap="round"/>',
  shirt:
    '<path d="M36 12L20 18L4 36L18 48L26 40V90H74V40L82 48L96 36L80 18L64 12C62 20 56 24 50 24C44 24 38 20 36 12Z" fill="#4cc9f0" stroke="#2a9fc4" stroke-width="3" stroke-linejoin="round"/><path d="M36 12C38 20 44 24 50 24C56 24 62 20 64 12" fill="none" stroke="#2a9fc4" stroke-width="3"/>',
  pants:
    '<path d="M26 8H74L82 92H58L50 38L42 92H18Z" fill="#3a5ba0" stroke="#2a4378" stroke-width="3" stroke-linejoin="round"/><path d="M26 18H74" stroke="#2a4378" stroke-width="3"/><path d="M34 26q4 6 10 6M66 26q-4 6-10 6" stroke="#6f8fd0" stroke-width="2.5" fill="none"/><circle cx="50" cy="13" r="2.5" fill="#cfd6e4"/>',
  jacket:
    '<path d="M36 10L18 18L8 70L20 74L26 50V92H74V50L80 74L92 70L82 18L64 10L50 26Z" fill="#e63946" stroke="#b5212e" stroke-width="3" stroke-linejoin="round"/><path d="M50 26V92" stroke="#cfd6e4" stroke-width="4"/><path d="M36 10L44 34L50 26L56 34L64 10" fill="#b5212e"/><rect x="30" y="62" width="12" height="4" rx="2" fill="#b5212e"/><rect x="58" y="62" width="12" height="4" rx="2" fill="#b5212e"/>',
  bus: '<rect x="6" y="22" width="88" height="54" rx="10" fill="#ffc928" stroke="#d9a400" stroke-width="3"/><g fill="#bfe6ff" stroke="#d9a400" stroke-width="2"><rect x="14" y="30" width="16" height="16" rx="3"/><rect x="34" y="30" width="16" height="16" rx="3"/><rect x="54" y="30" width="16" height="16" rx="3"/><rect x="74" y="30" width="14" height="22" rx="3"/></g><path d="M6 56H94" stroke="#1d2230" stroke-width="4"/><g fill="#1d2230"><circle cx="26" cy="78" r="10"/><circle cx="74" cy="78" r="10"/></g><g fill="#cfd6e4"><circle cx="26" cy="78" r="4"/><circle cx="74" cy="78" r="4"/></g><rect x="88" y="60" width="6" height="6" rx="2" fill="#ff7043"/>',
};
const catPhotoSrc = f => {
  const p = PHOTO_PACK.find(x => x.file === f);
  return p ? p.src : '';
};
function catItemHTML(it) {
  if (it[0] === 'p') {
    const s = catPhotoSrc(it[1]);
    if (s) return `<i title="${it[2]}"><img src="${s}" alt="" draggable="false"></i>`;
  }
  const art = CAT_ART[it[1]] || '';
  return `<i title="${it[1]}"><svg viewBox="0 0 100 100">${art}</svg></i>`;
}
const catOn = () => S.mode === 'cat';
const catFade = () => Math.max(0, Math.min(100, S.catFade == null ? 100 : +S.catFade));
const catGridOn = () => S.catGrid !== false;
// What is on screen for this trial: after an error the grid is back at full strength
const catPromptNow = c => (c && c.boost ? 100 : catGridOn() ? catFade() : 0);

function catTrial() {
  const keys = Object.keys(CATS),
    H = G.catHist || (G.catHist = []);
  let k = G.redo && CATS[G.redo] ? G.redo : pick(keys);
  G.redo = null;
  // never the same category more than 2 trials in a row
  if (H.length >= 2 && H.slice(-2).every(x => x === k)) {
    const o = keys.filter(x => x !== k);
    k = pick(o);
  }
  H.push(k);
  return { type: 'cat', cat: k, word: k, text: CATS[k].sd };
}
function catStart(c) {
  // no cards in this mode: the grid and the BT strip stand in for them
  tiles.innerHTML = '';
  $('#catSD').textContent = c.text;
  $('#catMsg').textContent = '';
  $('#catGrid').innerHTML = CATS[c.cat].items.map(catItemHTML).join('');
  $('#catBar').hidden = false;
  app.classList.add('catOn');
  c.t0 = Date.now();
  G.lock = false;
  catApply();
  setMouth(true);
  if (S.catSpeak) speak(c.text, 0, () => {});
}
function catApply() {
  const c = G && G.cur,
    on = !!(c && c.type === 'cat' && !c.done),
    p = on ? catPromptNow(c) : 0;
  const g = $('#catGrid');
  g.hidden = !on || p === 0;
  g.style.setProperty('--op', (p / 100).toFixed(2));
  $('#catFade').value = catFade();
  $('#catFadeV').textContent = catFade() + '%';
  $('#catGridBtn').classList.toggle('on', catGridOn());
  $('#catGridBtn').textContent = catGridOn() ? 'Grid on' : 'Grid off';
  $('#catFadeRow').classList.toggle('off', !catGridOn());
  $('#catBar').classList.toggle('idle', !on);
}
function catEnd() {
  app.classList.remove('catOn');
  catApply();
}
function catScore(ok) {
  const c = G && G.cur;
  if (!c || c.type !== 'cat' || c.done || G.lock) return;
  const p = catPromptNow(c);
  const r = SC.catRespond(c, ok, p, S.afterErr, Date.now());
  if (r.outcome === 'error') {
    sfxBloop();
    c.boost = true;
    catApply();
    $('#catMsg').textContent = 'Grid is back at full strength. Give the instruction again.';
    return;
  }
  endResponse();
  catEnd();
  const anchor = $('#catAnchor');
  if (r.outcome === 'correct') {
    ding();
    c.fed = true;
    if (r.goal) G.good++;
    G.trials.push(c);
    feed(anchor);
    return;
  }
  // correct on a later try, without the full reward
  G.trials.push(c);
  G.lock = true;
  if (S.afterErr === 'small') tone(660, 0, 0.12, 'sine', 0.07);
  const g0 = G;
  setTimeout(() => {
    if (G === g0 && G.cur === c) {
      G.i++;
      nextTrial();
    }
  }, 900);
}
function catRewind() {
  if (!G || G.text) return;
  const c = G.cur;
  // an error on the trial still showing: just take it back
  if (c && c.type === 'cat' && !c.done && c.attempts > 0) {
    SC.catUndoAttempts(c, G);
    catApply();
    $('#catMsg').textContent = 'Rewound: the incorrect on this trial was removed.';
    tone(520, 0, 0.08, 'sine', 0.06);
    return;
  }
  const last = G.trials[G.trials.length - 1];
  if (!last || last.type !== 'cat') {
    $('#catMsg').textContent = 'Nothing to rewind yet.';
    return;
  }
  stopFreePlay();
  SC.catUndoTrial(G);
  G.redo = last.cat;
  if (G.catHist) G.catHist.pop();
  // re-sync the channel now and once more after any reward still in flight has landed
  const rs = () => {
    try {
      const ch = CH();
      if (ch.sync) ch.sync();
    } catch (e) {}
  };
  rs();
  const g0 = G;
  setTimeout(() => {
    if (G === g0 && !G.text) rs();
  }, 1500);
  renderPips();
  tone(520, 0, 0.08, 'sine', 0.06);
  tone(392, 0.08, 0.1, 'sine', 0.05);
  nextTrial(true);
  $('#catMsg').textContent =
    `Rewound: "${last.text}" (${last.ok ? 'correct' : 'incorrect'}) was removed. Score it again.`;
}
// hold-to-press: a short hold (0.4 s) so a grab at the tablet does not score
function holdBtn(el, fn) {
  let t = null;
  const stop = () => {
    clearTimeout(t);
    t = null;
    el.classList.remove('holding');
  };
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    ac();
    stop();
    void el.offsetWidth;
    el.classList.add('holding');
    t = setTimeout(() => {
      stop();
      el.classList.add('fired');
      setTimeout(() => el.classList.remove('fired'), 250);
      fn();
    }, 400);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => el.addEventListener(k, stop));
  el.addEventListener('contextmenu', e => e.preventDefault());
}
holdBtn($('#catYes'), () => catScore(true));
holdBtn($('#catNo'), () => catScore(false));
holdBtn($('#catBack'), catRewind);
$('#catGridBtn').addEventListener('click', () => {
  S.catGrid = !catGridOn();
  store.set('sharkSnack', S);
  catApply();
});
$('#catFade').addEventListener('input', e => {
  S.catFade = +e.target.value;
  catApply();
});
$('#catFade').addEventListener('change', () => store.set('sharkSnack', S));

function catSummary(g) {
  const t = g.trials.filter(x => x.type === 'cat');
  if (!t.length) return [];
  const first = t.filter(x => x.ok),
    ind = first.filter(x => !x.promptOp),
    pr = first.filter(x => x.promptOp);
  const L = [
    'Categories (scored by the BT; repeated answers are not scored correct)',
    `Correct on the first try: ${first.length}/${t.length} (independent, no grid: ${ind.length}; with the grid showing: ${pr.length})`,
    `Incorrect first answers: ${t.filter(x => x.ok === false).length}`,
    `Grid strength by trial (0 = no grid): ${t.map(x => x.promptOp || 0).join(', ')}`,
  ];
  Object.keys(CATS).forEach(k => {
    const tk = t.filter(x => x.cat === k);
    if (tk.length)
      L.push(
        `  ${CAT_LABEL[k]}: ${tk.filter(x => x.ok).length}/${tk.length} correct, ${tk.filter(x => x.ok && !x.promptOp).length} independent`
      );
  });
  if (g.rewinds) L.push(`Rewinds (scores taken back by the BT): ${g.rewinds}`);
  return L;
}
const catLine = (t, i) =>
  `${i + 1}. Category: "${t.text}" | ${t.ok ? 'correct' : 'incorrect'} | ${t.promptOp ? 'grid showing at ' + t.promptOp + '%' : 'no grid (independent)'}${t.corrected ? ' | correct on try ' + t.corrected + (t.corrPrompt ? ' with the grid at ' + t.corrPrompt + '%' : '') : ''}${!t.ok && !t.corrected ? ' | no correct answer' : ''} | scored ${t.latency != null ? t.latency.toFixed(1) + ' s' : ''} after the trial began`;
