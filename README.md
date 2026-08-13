# The GorbMunk Papers

Forty comic strips, five pages each, about Mirklert (protagonist), Brynolf
(helper), GorbMunk (antagonist) and Halvard, a language model who finds the
humans exhausting. Served at
[comics.haak.tech](https://comics.haak.tech).

## What's in here

`index.html` is the whole site. One file, no build step, no dependencies, no
external requests — everything is generated in the browser at load time:

- **Artwork** — the characters, poses, expressions and scene backgrounds are
  drawn as SVG from a parametric character model. There are no image files.
- **Movement** — figures bob on their own clocks, blink on separate timers,
  and lean in while they are the one speaking. GorbMunk sways. Halvard hovers.
  All of it stops under `prefers-reduced-motion`.
- **Soundtrack** — "Gorbmunk Overworld" is synthesised with the Web Audio API.
  D Dorian, 104bpm, over a pizzicato ostinato: seven sections of eight bars,
  ~2:09 per cycle. Two trumpets carry the main theme in parallel thirds, with
  a fanfare on each entry; section four drops to Phrygian b2 for GorbMunk's
  mischief motif, a chromatic staccato figure that never resolves. Chords,
  sections and the horn theme are fixed; countermelody, arpeggios, ornaments
  and fills are generated fresh on every pass.
- **Narration** — every line plays from a generated clip in `audio/` when one
  exists, and falls back to the browser's own speech synthesis when it does
  not, so the page reads aloud either way. See "Voices" below.
- **Shuffle** — the reading order is randomised on every visit, so the deck
  never opens the same way twice.
- **Deep links** — every strip has a stable slug derived from its title:
  `#the-rewrite` opens that strip, `#the-rewrite/4` opens page four of it, and
  a linked strip is dealt to the top of the shuffle. The address bar follows
  the narrator, so you can copy a link to wherever you paused. "Copy link" in
  each strip header puts the URL on the clipboard.

## Controls

| Control | Keyboard | Does |
| --- | --- | --- |
| Play / pause | <kbd>Space</kbd> | Reads the story aloud and advances pages on its own |
| Previous / next | <kbd>←</kbd> / <kbd>→</kbd> | Jump a page, mid-sentence is fine |
| Stop | <kbd>Esc</kbd> | Ends narration, leaves the page where it is |
| Speed | — | Cycles 1x, 1.25x, 1.5x, 0.8x |
| Click a page | — | Moves the playhead to that page |
| Music note | — | Toggles the soundtrack; slider sets its volume |

Music ducks to 30% while a character is speaking.

## Browser notes

- Autoplay of the soundtrack is blocked on a cold visit in every major
  browser. The page tries, and falls back to starting on the first click,
  scroll or keypress.
- Narration uses whatever voices the visitor's OS and browser provide. Where
  a platform offers only one voice, the characters stay distinguishable
  through pitch and rate. If a browser has no speech synthesis at all, the
  slideshow still advances on a timer and says so in the status line.

## Editing the comics

The strips live in a single `strips` array inside `index.html` — title,
logline, accent colour, and per-page cast, poses, expressions and dialogue.
Adding a page is one object in that array; the balloon layout, reading-order
numbering and narration order all follow from it automatically.

## Deploying

GitHub Pages serves `main` from the repository root. `CNAME` pins the custom
domain. Push to `main` and the site updates.

## Voices

Every spoken line has a generated clip in `audio/<page-id>-<line-index>.mp3`,
which is where the page looks. A line with no clip falls back to the browser's
own speech synthesis for that line alone, so a partial `audio/` directory still
reads the whole strip aloud.

388 of the 390 lines are voiced. The two that are not are bare ellipses — silent
beats in the comic, which have nothing to say.

| Part | Voice | Read |
| --- | --- | --- |
| Halvard | Daniel - Steady Broadcaster | flat, unhurried — the model does not emote |
| Mirklert | Brian - Deep, Resonant and Comforting | warm, mid-range, tired |
| Brynolf | Antonio - Youthful and Direct | young and eager, slightly rushed |
| GorbMunk | Branok - Evil & Villainous | ancient, deep, unbothered |
| Narrator | Alice - British Female | dry, captions only |

All five were rendered with Eleven Flash v2.5 at high stability. Stability
matters more than it looks: below about 0.7 the model starts swallowing
`<break>` tags, which is what the clips were split on.

### Regenerating

`tools/voices.mjs` does this through the ElevenLabs API, one request per line:

```sh
node tools/voices.mjs --dry                        # character count, no calls
ELEVENLABS_API_KEY=sk_... node tools/voices.mjs --list   # voices on the account
ELEVENLABS_API_KEY=sk_... node tools/voices.mjs          # generate
```

The key is read from the environment and is never written to disk. **Do not
commit it — this repository is public.**

The API path needs a paid plan: the free tier answers every voice with
`402 "Free users cannot use library voices via the API"`. The clips in this
repository were made instead through the web playground, which the free tier
does allow, by rendering each character's lines as one long take with
`<break time="2.0s" />` between them and cutting the take back apart on the
gaps. `tools/README-splitting.md` has that procedure.
