import type { SearchableHadith } from './types';

/**
 * Normalize text for matching: remove Arabic diacritics and accents,
 * unify alif forms, lowercase, and turn punctuation into spaces.
 * Works for Arabic, transliteration, and English.
 */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '') // harakat and combining marks
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627') // alif variants -> plain alif
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SearchHit extends SearchableHadith {}

/**
 * Find hadiths that contain every word in the query.
 * Matching is case-insensitive and ignores punctuation and diacritics.
 */
export function searchHadiths(index: SearchableHadith[], query: string, limit = 100): SearchHit[] {
  const terms = normalize(query).split(' ').filter(Boolean);
  if (terms.length === 0) return [];

  const hits: SearchHit[] = [];
  for (const item of index) {
    const haystack = ` ${normalize(item.translation)} ${normalize(item.transliteration)} `;
    if (terms.every((t) => haystack.includes(t))) {
      hits.push(item);
      if (hits.length >= limit) break;
    }
  }
  return hits;
}
