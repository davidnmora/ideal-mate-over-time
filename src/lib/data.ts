export const YEARS = [1939, 1956, 1967, 1977, 1985, 1996, 2008] as const;
export const FIRST_YEAR = YEARS[0];
export const LAST_YEAR = YEARS[YEARS.length - 1];

export type Gender = 'women' | 'men';

export interface Trait {
  name: string;
  color: string;
  women: number[];
  men: number[];
}

const GREY = '#c4c4cc';

// Ranks (1 = most wanted) from Appendix B of "Measuring Mate Preferences: A Replication and Extension".
// Colours follow the original Figma art, with the dark ones brightened for a projector.
export const TRAITS: Trait[] = [
  { name: 'Dependability', color: '#cf7220', women: [2, 1, 2, 3, 3, 2, 2], men: [1, 1, 1, 3, 3, 2, 2] },
  { name: 'Emotional Maturity', color: '#8dd080', women: [1, 2, 1, 2, 2, 3, 3], men: [2, 2, 3, 1, 2, 3, 3] },
  { name: 'Nice Personality', color: '#e57fc8', women: [4, 5, 4, 4, 4, 4, 7], men: [3, 4, 4, 4, 4, 4, 5] },
  { name: 'Mutual Love', color: '#f5403f', women: [5, 6, 3, 1, 1, 1, 1], men: [4, 3, 2, 2, 1, 1, 1] },
  { name: 'Health', color: GREY, women: [6, 9, 10, 8, 9, 9, 9], men: [5, 6, 9, 5, 6, 6, 7] },
  { name: 'Family-Oriented', color: '#f0b67c', women: [7, 3, 5, 10, 7, 6, 4], men: [6, 5, 5, 11, 9, 9, 9] },
  { name: 'Refinement', color: '#dcb0c6', women: [8, 7, 8, 12, 12, 12, 13], men: [7, 8, 7, 10, 10, 11, 11] },
  { name: 'Cooking & Cleaning', color: '#e08a89', women: [16, 16, 16, 16, 16, 16, 15], men: [8, 7, 6, 13, 13, 14, 13] },
  { name: 'Ambition', color: '#459fe0', women: [3, 4, 6, 6, 6, 7, 8], men: [9, 9, 8, 8, 11, 10, 10] },
  { name: 'Chastity', color: '#ff6d3f', women: [10, 15, 15, 18, 18, 17, 18], men: [10, 13, 15, 17, 17, 16, 18] },
  { name: 'Smart/Educated', color: '#3dbd3d', women: [9, 14, 7, 5, 5, 5, 5], men: [11, 11, 10, 7, 5, 5, 4] },
  { name: 'Sociable', color: GREY, women: [11, 11, 13, 7, 8, 8, 6], men: [12, 12, 12, 6, 8, 7, 6] },
  { name: 'Similar Religion', color: GREY, women: [14, 10, 11, 13, 15, 14, 14], men: [13, 14, 13, 14, 12, 12, 16] },
  { name: 'Good Looks', color: '#ffec3f', women: [17, 18, 17, 15, 13, 13, 12], men: [14, 15, 11, 9, 7, 8, 8] },
  { name: 'Similar Ed. Level', color: GREY, women: [12, 8, 9, 9, 10, 10, 11], men: [15, 14, 13, 12, 12, 12, 14] },
  { name: 'Status', color: GREY, women: [15, 13, 14, 14, 14, 15, 16], men: [16, 16, 16, 15, 14, 17, 15] },
  { name: '$ Prospects', color: '#aa80d6', women: [13, 12, 12, 11, 11, 11, 10], men: [17, 17, 18, 16, 16, 13, 12] },
  { name: 'Similar Politics', color: GREY, women: [18, 17, 18, 17, 17, 18, 17], men: [18, 18, 17, 18, 18, 18, 17] },
];

export const TRAIT_COUNT = TRAITS.length;

/** Rank at any moment, on the straight line between the surveys either side. */
export function rankAt(ranks: number[], year: number): number {
  if (year <= FIRST_YEAR) return ranks[0];
  for (let i = 1; i < YEARS.length; i++) {
    if (year <= YEARS[i]) {
      const t = (year - YEARS[i - 1]) / (YEARS[i] - YEARS[i - 1]);
      return ranks[i - 1] + (ranks[i] - ranks[i - 1]) * t;
    }
  }
  return ranks[ranks.length - 1];
}
