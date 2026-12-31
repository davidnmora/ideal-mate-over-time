# Progress

## Done
- **Phase 1** (2026-12-30): repo, Pages, data, script reader, guess line, two hook pictures, and video 1 (women) from start to end.

## Next
- Check video 1 on the projector: text sizes, how visible the grey lines are, timing.
- **Phase 2**: `compare`, `spotlight` and the gender flash; scripts for videos 2 (men) and 3 (both).
- **Phase 3**: notes window with timer, full show of all three, start page, polish.

## Decisions
- `takeaway` and `seconds` belong to one step; every other setting carries over.
- `src/lib/show.svelte.ts` holds the chart as plain numbers (`View`) and glides between them, so any step can animate to any other, backwards too. `men` is already one of them (0 to 1), so a gender switch can morph the lines.
- Going back in time never rewinds visibly (it gave away the endings): the lines fade out and return at the earlier year. Only the back key rewinds, over a move just seen. No opening shows the full chart, either.
- Two labels can overlap for a moment as their lines cross mid-animation. They never do at a survey year for women; men's data has a few ties to handle in phase 2.
- `compare` and `spotlight` are rejected as unknown settings until phase 2 adds them.
