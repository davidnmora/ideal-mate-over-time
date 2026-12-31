import { expect, it } from 'vitest';
import { parseScript } from './script.ts';
import { buildShows, paragraphs, readPlace } from './shows.ts';

const shows = buildShows([
  parseScript('# One\n## A\n\nHi.\n\nVideo only: Bye.', 'a.md'),
  parseScript('# Two\n## B\n- play to: 1967\n- full show: skip\n\nHi again.\n## C\n\nSo.\n\nFull show only: The\nend.', 'b.md'),
]);

it('plays everything as one show, without the skipped steps or the words for single videos', () => {
  expect(shows.map((s) => s.key)).toEqual(['1', '2', 'full']);
  expect(shows[2].steps.map((s) => [s.part, s.heading, s.prose])).toEqual([['One', 'A', 'Hi.'], ['Two', 'C', 'So.\n\nThe\nend.']]);
  expect(shows[0].steps[0].prose).toBe('Hi.\n\nBye.');
  expect(shows[1].steps.map((s) => s.prose)).toEqual(['Hi again.', 'So.']);
  // What a skipped step set still carries over.
  expect(shows[2].steps[1].playTo).toBe(1967);
});

it('reads the place from the address', () => {
  expect(readPlace('#full/2', shows)).toEqual({ key: 'full', index: 1 });
  expect(readPlace('#1/99', shows)).toEqual({ key: '1', index: 0 });
  expect(readPlace('#1', shows)).toEqual({ key: '1', index: 0 });
  for (const hash of ['', '#', '#7/1']) expect(readPlace(hash, shows)).toBeNull();
});

it('reads bold and italic, joining wrapped lines', () => {
  expect(paragraphs('Say **this\nnow**, *ok*?\n\nBye')).toEqual([
    [
      { text: 'Say ', bold: false, italic: false }, { text: 'this now', bold: true, italic: false },
      { text: ', ', bold: false, italic: false }, { text: 'ok', bold: false, italic: true }, { text: '?', bold: false, italic: false },
    ],
    [{ text: 'Bye', bold: false, italic: false }],
  ]);
});
