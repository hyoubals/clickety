// ================= Picture matching =================
// Matches a photo to the same photo. Every trial reinforced, no probes.
registerMode('match', {
  ...PHOTO_MODE,
  name: 'Picture matching (photos)',
  label: 'Picture matching',
  blurb: 'Matches a photo to the same photo.',
  types: { match: 'Picture match' },
  trial() {
    const pool = picPool();
    return { type: 'match', word: picNext(pool), text: 'match', pool };
  },
});
