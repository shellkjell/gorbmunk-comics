# Cutting a batched render back into per-line clips

The ElevenLabs API refuses every voice on the free tier, but the web playground
does not. The playground bills the same credits and takes up to 5,000 characters
per generation, so the cheap way to voice 390 lines is to render them in takes
of about 25 and cut each take apart afterwards.

## Rendering

One take per character, so the voice only has to be chosen five times. Join the
lines with a break tag:

    line one <break time="2.0s" /> line two <break time="2.0s" /> line three

Set **stability to about 0.8**. This is the part that is easy to get wrong:
below roughly 0.7 the model starts ignoring break tags, and a take with two
missing gaps cannot be cut correctly. Speed and similarity are free to vary per
character.

Two kinds of line do not survive a batch and are better left out:

- lines with no letters in them (a bare `...`), which render as silence and
  merge their two surrounding gaps into one;
- the occasional line the model swallows anyway, which comes out near-silent.
  `split.mjs` cannot see this, so check the durations it reports.

## Cutting

    node tools/split.mjs <take.mp3> audio/ first.mp3 second.mp3 third.mp3

The cut points are the N-1 **longest** silences, not every silence over some
threshold — a pause inside a line is always shorter than a 2-second break, so
ranking them means a dramatic pause never costs a segment. If the take has
fewer gaps than it needs, the script fails rather than guessing.

Each piece is then trimmed of its leading and trailing silence. Cutting and
trimming are two ffmpeg passes on purpose: `-ss`/`-to` are output options and
are applied after the filtergraph, so doing both in one command silently skips
the trim.

## Checking

A clip should run roughly 0.05-0.07 seconds per character of its line. Anything
under about a third of that was swallowed by the model; delete it and let the
page fall back to speech synthesis, or re-render that line on its own.
