import { FIRST_YEAR, LAST_YEAR, rankAt, TRAITS, TRAIT_COUNT, type Gender } from './data.ts';

export interface Guess {
  trait: string;
  /** The first point is where the real line stood when the guess was made. */
  points: { year: number; rank: number }[];
}

export type Pictures = 'off' | 'big' | 'tips';

export interface Step {
  heading: string;
  who: Gender;
  /** `who` was written on this step, so arriving here flashes the gender, even if it hasn't changed. */
  flash: boolean;
  playTo: number;
  focus: string[];
  /** Traits that also show the other gender's line. Always some of `focus`. */
  compare: string[];
  spotlight: { from: number; to: number } | null;
  pictures: Pictures;
  guess: Guess | null;
  title: string;
  takeaway: string;
  /** Null means: work it out from how far the chart moves. */
  seconds: number | null;
  /** Left out when all the videos play as one show. */
  skip: boolean;
  /** What you say, as Markdown. */
  prose: string;
}

export interface Video {
  title: string;
  steps: Step[];
}

export class ScriptError extends Error {
  line: number;
  constructor(file: string, line: number, message: string) {
    super(`${file}:${line}: ${message}`);
    this.line = line;
  }
}

const SETTINGS = ['who', 'play to', 'focus', 'compare', 'spotlight', 'guess', 'pictures', 'title', 'takeaway', 'seconds', 'full show'];

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/** Finds a name regardless of capitals, or throws naming the closest one. */
function pick(value: string, options: readonly string[], kind: string, fail: (m: string) => never): string {
  const wanted = value.trim().toLowerCase();
  const hit = options.find((o) => o.toLowerCase() === wanted);
  if (hit) return hit;
  const closest = [...options].sort((a, b) => distance(wanted, a.toLowerCase()) - distance(wanted, b.toLowerCase()))[0];
  return fail(`unknown ${kind} "${value.trim()}". Did you mean "${closest}"?`);
}

const TRAIT_NAMES = TRAITS.map((t) => t.name);
const isNone = (v: string) => /^(none|off)?$/i.test(v);

function pickTraits(value: string, fail: (m: string) => never): string[] {
  if (isNone(value)) return [];
  if (value.toLowerCase() === 'all') return [...TRAIT_NAMES];
  return value.split(',').map((t) => pick(t, TRAIT_NAMES, 'trait', fail));
}

