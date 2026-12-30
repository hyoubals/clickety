// ================= Custom (photo trials with probes) =================
// Reinforced photo trials (matching, and receptive ID with words marked Known or Teach) with
// probes mixed in: a spoken word, pick the photo, no feedback. Probes move a word to Known.
// Set up in All settings only. Before two words have photos it plays word matching.
registerMode('custom', {
  ...PHOTO_MODE,
  name: 'Custom (settings)',
  label: 'Photo trials with probes',
  blurb: 'Reinforced photo trials with unreinforced probes mixed in.',
  quick: false,
  experimental: true,
  types: { match: 'Picture match', lr: 'Receptive ID', probe: 'Probe' },
  check: f => (f.words.length >= 2 || f.photoWords >= 2 ? '' : 'Word matching needs at least two words.'),
  options: [
    {
      key: 'picReinf',
      label: 'Reinforced trials',
      dflt: 'mix',
      values: [
        ['mix', 'Mix matching and known words'],
        ['match', 'Picture matching only'],
        ['lr', 'Known words only'],
      ],
    },
    {
      key: 'picRatio',
      label: 'Probe trials',
      dflt: 3,
      values: [
        [2, '1 in every 2 trials'],
        [3, '1 in every 3 trials'],
        [4, '1 in every 4 trials'],
        [5, '1 in every 5 trials'],
        [0, 'None'],
      ],
    },
    {
      key: 'picPass',
      label: 'Pass a word in a session',
      dflt: 2,
      values: [
        [2, '2 of 2 probes correct'],
        [3, '3 of 3 probes correct'],
      ],
    },
    {
      key: 'picSessions',
      label: 'Mark Known after passing in',
      dflt: 2,
      values: [
        [1, '1 session'],
        [2, '2 sessions'],
        [3, '3 sessions'],
      ],
    },
  ],
  start() {
    picSessionStart(S.picRatio);
  },
  trial() {
    const P = G.pic,
      ws = P.ws,
      pool = picPool(),
      lr = PIC_WORDS.filter(w => ['known', 'teach'].includes(ws[w].status));
    P.since++;
    if (P.ratio && P.since >= P.ratio) {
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
        return { type: 'probe', probe: true, maint, word: w, text: w, pool };
      }
    }
    const kind =
      S.picReinf === 'match' || !lr.length
        ? 'match'
        : S.picReinf === 'lr'
          ? 'lr'
          : Math.random() < 0.5
            ? 'match'
            : 'lr';
    if (kind === 'match') return { type: 'match', word: picNext(pool), text: 'match', pool };
    const w = picNext(lr);
    return { type: 'lr', word: w, text: withPrefix(w), teach: ws[w].status === 'teach', pool };
  },
  probe(c) {
    SC.probeResult(G.pic, c);
  },
});
