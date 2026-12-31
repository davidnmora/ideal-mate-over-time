import { TRAITS } from './data.ts';
import type { Guess, Step } from './script.ts';

/** Everything the stage draws, as numbers that can glide from one step to the next. */
export interface View {
  year: number;
  men: number;
  /** Opacity of all the lines together. */
  lines: number;
  /** 0 = faint grey, 1 = in play; one per trait. */
  focus: number[];
  picsShown: number;
  picsBig: number;
  /** How much of the guess line is drawn, and how visible it is. */
  guessDrawn: number;
  guessShown: number;
}

function viewOf(step: Step): View {
  return {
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

const FADE = 0.7;
const FLIGHT = 1.4;
const BACK_LIMIT = 1.6;
const CUT = 1.2;

/**
 * True when the lines should fade out and come back at the earlier year, instead of visibly rewinding: new traits would
 * give away how their lines end. Stepping back over a move just seen still rewinds.
 */
function cutsBack(from: Step, to: Step, back: boolean): boolean {
  return to.playTo < from.playTo && (!back || to.focus.some((t) => !from.focus.includes(t)));
}

function secondsFor(from: Step, to: Step, back: boolean): number {
  const years = Math.abs(from.playTo - to.playTo);
  if (cutsBack(from, to, back)) return Math.max(CUT, from.pictures !== to.pictures ? FLIGHT : 0);
  let s = to.seconds ?? 0;
  if (!to.seconds || back) {
    s = Math.max(
      FADE,
      years && 1 + years / 11,
      from.pictures !== to.pictures ? FLIGHT : 0,
      to.guess && !sameGuess(from.guess, to.guess) ? 2 : 0,
    );
  }
  return back ? Math.min(s, BACK_LIMIT) : s;
}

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
        men: mix(from.men, to.men, fly),
        focus: cut ? (swapped ? to.focus : from.focus) : from.focus.map((f, i) => mix(f, to.focus[i], fade)),
        picsShown: mix(from.picsShown, to.picsShown, fade),
        picsBig: mix(from.picsBig, to.picsBig, fly),
        guessDrawn: mix(guessFrom, guessTo, play),
        guessShown: mix(newGuess ? 1 : from.guessShown, to.guessShown, fade),
      };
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
