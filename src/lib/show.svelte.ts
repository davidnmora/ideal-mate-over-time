import { FIRST_YEAR, LAST_YEAR, rankAt, TRAIT_COUNT, TRAITS } from './data.ts';
import type { Guess, Step } from './script.ts';

/** Everything the stage draws, as numbers that can glide from one step to the next. */
export interface View {
  year: number;
  men: number;
  /** Opacity of all the lines together. */
  lines: number;
  /** 0 = faint grey, 1 = in play; one per trait. */
  focus: number[];
  /** How far the other gender's line has split off; one per trait. */
  compare: number[];
  /** Rows to shift each label by, so none sit on top of each other once the chart is still. */
  nudge: number[];
  otherNudge: number[];
  spotShown: number;
  spotFrom: number;
  spotTo: number;
  /** How far the full-screen gender flash covers the chart. */
  flash: number;
  picsShown: number;
  picsBig: number;
  /** How much of the guess line is drawn, and how visible it is. */
  guessDrawn: number;
  guessShown: number;
}

/** Moves labels that are less than a row apart just far enough, keeping their order. */
export function spread(ranks: number[]): number[] {
  const order = ranks.map((_, i) => i).sort((a, b) => ranks[a] - ranks[b] || a - b);
  let groups: { items: number[]; top: number }[] = [];
  for (const i of order) {
    let group = { items: [i], top: ranks[i] };
    for (let last = groups.at(-1); last && last.top + last.items.length > group.top + 1e-6; last = groups.at(-1)) {
      groups.pop();
      const items = [...last.items, ...group.items];
      const middle = items.reduce((sum, k) => sum + ranks[k], 0) / items.length;
      group = { items, top: Math.max(1, Math.min(TRAIT_COUNT + 1 - items.length, middle - (items.length - 1) / 2)) };
    }
    groups.push(group);
  }
  const out = [...ranks];
  for (const { items, top } of groups) items.forEach((i, k) => (out[i] = top + k));
  return out;
}

function nudges(step: Step): Pick<View, 'nudge' | 'otherNudge'> {
  const other = step.who === 'men' ? 'women' : 'men';
  const labels = TRAITS.flatMap((t, i) => [
    ...(step.focus.includes(t.name) ? [{ i, key: 'nudge' as const, rank: rankAt(t[step.who], step.playTo) }] : []),
    ...(step.compare.includes(t.name) ? [{ i, key: 'otherNudge' as const, rank: rankAt(t[other], step.playTo) }] : []),
  ]);
  const out = { nudge: TRAITS.map(() => 0), otherNudge: TRAITS.map(() => 0) };
  spread(labels.map((l) => l.rank)).forEach((rank, k) => (out[labels[k].key][labels[k].i] = rank - labels[k].rank));
  return out;
}

function viewOf(step: Step): View {
  return {
    ...nudges(step),
    compare: TRAITS.map((t) => (step.compare.includes(t.name) ? 1 : 0)),
    spotShown: step.spotlight ? 1 : 0,
    // With no spotlight the span is the whole chart, so one closes in from the edges.
    spotFrom: step.spotlight?.from ?? FIRST_YEAR,
    spotTo: step.spotlight?.to ?? LAST_YEAR,
    flash: 0,
    year: step.playTo,
    men: step.who === 'men' ? 1 : 0,
    lines: 1,
    focus: TRAITS.map((t) => (step.focus.includes(t.name) ? 1 : 0)),
    picsShown: step.pictures === 'off' ? 0 : 1,
    picsBig: step.pictures === 'big' ? 1 : 0,
    guessDrawn: step.guess ? 1 : 0,
    guessShown: step.guess ? 1 : 0,
  };
}

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixAll = (a: number[], b: number[], t: number) => a.map((v, i) => mix(v, b[i], t));

const FADE = 0.7;
const FLIGHT = 1.4;
const BACK_LIMIT = 1.6;
const CUT = 1.2;
// The flash covers the chart, everything swaps behind it, and it clears.
const FLASH_IN = 0.25;
const FLASH_SWAP = 0.4;
const FLASH_HOLD = 0.85;
const FLASH = 1.25;

/** Going back, only a real change of gender flashes. */
const flashes = (from: Step, to: Step, back: boolean) => from.who !== to.who || (to.flash && !back);

/**
 * True when the lines should fade out and come back at the earlier year, instead of visibly rewinding: new traits would
 * give away how their lines end. Stepping back over a move just seen still rewinds.
 */
function cutsBack(from: Step, to: Step, back: boolean): boolean {
  const isNew = (key: 'focus' | 'compare') => to[key].some((t) => !from[key].includes(t));
  return to.playTo < from.playTo && (!back || isNew('focus') || isNew('compare'));
}

function secondsFor(from: Step, to: Step, back: boolean): number {
  if (flashes(from, to, back)) return FLASH + (to.playTo > from.playTo ? glideSeconds(from, to, back) : 0);
  return glideSeconds(from, to, back);
}

