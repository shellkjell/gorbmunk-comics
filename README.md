# The GorbMunk Papers

Ten comic strips, five pages each, about Mirklert (protagonist), Brynolf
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
  D Dorian, 92bpm, over a pizzicato ostinato: six sections of eight bars,
  ~2:05 per cycle. Section four drops to Phrygian b2 for GorbMunk's mischief
  motif, a chromatic staccato figure that never resolves. Chords and structure
  are fixed; melody, arpeggios, ornaments and drum fills are generated fresh
  on every pass, so it never repeats exactly.
- **Narration** — the browser's own speech synthesis reads the strips aloud,
  one voice per character. No API key, no per-word cost.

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
