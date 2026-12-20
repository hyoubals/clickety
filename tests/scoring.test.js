// Unit tests for scoring.js. Run: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const SC = require('../src/core/scoring.js');

const trial = (extra) => ({ word: 'cat', first: null, firstDesc: null, ok: null, err: null, attempts: 0, latency: null, prompted: false, t0: 1000, ...extra });

test('a right first answer scores correct, earns the reward and counts toward the goal', () => {
  const c = trial();
  const r = SC.respond(c, 'cat', 'small', 2800);
  assert.deepEqual(r, { outcome: 'correct', reward: true, goal: true });
  assert.equal(c.ok, true);
  assert.equal(c.err, null);
  assert.equal(c.attempts, 1);
  assert.equal(c.latency, 1.8);
  assert.equal(c.corrected, undefined);
});

test('a wrong first answer is an error, and only the first response sets the score and latency', () => {
  const c = trial();
  assert.equal(SC.respond(c, 'dog', 'small', 1500).outcome, 'error');
  assert.equal(c.ok, false);
  assert.equal(c.err, 'chose "dog"');
  assert.equal(c.firstDesc, 'dog');
  assert.equal(c.latency, 0.5);
  SC.respond(c, 'ball', 'small', 3000);
  assert.equal(c.attempts, 2);
  assert.equal(c.firstDesc, 'dog');
  assert.equal(c.latency, 0.5);
});

test('right after an error: no reward or progress unless the setting is "full"', () => {
  for (const afterErr of ['small', 'none']) {
    const c = trial();
    SC.respond(c, 'dog', afterErr, 1500);
    SC.respond(c, 'ball', afterErr, 2000);
    const r = SC.respond(c, 'cat', afterErr, 2500);
    assert.deepEqual(r, { outcome: 'corrected', reward: false, goal: false });
    assert.equal(c.corrected, 3);
    assert.equal(c.ok, false);
  }
  const c = trial();
  SC.respond(c, 'dog', 'full', 1500);
  assert.deepEqual(SC.respond(c, 'cat', 'full', 2500), { outcome: 'correct', reward: true, goal: false });
  assert.equal(c.corrected, 2);
});

test('a probe gets no feedback whether right or wrong, but is still recorded', () => {
  const right = trial({ probe: true });
  assert.equal(SC.respond(right, 'cat', 'full', 1700).outcome, 'probe');
  assert.equal(right.ok, true);
  const wrong = trial({ probe: true });
  assert.equal(SC.respond(wrong, 'dog', 'full', 1700).outcome, 'probe');
  assert.equal(wrong.ok, false);
});

test('after a wrong card: retry, show the answer once, or move on', () => {
  assert.equal(SC.afterError(trial(), 'retry'), 'retry');
  assert.equal(SC.afterError(trial(), 'next'), 'next');
  const c = trial();
  assert.equal(SC.afterError(c, 'show'), 'show');
  assert.equal(c.prompted, true);
  assert.equal(SC.afterError(c, 'show'), 'retry');
});

test('early taps are counted and not scored; one within 150 ms of responses opening counts after all', () => {
  const g = {}, c = trial(), card = { id: 'card' };
  SC.earlyTap(c, g, card, 5000);
  assert.equal(c.early, 1);
  assert.equal(g.early, 1);
  assert.equal(SC.takeHeld(c, g, 5150, () => true), card);
  assert.equal(c.early, 0);
  assert.equal(g.early, 0);
  assert.equal(c.held, null);
});

test('an early tap more than 150 ms before responses open stays early', () => {
  const g = {}, c = trial();
  SC.earlyTap(c, g, {}, 5000);
  assert.equal(SC.takeHeld(c, g, 5151, () => true), null);
  assert.equal(c.early, 1);
  assert.equal(g.early, 1);
});

test('a held tap on a card no longer on screen stays early', () => {
  const g = {}, c = trial();
  SC.earlyTap(c, g, {}, 5000);
  assert.equal(SC.takeHeld(c, g, 5050, () => false), null);
  assert.equal(c.early, 1);
});

test('only the latest early tap is held', () => {
  const g = {}, c = trial(), a = { id: 'a' }, b = { id: 'b' };
  SC.earlyTap(c, g, a, 4000);
  SC.earlyTap(c, g, b, 5000);
  assert.equal(c.early, 2);
  assert.equal(SC.takeHeld(c, g, 5100, () => true), b);
  assert.equal(c.early, 1);
});

