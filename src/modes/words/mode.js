// ================= Word matching =================
// Hears a word, taps the printed word. The words are the list in All settings.
registerMode('words', {
  name: 'Word matching',
  label: 'Word matching',
  blurb: 'Hears a word, taps the printed word.',
  types: { word: 'Word match' },
  ready: () => (S.words.length >= 2 ? '' : 'Word matching needs at least two words.'),
  check: f => (f.words.length >= 2 ? '' : 'Word matching needs at least two words.'),
  start() {
    G.words = shuffle(S.words);
    G.wi = 0;
  },
  trial() {
    const w = G.words[G.wi++ % G.words.length];
    return { type: 'word', word: w, text: withPrefix(w), pool: S.words };
  },
});
