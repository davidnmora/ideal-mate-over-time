import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TRAITS } from './data.ts';
import { parseScript } from './script.ts';
import { buildShows } from './shows.ts';
import { Show, spread, type View } from './show.svelte.ts';

beforeEach(() => void vi.stubGlobal('cancelAnimationFrame', () => {}));
afterEach(() => vi.unstubAllGlobals());

const shows = buildShows(['1-women', '2-men', '3-both'].map((n) => parseScript(readFileSync(`script/${n}.md`, 'utf8'), `script/${n}.md`)));
const read = (key: string) => shows.find((s) => s.key === key)!.steps;

/** Plays one move frame by frame, calling `each` on every view along the way. */
function play(show: Show, by: 1 | -1, each: (view: View) => void) {
  let now = 0;
  let frame: ((t: number) => void) | null = null;
  vi.stubGlobal('performance', { now: () => now });
  vi.stubGlobal('requestAnimationFrame', (f: (t: number) => void) => ((frame = f), 1));
  vi.stubGlobal('cancelAnimationFrame', () => (frame = null));
  show.move(by);
  while (show.moving) {
    now += 16;
    frame!(now);
    each(show.view);
  }
}

it.each(['1', '2', '3', 'full'])('never shows a line past where its step starts, when show %s goes back in time', (name) => {
  const steps = read(name);
  let rewinds = 0;
  for (let i = 1; i < steps.length; i++) {
    const [before, after] = [steps[i - 1], steps[i]];
    if (after.playTo >= before.playTo) continue;
    const fresh = TRAITS.flatMap((t, k) => (after.focus.includes(t.name) && !before.focus.includes(t.name) ? [k] : []));
    const compared = TRAITS.flatMap((t, k) => (after.compare.includes(t.name) && !before.compare.includes(t.name) ? [k] : []));
    rewinds++;
    const show = new Show(steps, i - 1);
    play(show, 1, (view) => {
      expect([before.playTo, after.playTo]).toContain(view.year);
      if (view.year <= after.playTo) return;
      for (const k of fresh) expect(view.focus[k]).toBe(0);
      for (const k of compared) expect(view.compare[k]).toBe(0);
    });
    for (const k of fresh) expect(show.view.focus[k]).toBe(1);
  }
  expect(rewinds).toBeGreaterThan(0);
});

it.each(['1', '2', '3', 'full'])('changes gender by gliding the lines, or while they are faded out, both ways, in show %s', (key) => {
  const steps = read(key);
  for (let i = 1; i < steps.length; i++) {
    if (steps[i].who === steps[i - 1].who) continue;
    for (const [start, by] of [[i - 1, 1], [i, -1]] as const) {
      const show = new Show(steps, start);
      let { men } = show.view;
      play(show, by, (view) => {
        if (Math.abs(view.men - men) > 0.05) expect(view.lines).toBeLessThan(0.05);
        men = view.men;
      });
      expect(men).toBe(steps[start + by].who === 'men' ? 1 : 0);
    }
  }
});

it('spreads labels a row apart, inside the chart, keeping their order', () => {
  expect(spread([5, 5])).toEqual([4.5, 5.5]);
  expect(spread([1, 1, 4])).toEqual([1, 2, 4]);
  expect(spread([18, 18, 17])).toEqual([17, 18, 16]);
  expect(spread([3, 9, 4])).toEqual([3, 9, 4]);
});
