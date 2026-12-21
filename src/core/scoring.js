// Clickety scoring rules.
//
// This file decides what a response counts as. It has no access to the screen, sound or
// timers: the game tells it what happened and when (times in milliseconds), and it fills in
// the trial record and says what the outcome was. The game then shows the outcome.
// The session text is written from the trial records filled in here.
//
// A trial record (one per trial) holds, among other things:
//   word       the right answer          t0        when responses opened
//   first      the first response        ok        true if the first response was right
//   err        what the first error was  latency   seconds from t0 to the first response
//   attempts   responses so far          corrected the attempt that was finally right, after an error
//   prompted   the answer was shown      early     taps before the word that were not scored
//
// Settings used: afterErr ('small' | 'none' | 'full'), onWrong ('retry' | 'show' | 'next'),
// picPass (probes needed to pass a word in a session), picSessions (passing sessions to Known).
(function (root) {
  'use strict';

  // A tap this many ms or less before responses open still counts, because some tablets
  // report the start of speech late.
  const EARLY_GRACE_MS = 150;

  // Every response is an attempt. Only the first one is scored.
  function record(c, ok, desc, err, now) {
    c.attempts++;
    if (c.first === null) {
      c.first = desc;
      c.firstDesc = desc;
      c.ok = ok;
      c.err = ok ? null : err;
      c.latency = (now - c.t0) / 1000;
    }
  }

  // A tap on a card once responses are open. Returns:
  //   { outcome: 'probe' }      a probe: no feedback either way
  //   { outcome: 'corrected' }  right after an error, and the setting does not give the full reward
  //   { outcome: 'correct', reward: true, goal }  reward; goal is true only if right on the first try
  //   { outcome: 'error' }      the wrong card
  function respond(c, chosen, afterErr, now) {
    const ok = chosen === c.word;
    record(c, ok, chosen, `chose "${chosen}"`, now);
    if (c.probe) return { outcome: 'probe', reward: false, goal: false };
    if (ok && !c.ok && afterErr !== 'full') {
      c.corrected = c.attempts;
      return { outcome: 'corrected', reward: false, goal: false };
    }
    if (ok) {
      if (!c.ok) c.corrected = c.attempts;
      return { outcome: 'correct', reward: true, goal: !!c.ok };
    }
    return { outcome: 'error', reward: false, goal: false };
  }

  // What happens after a wrong card: 'next' (end the trial), 'show' (highlight the answer,
  // then repeat the instruction; only the first time) or 'retry' (repeat the instruction).
  function afterError(c, onWrong) {
    if (onWrong === 'next') return 'next';
    if (onWrong === 'show' && !c.prompted) {
      c.prompted = true;
      return 'show';
    }
    return 'retry';
  }

  // A tap after the cards are showing but before the word started: not scored, counted as
  // early, and held in case responses open within the allowance.
  function earlyTap(c, g, el, now) {
    c.early = (c.early || 0) + 1;
    g.early = (g.early || 0) + 1;
    c.held = { b: el, t: now };
  }

  // Responses have just opened. If a tap was held within the allowance (and its card is
  // still on screen), it is no longer early: return its card so the game scores it now.
  function takeHeld(c, g, now, stillThere) {
    const h = c.held;
    c.held = null;
    if (h && now - h.t <= EARLY_GRACE_MS && stillThere(h.b)) {
      c.early = Math.max(0, (c.early || 0) - 1);
      g.early = Math.max(0, (g.early || 0) - 1);
      return h.b;
    }
    return null;
  }

  // Categories: the BT scores each answer. gridPct is the example-picture strength showing
  // when it was scored (0 = no grid). Returns { outcome: 'error' | 'correct' | 'corrected',
  // reward, goal } like respond().
  function catRespond(c, ok, gridPct, afterErr, now) {
    const p = gridPct;
    if (!ok) {
      record(c, false, 'incorrect', p ? 'incorrect, grid at ' + p + '%' : 'incorrect, no grid', now);
      if (c.attempts === 1) c.promptOp = p;
      return { outcome: 'error', reward: false, goal: false };
    }
    record(c, true, p ? 'correct with grid at ' + p + '%' : 'correct, no prompt', null, now);
    if (c.attempts === 1) c.promptOp = p;
    else c.corrPrompt = p;
    if (c.ok) return { outcome: 'correct', reward: true, goal: true };
    c.corrected = c.attempts;
    if (afterErr === 'full') return { outcome: 'correct', reward: true, goal: false };
    return { outcome: 'corrected', reward: false, goal: false };
  }

  // Categories rewind, trial still showing: take back the errors on it.
  function catUndoAttempts(c, g) {
    Object.assign(c, {
      attempts: 0,
      first: null,
      firstDesc: null,
      ok: null,
      err: null,
      latency: null,
      boost: false,
      promptOp: undefined,
    });
    g.rewinds = (g.rewinds || 0) + 1;
  }

  // Categories rewind: take back the last finished trial, and its progress if it earned any.
  function catUndoTrial(g) {
    const last = g.trials.pop();
    if (last.ok && last.fed) g.good = Math.max(0, g.good - 1);
    g.rewinds = (g.rewinds || 0) + 1;
    g.i = Math.max(0, g.i - 1);
    return last;
  }

  // Picture probes: tally a probe for this session (maintenance probes are kept apart).
  function probeResult(P, c) {
    if (c.maint) {
      P.maint.push({ word: c.word, ok: c.ok });
      return;
    }
    const r = P.res[c.word] || (P.res[c.word] = { n: 0, ok: 0 });
    r.n++;
    if (c.ok) r.ok++;
  }

  // End of session: apply the probes to each word's status (ws). A word passes a session
  // when all its probes (picPass of them) are right; after picSessions passing sessions it
  // becomes Known. A miss resets its passes. Returns the list of changes to report.
  function applyProbes(P, ws, picPass, picSessions, today) {
    const changes = [];
    Object.entries(P.res).forEach(([w, r]) => {
      const s = ws[w];
      if (s.status !== 'probe') return;
      if (r.n < picPass) {
        r.note = 'not finished';
        return;
      }
      if (r.ok === r.n) {
        s.passes = (s.passes || 0) + 1;
        r.note = `pass (${s.passes} of ${picSessions} sessions)`;
        if (s.passes >= picSessions) {
          s.status = 'known';
          changes.push(`${w}: now Known`);
        }
      } else {
        s.passes = 0;
        r.note = 'not passed';
      }
      s.last = today;
    });
    P.maint.forEach(m => {
      const s = ws[m.word];
      s.missed = m.ok ? 0 : (s.missed || 0) + 1;
      if (!m.ok) changes.push(`${m.word}: missed a maintenance probe (${s.missed} in a row)`);
    });
    return changes;
  }

  // The headline score: reinforced (non-probe) trials, and how many were right on the first try.
  function firstTry(trials) {
    const rt = trials.filter(t => !t.probe);
    return { n: rt.length, ok: rt.filter(t => t.ok).length };
  }

  const api = {
    EARLY_GRACE_MS,
    record,
    respond,
    afterError,
    earlyTap,
    takeHeld,
    catRespond,
    catUndoAttempts,
    catUndoTrial,
    probeResult,
    applyProbes,
    firstTry,
  };
  root.ClicketyScoring = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
