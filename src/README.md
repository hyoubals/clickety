# Clickety: source

`index.html` at the top of the repo is **built**. Edit files in `src/`, then:

    python3 build.py                 # writes index.html
    python3 tests/smoke.py --quick   # endings, settings, channel button, guide, music (~1 min)
    python3 tests/smoke.py --channel dino   # also play full games starting on one channel
    python3 tests/smoke.py           # everything, including full games on every channel
    node --test tests/scoring.test.js        # scoring rules (instant)
    python3 tests/play_time.py garden        # poke a channel at random during play time (~2 min each)
    python3 tests/characterize.py            # session data unchanged? (~5 min)
    python3 tests/stale_timers.py            # a new game is safe from the last one's timers (~1 min)
    python3 tests/modes.py                   # every mode, each one withdrawn, and Counting (~5 min)
    python3 tests/channel_interface.py       # ocean friends, scene taps, dino note, ending previews (~1 min)

Run `characterize.py` and `stale_timers.py` before any change that could touch how sessions are scored or recorded.

## Formatting

The JavaScript in `src/` is formatted with Prettier (settings in `.prettierrc.json`):

    npx prettier@3 --write "src/**/*.js"

Run it before committing. It changes layout only, never what the code does.

## Layout

    src/core/         the game: trials, data, settings, audio, music engine, channel registry
      head.html, app-open.html, bar.html, overlays.html, close.html   page shell
      style.css       shared styles (bar, cards, overlays, settings, channel guide)
      game-a.js       engine + shared helpers + channel registry (runs before modes and channels)
      modes.js        the learning-mode registry: what a mode can do is listed at the top
      pictures.js     the photo library, word status and probes, shared by the photo modes
      art.js          small drawings any mode can use
      game-b.js       settings + boot (runs after channels)
      scoring.js      what a response counts as: correct, error, corrected, probes, early taps,
                      categories, probe passes and Known. No screen, sound or timers: the game
                      reports what happened and when, and shows the outcome scoring.js returns.
    src/vendor/qrcode.js   QR code maker for the Session data screen (Kazuhiko Arase, MIT)
    src/modes.txt     the learning modes, in Quick start order
    src/modes/<id>/
      mode.js         the mode, ending with registerMode('<id>',{...})
      style.css       optional
      overlay.html    optional: anything the mode puts on top of the scene (the Categories strip)
    src/channels.txt  channel order; the channel number is its position here
    src/channels/<id>/
      style.css       scoped to #app.theme-<id> and the scene container
      layers.html     optional: full-screen layers inside #app (ocean bubbles)
      scene.html      the scene container, inside .scene
      channel.js      the channel's code, ending with registerChannel('<id>',{...})

## Modes and channels

A **mode** is what is taught (Receptive ID, Counting ...). A **channel** is the scene it is played in
(Ocean, Train ...). They know nothing about each other, so every mode plays on every channel:

    mode       picks the trial: what is asked, the right answer, which cards, how they look
    core       runs it: cards, speech, timing, scoring, errors, stars, play time, session data
    channel    celebrates it

### Withdrawing a mode

Put a `#` in front of it in `src/modes.txt` and build. Its button, settings, styles and code are all left
out. A tablet that last used it asks for a mode on Quick start; saved sessions stay as they are.
Remove the `#` to bring it back. Changing the order of the lines changes the order on Quick start.

### Adding a mode

    python3 new_mode.py letters "Letter names"

That copies `src/modes/_template` (a working mode) and adds it to `modes.txt`. A mode needs a `name`,
`label`, `blurb`, `types` and `trial()`, which returns the next trial: `{type, word, text, pool}`. The
core does the rest: it draws the cards from `pool`, never puts the right one in the same place more
than 3 times in a row, says `text`, scores the first answer, and writes the session data. `options`
gives a mode its own settings: they appear on Quick start and in All settings by themselves.
Everything else a mode can do is optional and listed at the top of `src/core/modes.js`.
`src/modes/words` is the smallest example, `count` shows pictures above the cards and teaches after
an error, and `cat` replaces the cards altogether.