function glideSeconds(from: Step, to: Step, back: boolean): number {
  const years = Math.abs(from.playTo - to.playTo);
  if (cutsBack(from, to, back)) return Math.max(CUT, from.pictures !== to.pictures ? FLIGHT : 0);
  let s = to.seconds ?? 0;
  if (!to.seconds || back) {
    s = Math.max(
      FADE,
      years && 1 + years / 11,
      from.pictures !== to.pictures ? FLIGHT : 0,
      JSON.stringify(from.compare) !== JSON.stringify(to.compare) || JSON.stringify(from.spotlight) !== JSON.stringify(to.spotlight) ? FLIGHT : 0,
      to.guess && !sameGuess(from.guess, to.guess) ? 2 : 0,
    );
  }
  return back ? Math.min(s, BACK_LIMIT) : s;
}

/** The parts of a view that change in one go during a cut. */
const still = ({ compare, nudge, otherNudge, spotShown, spotFrom, spotTo }: View) =>
  ({ compare, nudge, otherNudge, spotShown, spotFrom, spotTo });

const sameGuess = (a: Guess | null, b: Guess | null) => JSON.stringify(a) === JSON.stringify(b);

export class Show {
  steps: Step[];
  index = $state(0);
  view: View = $state.raw()!;
  /** Kept while an old guess fades out. */
  guess: Guess | null = $state.raw(null);
  moving = $state(false);

  #frame = 0;

  constructor(steps: Step[], index = 0) {
    this.steps = steps;
    this.index = Math.min(Math.max(0, index), steps.length - 1);
    this.#settle();
  }

  get step(): Step {
    return this.steps[this.index];
  }

  /** A press mid-animation finishes it; otherwise it moves on. */
  move(by: 1 | -1) {
    if (this.moving) return this.#settle();
    this.go(this.index + by);
  }

  go(index: number) {
    if (index < 0 || index >= this.steps.length || index === this.index) return;
    cancelAnimationFrame(this.#frame);
    const before = this.step;
    const back = index < this.index;
    this.index = index;
    const after = this.step;
    const from = this.view;
    const to = viewOf(after);
    const total = secondsFor(before, after, back);

    if (flashes(before, after, back)) return this.#flash(from, to, total);

    const newGuess = after.guess !== null && !sameGuess(before.guess, after.guess);
    if (newGuess) this.guess = after.guess;
    const guessFrom = newGuess ? 0 : from.guessDrawn;
    // A guess that is leaving fades as it stands; it doesn't rewind.
    const guessTo = after.guess ? 1 : from.guessDrawn;

    const cut = cutsBack(before, after, back);

    this.moving = true;
    const start = performance.now();
    const tick = (now: number) => {
      const s = (now - start) / 1000;
      if (s >= total) return this.#settle();
      const play = ease(clamp(s / total));
      const fade = ease(clamp(s / Math.min(FADE, total)));
      // In a cut, everything about the lines changes at the midpoint, while they can't be seen.
      const swapped = s >= total / 2;
      const fly = ease(clamp(s / Math.min(FLIGHT, total)));
      this.view = {
        year: cut ? (swapped ? to.year : from.year) : mix(from.year, to.year, play),
        lines: cut ? Math.abs(1 - 2 * play) : mix(from.lines, 1, fade),
        men: to.men,
        focus: cut ? (swapped ? to.focus : from.focus) : mixAll(from.focus, to.focus, fade),
        ...(cut ? still(swapped ? to : from) : {
          compare: mixAll(from.compare, to.compare, fly),
          nudge: mixAll(from.nudge, to.nudge, play),
          otherNudge: mixAll(from.otherNudge, to.otherNudge, play),
          spotShown: mix(from.spotShown, to.spotShown, fly),
          spotFrom: mix(from.spotFrom, to.spotFrom, fly),
          spotTo: mix(from.spotTo, to.spotTo, fly),
        }),
        flash: 0,
        picsShown: mix(from.picsShown, to.picsShown, fade),
        picsBig: mix(from.picsBig, to.picsBig, fly),
        guessDrawn: mix(guessFrom, guessTo, play),
        guessShown: mix(newGuess ? 1 : from.guessShown, to.guessShown, fade),
      };
      this.#frame = requestAnimationFrame(tick);
    };
    this.#frame = requestAnimationFrame(tick);
  }

  #flash(from: View, to: View, total: number) {
    this.moving = true;
    const start = performance.now();
    const tick = (now: number) => {
      const s = (now - start) / 1000;
      if (s >= total) return this.#settle();
      const flash = s < FLASH_HOLD ? ease(clamp(s / FLASH_IN)) : 1 - ease(clamp((s - FLASH_HOLD) / (FLASH - FLASH_HOLD)));
      if (s < FLASH_SWAP) {
        this.view = { ...from, flash };
      } else {
        this.guess = this.step.guess;
        // Playing forward waits until the flash has cleared; going back in time happens behind it.
        const play = to.year > from.year ? ease(clamp((s - FLASH) / (total - FLASH))) : 1;
        this.view = { ...to, flash, year: mix(from.year, to.year, play) };
      }
      this.#frame = requestAnimationFrame(tick);
    };
    this.#frame = requestAnimationFrame(tick);
  }

  #settle() {
    cancelAnimationFrame(this.#frame);
    this.view = viewOf(this.step);
    this.guess = this.step.guess;
    this.moving = false;
  }
}
