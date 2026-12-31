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
const catPhotoSrc = f => {
  const p = PHOTO_PACK.find(x => x.file === f);
  return p ? p.src : '';
};
function catItemHTML(it) {
  if (it[0] === 'p') {
    const s = catPhotoSrc(it[1]);
    if (s) return `<i title="${it[2]}"><img src="${s}" alt="" draggable="false"></i>`;
  }
  const art = ART[it[1]] || '';
  return `<i title="${it[1]}"><svg viewBox="0 0 100 100">${art}</svg></i>`;
}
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

registerMode('cat', {
  name: 'Categories, BT-scored (experimental)',
  label: 'Categories',
  blurb: 'The BT asks ("Tell me an animal"), the learner answers out loud or on a device, the BT scores it.',
  experimental: true,
  types: { cat: 'Categories (BT-scored)' },
  noCards: true,
  start() {
    $('#catBar').hidden = false;
  },
  leave() {
    catEnd();
    $('#catBar').hidden = true;
  },
  trial: catTrial,
  present: catStart,
  clear: catEnd,
  about: () =>
    `Trial type: Categories, scored by the BT; example-picture grid ${S.catGrid === false ? 'off' : 'on'}, at ${S.catFade == null ? 100 : S.catFade}% at the end of the session; after an incorrect: grid at full strength, then a second try`,
  timing: '',
  summary: catSummary,
  line: catLine,
});
