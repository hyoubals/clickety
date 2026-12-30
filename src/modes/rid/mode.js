// ================= Receptive ID =================
// Hears a word, taps the matching photo. Every word that is not Off, every trial reinforced, no probes.
registerMode('rid', {
  ...PHOTO_MODE,
  name: 'Receptive ID (photos)',
  label: 'Receptive ID',
  blurb: 'Hears a word, taps the matching photo.',
  types: { lr: 'Receptive ID' },
  trial() {
    const pool = picPool(),
      w = picNext(pool);
    return { type: 'lr', word: w, text: withPrefix(w), pool };
  },
});
