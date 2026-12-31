import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { TRAITS } from './data.ts';
import { parseScript } from './script.ts';
import { Show } from './show.svelte.ts';

afterEach(() => vi.unstubAllGlobals());

it('never shows a line past where its step starts, when the chart goes back in time', () => {
  let now = 0;
  let frame: ((t: number) => void) | null = null;
  vi.stubGlobal('performance', { now: () => now });
  vi.stubGlobal('requestAnimationFrame', (f: (t: number) => void) => ((frame = f), 1));
  vi.stubGlobal('cancelAnimationFrame', () => (frame = null));

  const { steps } = parseScript(readFileSync('script/1-women.md', 'utf8'), 'script/1-women.md');
  let rewinds = 0;
  for (let i = 1; i < steps.length; i++) {
    const [before, after] = [steps[i - 1], steps[i]];
    if (after.playTo >= before.playTo) continue;
    const fresh = TRAITS.flatMap((t, k) => (after.focus.includes(t.name) && !before.focus.includes(t.name) ? [k] : []));
    rewinds++;
    const show = new Show(steps, i - 1);
    show.move(1);
    while (show.moving) {
      now += 16;
      frame!(now);
      expect([before.playTo, after.playTo]).toContain(show.view.year);
      if (show.view.year > after.playTo) for (const k of fresh) expect(show.view.focus[k]).toBe(0);
    }
    for (const k of fresh) expect(show.view.focus[k]).toBe(1);
  }
  expect(rewinds).toBeGreaterThan(0);
});
