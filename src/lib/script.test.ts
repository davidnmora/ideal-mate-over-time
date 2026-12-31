import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { rankAt, TRAITS, YEARS } from './data.ts';
import { parseScript } from './script.ts';

const parse = (text: string) => parseScript(text, 'script/test.md');

describe('data', () => {
  it('has a rank for every survey, and no ties for women', () => {
    for (const t of TRAITS) expect([t.women.length, t.men.length]).toEqual([7, 7]);
    YEARS.forEach((_, i) => expect(new Set(TRAITS.map((t) => t.women[i])).size).toBe(18));
  });
  it('reads ranks between surveys off the straight line', () => {
    expect(rankAt([1, 3, 1, 1, 1, 1, 1], 1947.5)).toBe(2);
  });
});

describe('script', () => {
  it('carries settings over, but not the takeaway, seconds or skip', () => {
    const [a, b] = parse('# V\n## A\n- play to: 1967\n- focus: chastity\n- takeaway: Hi\n- seconds: 6\n- full show: skip\n\nSay **this**.\n## B\n\nMore').steps;
    expect(a).toMatchObject({ playTo: 1967, focus: ['Chastity'], takeaway: 'Hi', seconds: 6, skip: true, prose: 'Say **this**.' });
    expect(b).toMatchObject({ playTo: 1967, focus: ['Chastity'], takeaway: '', seconds: null, skip: false, prose: 'More' });
  });
  it('starts a guess where the real line is, whatever order the settings are in', () => {
    const [s] = parse('## A\n- guess: Family-Oriented, 2008 #17\n- play to: 1977').steps;
    expect(s.guess!.points).toEqual([{ year: 1977, rank: 10 }, { year: 2008, rank: 17 }]);
  });
  it('names the file, line and closest match', () => {
    expect(() => parse('## A\n- focus: Chastity, Good Loks')).toThrow('script/test.md:2: unknown trait "Good Loks". Did you mean "Good Looks"?');
    expect(() => parse('## A\n\n- focsu: Chastity')).toThrow('script/test.md:3: unknown setting "focsu". Did you mean "focus"?');
    expect(() => parse('## A\n- play to: 2020')).toThrow('from 1939 to 2008');
  });
  it('reads compare and spotlight', () => {
    const [a, b, c] = parse('## A\n- compare: Good Looks\n- focus: Chastity, Good Looks\n- spotlight: 1967-1977\n## B\n- focus: Chastity\n## C\n- spotlight: none').steps;
    expect(a).toMatchObject({ compare: ['Good Looks'], spotlight: { from: 1967, to: 1977 } });
    expect(b).toMatchObject({ compare: [], spotlight: { from: 1967, to: 1977 } });
    expect(c.spotlight).toBe(null);
    expect(() => parse('## A\n- focus: Chastity\n- compare: Health')).toThrow('script/test.md:3: "Health" is compared but not');
    expect(() => parse('## A\n- spotlight: 1977-1967')).toThrow('"spotlight" needs two years');
  });
  it('flashes only where who is written', () => {
    expect(parse('## A\n- who: men\n## B\n## C\n- who: men').steps.map((s) => s.flash)).toEqual([true, false, true]);
  });
  it.each(['1-women', '2-men', '3-both'])('reads %s', (name) => {
    const video = parseScript(readFileSync(`script/${name}.md`, 'utf8'), `script/${name}.md`);
    expect(video.title).toBeTruthy();
    expect(video.steps.every((s) => s.prose)).toBe(true);
    // In 1939 the lines have no length yet, so without a trait in play the chart looks empty.
    expect(video.steps.filter((s) => s.playTo === 1939 && !s.focus.length && s.pictures !== 'big').map((s) => s.heading)).toEqual([]);
  });
});
