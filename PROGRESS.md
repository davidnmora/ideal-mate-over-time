# Progress

## Done
- **Phase 1** (2026-12-30): repo, Pages, data, script reader, guess line, two hook pictures, and video 1 (women) from start to end.
- **Phase 2** (2026-12-30): `compare`, `spotlight`, the gender flash, keys 1-3 to switch video, and scripts for videos 2 (men) and 3 (both).
- **Phase 3** (2026-12-30): start page, notes window with clock, full show (`full show: skip`, `Video only:`, `Full show only:`), screen kept awake, switching video no longer leaves full screen.

## Next
- David: read all three scripts aloud beside the notes window.
- Maybe later: a green-screen background, icons on the other line tips.

## Decisions
- `takeaway`, `seconds` and `full show` belong to one step; every other setting carries over.
- `src/lib/show.svelte.ts` holds the chart as plain numbers (`View`) and glides between them, so any step can animate to any other, backwards too. A gender switch glides the lines to the other gender's ranks.
- Going back in time never rewinds visibly (it gave away the endings): the lines fade out and return at the earlier year. Only the back key rewinds, over a move just seen. No opening shows the full chart, either.
- Two labels can overlap for a moment as their lines cross mid-animation. Once a step has settled, `spread` in `show.svelte.ts` keeps labels a row apart (men's data has ties, and two genders can share a rank).
- A step at 1939 needs at least one trait in `focus`: the lines have no length yet, so the chart looks blank. A test checks this.
- `compare` lists traits, which must be in `focus`; a comparison carried over ends when its trait leaves the focus. After a comparison, a step with `focus: all` needs `compare: none`.
- A skipped step still passes its settings on, so the steps after it look the same in the full show and in the video.
- The stage and its notes window talk over a `BroadcastChannel` named after the stage's tab, so two open tabs don't drive each other.
- The start page shows no chart, since it would give away how the lines end.
- Object permanence is a priority: the chart stays visible, and things move or fade rather than being covered. The full-screen gender flash was removed for this (2026-12-30).
