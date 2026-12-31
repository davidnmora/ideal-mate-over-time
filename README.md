# The ideal mate over time

How women and men ranked 18 traits in a romantic partner, 1939 to 2008: an animated chart to narrate beside.
Live at https://davidnmora.github.io/ideal-mate-over-time/

## Keys

| | |
|---|---|
| Click, → ↓, space, enter, Page Down | next step (or finish the animation that's running) |
| ← ↑, backspace, Page Up | back |
| 1, 2, 3 | start that video |
| S | keep the right side clear, the left side, or neither |
| F | full screen |

The address remembers the step: `#1/9` is video 1, step 9.

## Editing the script

One Markdown file per video in `script/`. Each `##` heading is one click. The settings under it say what the chart shows;
the rest is what you say. Saving a file updates the page while `npm run dev` runs, and pushing or editing on github.com
redeploys the site.

    ## Chastity crashes
    - play to: 1967
    - focus: Chastity, Good Looks
    - seconds: 6

    Watch how the importance of **Chastity** comes crashing down...

| Setting | |
|---|---|
| `who` | `women` or `men`. Writing it flashes the gender full-screen, even if it hasn't changed |
| `play to` | a year from 1939 to 2008 |
| `focus` | the traits in play, `all`, or `none` |
| `compare` | traits from `focus` that also show the other gender's line, paler, with the gap shaded; or `none` |
| `spotlight` | a span of years to pick out, like `1967-1977`, or `none` |
| `guess` | a dotted "what you might expect" line from the current point, like `Chastity, 1967 #9, 2008 #4`, or `none` |
| `pictures` | `big` (opening card), `tips` (on the ends of the lines) or `off` |
| `title` | the line at the top, or `none` |
| `takeaway` | replaces the title, for this step only |
| `seconds` | how long this step's animation takes; left out, it depends on how far the chart moves |

Anything you leave out carries over from the step before, except `takeaway` and `seconds`. A misspelled name stops the
build and tells you the file, line and closest match.

## Running it

    npm install
    npm run dev

`npm test`, `npm run check` and `npm run build` are what the deploy runs.

## Sources

Ranks: Appendix B of [Measuring Mate Preferences: A Replication and Extension](https://www.researchgate.net/publication/275010298_Measuring_Mate_Preferences_A_Replication_and_Extension).
Chastity belt art: CrichyRulz on DeviantArt. Chris Hemsworth photo: GQ.
