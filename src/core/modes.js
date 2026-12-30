// ================= learning modes =================
// A mode is what is being taught: it picks each trial and says how the trial looks. The core
// runs the trial (cards, timing, scoring, errors, rewards, data) and the channel is the skin.
// Modes and channels know nothing about each other, so every mode plays on every channel.
//
// Each mode lives in src/modes/<id>/ and ends with registerMode('<id>',{...}). Quick start, All
// settings and the session data are all filled in from what is registered here. The list of
// modes, and their order, is src/modes.txt. See src/README.md.
//
// Required
//   name          what session data calls it
//   label, blurb  its button on Quick start
//   types         {id:'label'} for each kind of trial it makes ('label' is used in session data)
//   trial()       the next trial: {type, word, text, pool}
//                   word  the right answer      text  what is said out loud
//                   pool  answers to draw the cards from (the core picks the wrong ones and the
//                         positions). Anything else on it is kept in the trial's record.
// Optional: Quick start and settings
//   quick: false     only in All settings, not on Quick start
//   experimental     shows an "experimental" tag
//   options          [{key, label, values:[[value,'label'],...], dflt, help}] the mode's own settings,
//                    saved as S[key]. Shown on Quick start and in All settings. quick:false = settings only
//   noCards          the mode has no answer cards, so "Choices on screen" does not apply
//   picked()         chosen on Quick start (set shared settings it needs)
//   ready()          '' when it can be played, or a sentence saying what is missing
//   fallback         id of the mode to play instead when it is not ready
//   check(f)         All settings is being saved with this mode: '' or what to fix. f: {words, photoWords}
// Optional: a game
//   start()          a new game (per-game state can go on G)
//   end()            the game is finished, before the session is saved
//   leave()          the game is over or was replaced: take down anything the mode put on screen
// Optional: a trial
//   setup(c)         the cards are chosen but not drawn yet
//   face(w,c)        what is on a card (default: the word), cardClass: extra class for the cards
//   sample(c)        HTML shown above the cards. coverSample: it starts face down with the cards
//   sayFirst(c)      true: the instruction starts first, and the cards turn over with it
//   present(c)       run the whole trial some other way (no cards)
//   clear()          a trial has just been cleared away
//   onWrong()        'retry' | 'show' | 'next' instead of the setting
//   help(c,done)     the answer is about to be shown after an error: teach it first, then call done()
//   probe(c)         a probe was answered (trials with probe:true get no feedback)
// Optional: session data
//   about(g)         the "Trial types" line        wrongText   words for what happens after an error
//   timing           replaces the note on how response time is measured ('' for none)
//   shown(t)         what the trial was, for its line     missed(t)  the same, for the end screen
//   line(t,i)        the whole line for one trial         summary(g) extra lines for the session
const MODES = {},
  MODE_ORDER = [],
  TYPES = {};
const MODE_NEEDS = ['name', 'label', 'blurb', 'types', 'trial'];
function registerMode(id, def) {
  const missing = MODE_NEEDS.filter(k => def[k] === undefined);
  if (missing.length) throw new Error(`Mode "${id}" is missing: ${missing.join(', ')}`);
  if (MODES[id]) throw new Error(`Mode "${id}" is registered twice`);
  MODES[id] = { ...def, id };
  MODE_ORDER.push(id);
  Object.assign(TYPES, def.types);
  (def.options || []).forEach(o => {
    if (!(o.key in DEF)) DEF[o.key] = o.dflt;
  });
}
// The chosen mode. Nothing chosen yet, or a saved choice that has since been withdrawn: word
// matching, or the first mode there is.
const chosenMode = () => MODES[S.mode] || MODES.words || MODES[MODE_ORDER[0]];
const modeReady = m => (m.ready ? m.ready() : '');
// The mode a game starts with: the chosen one, or its fallback if it is not ready.
function playableMode() {
  const m = chosenMode(),
    f = MODES[m.fallback];
  return !modeReady(m) ? m : f && !modeReady(f) ? f : null;
}
// Call one of the current game's mode hooks, if it has it.
const modeHook = (k, ...a) => (G && G.mode && G.mode[k] ? G.mode[k](...a) : undefined);
// Said before the word: the "Say before the word" setting
const withPrefix = w => (S.prefix.trim() ? S.prefix.trim() + ' ' : '') + w;

// ---------- the mode's own settings, on Quick start (buttons) and in All settings (menus) ----------
const optValue = o => (o.values.some(([v]) => v === S[o.key]) ? S[o.key] : o.dflt);
const modeSegs = m =>
  (m.options || [])
    .filter(o => o.quick !== false)
    .map(
      o =>
        `<div class="qOpt"><span>${esc(o.label)}</span><div class="seg" data-k="${o.key}"${typeof o.dflt === 'string' ? ' data-str="1"' : ''}>${o.values
          .map(
            ([v, l]) =>
              `<button type="button" data-v="${esc(v)}"${v === optValue(o) ? ' class="on"' : ''}>${esc(l)}</button>`
          )
          .join('')}</div></div>`
    )
    .join('');
const modeSelects = m =>
  (m.options || [])
    .map(
      o =>
        `<div class="field"><label for="mo-${o.key}">${esc(o.label)}</label><select id="mo-${o.key}" data-k="${o.key}">${o.values
          .map(
            ([v, l]) => `<option value="${esc(v)}"${v === optValue(o) ? ' selected' : ''}>${esc(l)}</option>`
          )
          .join('')}</select>${o.help ? `<small>${esc(o.help)}</small>` : ''}</div>`
    )
    .join('');
function readModeSelects(m, into) {
  (m.options || []).forEach(o => {
    const el = $('#mo-' + o.key),
      hit = el && o.values.find(([v]) => String(v) === el.value);
    if (hit) into[o.key] = hit[0];
  });
}