Unlike a channel, a mode is part of the engine and may use `G` and `S`. No file outside
`src/modes/<id>/` should mention a particular mode, apart from `words`, which stands in when nothing
is chosen (if it is withdrawn, the first mode does).

### Counting: adding a thing to count

Add a line to `COUNT_THINGS` in `src/modes/count/mode.js`: one, several, drawing.

## Adding a channel

    python3 new_channel.py robot "Robots"

That copies `src/channels/_template` (a working jar-filling channel) and adds the id to
`channels.txt`. Make it your own, then build and run the quick tests: they find the new
channel automatically and check every ending preview, switching and the guide.

`registerChannel` refuses a channel that is missing a required part, with an error naming it.
Required: `name, thumb, label, lead, win, soso, again, endings, reset, sync, reward,
pickEnding, finish`. Optional: `init, idle, music, newGame`. See the comment above `registerChannel`
in `game-a.js` for what each one does.

A channel learns about the game only through `GAME` (in game-a.js), never through the
game's internal state `G`; `build.py` refuses a channel that uses `G`.

    GAME.playing()          a game has started
    GAME.good()             first-try correct answers so far (0 with no game)
    GAME.goal(fallback)     correct answers needed to win (fallback with no game)
    GAME.progress()         0..1 toward the goal
    GAME.lastWasCorrect()   the current trial was right on the first try
    GAME.trialNumber()      changes when a new trial starts (-1 with no game)
    GAME.trialKey()         changes per game and per answer recorded (null with no game)
    GAME.playTime()         the field is open between trials
    GAME.note(k, v)         a note about this game; GAME.noted(k) reads it back
    logTap('thing')         count a tap on a scene object (session data)

Per-game state belongs to the channel: set it up in `newGame()`, which runs as each game
starts, before its first trial.

The core puts a gold star on the token board the moment the answer is right; nothing travels from the cards to
the scene. Start your scene's reaction with `whenCardsClear(fn)`, once the cards are out of the way.

The next trial starts 2.7 s after `reward(tile)`. A reward that needs longer can say so: return
its length in ms, or a promise that settles when it's done (Train does this: the next trial waits
until the train is at the next stop). The game gives up waiting on a promise after 20 s.

Conventions that keep channels independent:
- Show the scene only under `#app.theme-<id>`; hidden channels are `display:none`, so their
  CSS animations pause. Stop any requestAnimationFrame loop when `theme !== '<id>'`.
- Endings are the channel's own. During one, add `biting` to `#app` (hides the cards).
- Count scene taps with `logTap('thing')`; they appear in session data.
- A timer that moves the game on (next trial, end screen) must check it still belongs to the
  same game and trial: `const g0=G;setTimeout(()=>{if(G===g0&&G.cur===c){...}},ms)`.
- Music: `music(){return playSong(MY_SONG)}`; speech ducks it automatically.

## Scripts loaded by name

`scoring.js` and `qrcode.js` are loaded with `<script src>` tags (in overlays.html and close.html).
`build.py` puts them inline in the single-file build and writes them beside index.html in the
split build (`--split`), which is what the Claude artifact and the website use. A new one goes
in `LOCAL_SCRIPTS` in build.py.

## Tests of session data

- `tests/scoring.test.js`: unit tests for every rule in scoring.js, response times to the millisecond.
- `tests/characterize.py`: plays seven scripted sessions in the real page (fake clock, fake speech,
  seeded random order) and checks the saved session text and word statuses against
  `tests/reference.json`, recorded from the app before scoring.js was split out. Response times may
  differ by 0.1 s (rounding plus browser timing jitter); everything else must match exactly. Use
  `--record` only when a change is meant to alter session data, and say so in the commit.
