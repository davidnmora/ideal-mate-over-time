import type { Video } from './script.ts';
import { buildShows } from './shows.ts';

const files = import.meta.glob<Video>('../../script/*.md', { eager: true, import: 'default' });

export const shows = buildShows(Object.keys(files).sort().map((k) => files[k]));
