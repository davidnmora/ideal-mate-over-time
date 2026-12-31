# Progress

## Done
- **Phase 1** (2026-12-30): repo, Pages, data, script reader, guess line, two hook pictures, and video 1 (women) from start to end.
- **Phase 2** (2026-12-30): `compare`, `spotlight`, the gender flash, keys 1-3 to switch video, and scripts for videos 2 (men) and 3 (both).

## Next
- David: read the scripts for videos 2 and 3 aloud, and check all three on the projector: text sizes, how visible the grey and paler lines are, timing.
- **Phase 3**: notes window with timer, full show of all three, start page, polish.

## Decisions
- `takeaway` and `seconds` belong to one step; every other setting carries over.
- `src/lib/show.svelte.ts` holds the chart as plain numbers (`View`) and glides between them, so any step can animate to any other, backwards too. A gender switch swaps everything while the full-screen flash covers the chart, then plays forward once it clears.
- Going back in time never rewinds visibly (it gave away the endings): the lines fade out and return at the earlier year. Only the back key rewinds, over a move just seen. No opening shows the full chart, either.
- Two labels can overlap for a moment as their lines cross mid-animation. Once a step has settled, `spread` in `show.svelte.ts` keeps labels a row apart (men's data has ties, and two genders can share a rank).
- A step at 1939 needs at least one trait in `focus`: the lines have no length yet, so the chart looks blank. A test checks this.
- `compare` lists traits, which must be in `focus`; a comparison carried over ends when its trait leaves the focus. After a comparison, a step with `focus: all` needs `compare: none`.
