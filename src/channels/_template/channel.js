// ================= __NAME__ channel =================
// Template channel: a jar fills up a little with every first-try correct answer.
// Copy with:  python3 new_channel.py <id> "<Name>"   then make it your own.
// Shared helpers you can use: flyFood(tile,done,{svg,target,noMouth:1}), tone(), sweep(),
// noiseBurst(), ding(), playSong(SONG), popText(host,cls,txt,x,y), retrigger(el,cls,ms),
// logTap(key), confetti-style effects live in other channels for reference.
const __ID__Jar = $('#__ID__Jar'),
  __ID__Fill = $('#__ID__Fill');
function __ID__Draw() {
  __ID__Fill.style.height = (G ? Math.min(1, G.good / G.n) * 100 : 0) + '%';
}
__ID__Jar.addEventListener('pointerdown', () => {
  ac();
  retrigger(__ID__Jar, 'pop', 650);
  tone(660, 0, 0.15, 'triangle', 0.15);
  logTap('jar');
});

registerChannel('__ID__', {
  name: '__NAME__',
  thumb: `<rect width="160" height="100" fill="#ffc36b"/><rect x="62" y="22" width="36" height="60" rx="8" fill="#fff" opacity=".5"/><rect x="62" y="52" width="36" height="30" rx="8" fill="#ff8c42"/>`,
  label: '__NAME__ cam',
  lead: 'Listen carefully and fill the jar!',
  win: 'The jar is full!',
  soso: 'Nice job!',
  again: 'Play again',
  endings: [['plain', 'Jar pops']],
  reset() {
    __ID__Draw();
  },
  sync() {
    __ID__Draw();
  },
  idle() {
    __ID__Draw();
  },
  reward(tile) {
    flyFood(
      tile,
      () => {
        __ID__Draw();
        retrigger(__ID__Jar, 'pop', 650);
      },
      {
        svg: '<circle cx="50" cy="50" r="34" fill="#ff8c42"/>',
        target: () => __ID__Jar.getBoundingClientRect(),
        noMouth: 1,
      }
    );
  },
  pickEnding(perfect) {
    return perfect ? 'plain' : '';
  },
  finish(perfect, mode) {
    if (perfect) {
      retrigger(__ID__Jar, 'pop', 650);
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.35, 'triangle', 0.15));
    }
    return perfect ? 1500 : 900;
  },
});