export function parseScript(text: string, file: string): Video {
  const steps: Step[] = [];
  let title = '';
  let step: Step | null = null;
  let guessLine: { value: string; line: number } | null = null;
  let compareLine: number | null = null;
  let inSettings = false;
  let inComment = false;

  const finishStep = () => {
    if (!step) return;
    step.prose = step.prose.trim();
    // Read last, because a guess starts from this step's gender and year.
    if (guessLine) step.guess = parseGuess(guessLine.value, step, (m) => { throw new ScriptError(file, guessLine!.line, m); });
    guessLine = null;
    const { focus, compare } = step;
    const stray = compare.find((t) => !focus.includes(t));
    if (stray && compareLine) throw new ScriptError(file, compareLine, `"${stray}" is compared but not in this step's focus. Add it to "focus" too.`);
    // A comparison carried over ends when its trait leaves the focus.
    step.compare = compare.filter((t) => focus.includes(t));
    compareLine = null;
  };

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    const fail = (m: string): never => { throw new ScriptError(file, line, m); };

    // <!-- notes to yourself -->, each marker on a line of its own or both on one line
    if (inComment || raw.trimStart().startsWith('<!--')) {
      inComment = !raw.includes('-->');
      return;
    }

    if (raw.startsWith('## ')) {
      finishStep();
      const before: Step | undefined = steps.at(-1);
      step = {
        who: 'women', playTo: FIRST_YEAR, focus: [], compare: [], spotlight: null, pictures: 'off', guess: null, title: '',
        ...before,
        heading: raw.slice(3).trim(), flash: false, takeaway: '', seconds: null, skip: false, prose: '',
      };
      steps.push(step);
      inSettings = true;
      return;
    }
    if (raw.startsWith('# ')) {
      title = raw.slice(2).trim();
      return;
    }
    if (!step) return;

    const setting = inSettings && raw.match(/^\s*-\s+([^:]+):\s*(.*)$/);
    if (!setting) {
      if (raw.trim()) inSettings = false;
      step.prose += raw + '\n';
      return;
    }

    const value = setting[2].trim();
    switch (pick(setting[1], SETTINGS, 'setting', fail)) {
      case 'who':
        step.who = pick(value, ['women', 'men'], 'gender', fail) as Gender;
        step.flash = true;
        break;
      case 'play to': {
        const year = Number(value);
        if (!value || !(year >= FIRST_YEAR && year <= LAST_YEAR)) fail(`"play to" needs a year from ${FIRST_YEAR} to ${LAST_YEAR}, not "${value}".`);
        step.playTo = year;
        break;
      }
      case 'focus':
        step.focus = pickTraits(value, fail);
        break;
      case 'compare':
        step.compare = pickTraits(value, fail);
        compareLine = line;
        break;
      case 'spotlight': {
        if (isNone(value)) {
          step.spotlight = null;
          break;
        }
        const [from, to] = (value.match(/^(\d{4})\s*(?:-|–|to)\s*(\d{4})$/) ?? []).slice(1).map(Number);
        if (!(from >= FIRST_YEAR && to > from && to <= LAST_YEAR)) fail(`"spotlight" needs two years from ${FIRST_YEAR} to ${LAST_YEAR}, like "1967-1977", not "${value}".`);
        step.spotlight = { from, to };
        break;
      }
      case 'guess':
        if (isNone(value)) step.guess = null;
        else guessLine = { value, line };
        break;
      case 'pictures':
        step.pictures = pick(value, ['off', 'big', 'tips'], 'pictures value', fail) as Pictures;
        break;
      case 'title':
        step.title = isNone(value) ? '' : value;
        break;
      case 'takeaway':
        step.takeaway = value;
        break;
      case 'seconds':
        if (!(Number(value) > 0)) fail(`"seconds" needs a number above 0, not "${value}".`);
        step.seconds = Number(value);
        break;
      case 'full show':
        step.skip = pick(value, ['skip', 'keep'], '"full show" value', fail) === 'skip';
        break;
    }
  });
  finishStep();
  if (!steps.length) throw new ScriptError(file, 1, 'no steps found. Start each one with a "## " heading.');
  return { title, steps };
}

/** "Family-Oriented, 1967 #6, 2008 #17" */
function parseGuess(value: string, step: Step, fail: (m: string) => never): Guess {
  const [name, ...rest] = value.split(',');
  const trait = pick(name, TRAIT_NAMES, 'trait', fail);
  const ranks = TRAITS.find((t) => t.name === trait)![step.who];
  const points = [{ year: step.playTo, rank: rankAt(ranks, step.playTo) }];
  for (const part of rest) {
    const m = part.trim().match(/^(\d{4})\s+#?(\d+(?:\.\d+)?)$/);
    if (!m) return fail(`can't read "${part.trim()}" in the guess. Write a year and a rank, like "1977 #12".`);
    const [year, rank] = [Number(m[1]), Number(m[2])];
    if (year <= points.at(-1)!.year || year > LAST_YEAR) fail(`the guess's years must go forward from ${step.playTo} and stop by ${LAST_YEAR}; ${year} doesn't.`);
    if (rank < 1 || rank > TRAIT_COUNT) fail(`the guess's ranks go from 1 to ${TRAIT_COUNT}, not ${rank}.`);
    points.push({ year, rank });
  }
  if (points.length < 2) fail('a guess needs a trait and at least one year and rank, like "Chastity, 1977 #12".');
  return { trait, points };
}
