# Shark Snack Words: source

`index.html` at the top of the repo is **built**. Edit files in `src/`, then:

    python3 build.py                 # writes index.html
    python3 tests/smoke.py --quick   # endings, settings, channel button, guide, music (~1 min)
    python3 tests/smoke.py --channel dino   # also play full games starting on one channel
    python3 tests/smoke.py           # everything, including full games on every channel

## Layout

    src/core/         the game: trials, data, settings, audio, music engine, channel registry
      head.html, app-open.html, bar.html, overlays.html, close.html   page shell
      style.css       shared styles (bar, cards, overlays, settings, channel guide)
      game-a.js       engine + shared helpers + channel registry (runs before channels)
      pictures.js     experimental picture trials: drawings, probe scheduler, word status
      game-b.js       settings + boot (runs after channels)
    src/channels.txt  channel order; the channel number is its position here
    src/channels/<id>/
      style.css       scoped to #app.theme-<id> and the scene container
      layers.html     optional: full-screen layers inside #app (ocean bubbles)
      scene.html      the scene container, inside .scene
      channel.js      the channel's code, ending with registerChannel('<id>',{...})

## Adding a channel

    python3 new_channel.py robot "Robots"

That copies `src/channels/_template` (a working jar-filling channel) and adds the id to
`channels.txt`. Make it your own, then build and run the quick tests: they find the new
channel automatically and check every ending preview, switching and the guide.

`registerChannel` refuses a channel that is missing a required part, with an error naming it.
Required: `name, thumb, label, lead, win, soso, again, endings, reset, sync, reward,
pickEnding, finish`. Optional: `init, idle, music`. See the comment above `registerChannel`
in `game-a.js` for what each one does.

Conventions that keep channels independent:
- Show the scene only under `#app.theme-<id>`; hidden channels are `display:none`, so their
  CSS animations pause. Stop any requestAnimationFrame loop when `theme !== '<id>'`.
- Endings are the channel's own. During one, add `biting` to `#app` (hides the cards).
- Count scene taps with `logTap('thing')`; they appear in session data.
- Music: `music(){return playSong(MY_SONG)}`; speech ducks it automatically.
