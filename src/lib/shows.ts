import type { Step, Video } from './script.ts';

/** One video, or all of them played as one. */
export interface PlayList {
  /** What the address says: "1", "2", "3" or "full". */
  key: string;
  title: string;
  /** Rough time to say it all. */
  minutes: number;
  steps: (Step & { part: string })[];
}

const WORDS_PER_MINUTE = 150;

/** Keeps the paragraphs meant for this kind of show, without their "Video only:" or "Full show only:" label. */
export function proseFor(prose: string, full: boolean): string {
  return prose.split(/\n\s*\n/).flatMap((paragraph) => {
    const label = paragraph.match(/^\s*(video|full show) only:\s*/i);
    if (!label) return [paragraph];
    return (label[1].toLowerCase() === 'full show') === full ? [paragraph.slice(label[0].length)] : [];
  }).join('\n\n');
}

export function buildShows(videos: Video[]): PlayList[] {
  const stepsOf = (video: Video, full: boolean) =>
    video.steps.filter((s) => !full || !s.skip).map((s) => ({ ...s, prose: proseFor(s.prose, full), part: video.title }));
  const list = (key: string, title: string, steps: PlayList['steps']): PlayList => {
    const words = steps.reduce((n, s) => n + s.prose.split(/\s+/).filter(Boolean).length, 0);
    return { key, title, steps, minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)) };
  };
  return [
    ...videos.map((v, i) => list(String(i + 1), v.title, stepsOf(v, false))),
    list('full', 'The full show', videos.flatMap((v) => stepsOf(v, true))),
  ];
}

export interface Place { key: string; index: number }

/** Reads "#2/9" or "#full/9"; anything else is the start page. */
export function readPlace(hash: string, shows: PlayList[]): Place | null {
  const [key, step] = hash.replace(/^#/, '').split('/');
  const show = shows.find((s) => s.key === key);
  if (!show) return null;
  return { key, index: Math.min(Math.max(1, Math.floor(Number(step)) || 1), show.steps.length) - 1 };
}

export function direction(key: string): 1 | -1 | 0 {
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(key)) return 1;
  if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(key)) return -1;
  return 0;
}

export interface Span { text: string; bold: boolean; italic: boolean }

/** Splits a script's Markdown into paragraphs of plain, **bold** and *italic* words. */
export function paragraphs(prose: string): Span[][] {
  return prose.split(/\n\s*\n/).filter((p) => p.trim()).map((p) =>
    p.trim().replace(/\s*\n\s*/g, ' ').split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean).map((text) => {
      const bold = /^\*\*.+\*\*$/.test(text);
      const italic = !bold && /^\*.+\*$/.test(text);
      return { text: bold ? text.slice(2, -2) : italic ? text.slice(1, -1) : text, bold, italic };
    }),
  );
}