test('categories: grid strength is recorded with the first answer and with the correction', () => {
  const c = trial({ type: 'cat' });
  assert.equal(SC.catRespond(c, false, 60, 'small', 2000).outcome, 'error');
  assert.equal(c.err, 'incorrect, grid at 60%');
  assert.equal(c.latency, 1);
  assert.equal(c.promptOp, 60);
  const r = SC.catRespond(c, true, 100, 'small', 4000);
  assert.deepEqual(r, { outcome: 'corrected', reward: false, goal: false });
  assert.equal(c.corrected, 2);
  assert.equal(c.corrPrompt, 100);
  assert.equal(c.promptOp, 60);
});

test('categories: independent correct, and full reward after an error', () => {
  const c = trial({ type: 'cat' });
  assert.deepEqual(SC.catRespond(c, true, 0, 'small', 2000), { outcome: 'correct', reward: true, goal: true });
  assert.equal(c.firstDesc, 'correct, no prompt');
  assert.equal(c.err, null);
  assert.equal(c.latency, 1);
  assert.equal(c.promptOp, 0);
  const d = trial({ type: 'cat' });
  SC.catRespond(d, false, 0, 'full', 2000);
  assert.equal(d.err, 'incorrect, no grid');
  assert.deepEqual(SC.catRespond(d, true, 0, 'full', 3000), { outcome: 'correct', reward: true, goal: false });
});

test('categories rewind: errors on the current trial are cleared', () => {
  const g = {}, c = trial({ type: 'cat' });
  SC.catRespond(c, false, 40, 'small', 2000);
  SC.catUndoAttempts(c, g);
  assert.equal(c.attempts, 0);
  assert.equal(c.ok, null);
  assert.equal(c.promptOp, undefined);
  assert.equal(g.rewinds, 1);
});

test('categories rewind: the last trial is removed, with its progress only if it earned any', () => {
  const g = { trials: [{ ok: true, fed: true }, { ok: true, fed: true }], good: 2, i: 2 };
  SC.catUndoTrial(g);
  assert.equal(g.trials.length, 1);
  assert.equal(g.good, 1);
  assert.equal(g.i, 1);
  const h = { trials: [{ ok: false, fed: true }], good: 0, i: 0 };
  SC.catUndoTrial(h);
  assert.equal(h.good, 0);
  assert.equal(h.i, 0);
  assert.equal(h.rewinds, 1);
});

test('probes: a word passes a session only with all its probes right, and becomes Known after enough sessions', () => {
  const P = { res: {}, maint: [] };
  SC.probeResult(P, { word: 'cat', ok: true });
  SC.probeResult(P, { word: 'cat', ok: true });
  SC.probeResult(P, { word: 'dog', ok: true });
  SC.probeResult(P, { word: 'dog', ok: false });
  SC.probeResult(P, { word: 'cup', ok: true });
  const ws = { cat: { status: 'probe', passes: 1 }, dog: { status: 'probe', passes: 1 }, cup: { status: 'probe', passes: 0 } };
  const changes = SC.applyProbes(P, ws, 2, 2, '12/19/2026');
  assert.equal(ws.cat.status, 'known');
  assert.equal(ws.cat.passes, 2);
  assert.equal(P.res.cat.note, 'pass (2 of 2 sessions)');
  assert.equal(ws.dog.status, 'probe');
  assert.equal(ws.dog.passes, 0);
  assert.equal(P.res.dog.note, 'not passed');
  assert.equal(P.res.cup.note, 'not finished');
  assert.equal(ws.cup.last, undefined);
  assert.deepEqual(changes, ['cat: now Known']);
});

test('probes: maintenance misses are counted in a row and reset by a hit; words not on Probe are left alone', () => {
  const P = { res: { hat: { n: 2, ok: 2 } }, maint: [] };
  SC.probeResult(P, { word: 'sun', ok: false, maint: true });
  const ws = { sun: { status: 'known', missed: 1 }, hat: { status: 'teach', passes: 0 } };
  assert.deepEqual(SC.applyProbes(P, ws, 2, 2, 'd'), ['sun: missed a maintenance probe (2 in a row)']);
  assert.equal(ws.sun.missed, 2);
  assert.equal(ws.hat.status, 'teach');
  const Q = { res: {}, maint: [{ word: 'sun', ok: true }] };
  SC.applyProbes(Q, ws, 2, 2, 'd');
  assert.equal(ws.sun.missed, 0);
});

test('the headline score leaves out probes', () => {
  assert.deepEqual(SC.firstTry([{ ok: true }, { ok: false }, { ok: true, probe: true }, { ok: false, probe: true }]), { n: 2, ok: 1 });
});
