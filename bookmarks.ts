// Bookmark helpers: keys are "book:hadithNumber" strings (e.g. "1:1").
// These pure utilities validate, sort, group, count, filter, and export/import bookmark lists.
// The reading bookmark (where the user left off) is a single validated {book, hadithNumber} reference.

import type { ReadingBookmark } from './types';

/** Validate an unknown value as a reading bookmark; null when invalid. */
export function parseReadingBookmark(value: unknown): ReadingBookmark | null {
  if (!value || typeof value !== 'object') return null;
  const { book, hadithNumber } = value as Partial<ReadingBookmark>;
  if (
    typeof book !== 'number' || typeof hadithNumber !== 'number' ||
    !Number.isInteger(book) || !Number.isInteger(hadithNumber) ||
    book < 1 || book > 97 || hadithNumber < 1 || hadithNumber > 7563
  ) {
    return null;
  }
  return { book, hadithNumber };
}

/** True when a reading bookmark points at the given book/hadith. */
export function isReadingBookmarkAt(
  bookmark: ReadingBookmark | null | undefined,
  book: number,
  hadithNumber: number
): boolean {
  return bookmark?.book === book && bookmark?.hadithNumber === hadithNumber;
}

export interface BookmarkRef {
  book: number;
  hadithNumber: number;
}

export interface BookmarkGroup {
  book: number;
  hadiths: number[];
}

export const bookmarkKey = (book: number, hadithNumber: number): string => `${book}:${hadithNumber}`;

/** Parse "book:hadithNumber"; returns null for anything malformed or out of range. */
export function parseBookmarkKey(key: string): BookmarkRef | null {
  const match = /^(\d+):(\d+)$/.exec(key.trim());
  if (!match) return null;
  const book = Number(match[1]);
  const hadithNumber = Number(match[2]);
  if (book < 1 || book > 97 || hadithNumber < 1 || hadithNumber > 7563) return null;
  return { book, hadithNumber };
}

/** Valid, de-duplicated keys sorted by book then hadith number. */
export function sortBookmarks(keys: readonly string[]): string[] {
  const refs = new Map<string, BookmarkRef>();
  for (const k of keys) {
    const ref = parseBookmarkKey(k);
    if (ref) refs.set(bookmarkKey(ref.book, ref.hadithNumber), ref);
  }
  return [...refs.values()]
    .sort((a, b) => a.book - b.book || a.hadithNumber - b.hadithNumber)
    .map((r) => bookmarkKey(r.book, r.hadithNumber));
}

/** Merge two lists into one sorted, de-duplicated list. */
export function mergeBookmarks(a: readonly string[], b: readonly string[]): string[] {
  return sortBookmarks([...a, ...b]);
}

/** Group sorted bookmarks by book. */
export function groupBookmarks(keys: readonly string[]): BookmarkGroup[] {
  const groups: BookmarkGroup[] = [];
  for (const key of sortBookmarks(keys)) {
    const ref = parseBookmarkKey(key)!;
    const last = groups[groups.length - 1];
    if (last && last.book === ref.book) last.hadiths.push(ref.hadithNumber);
    else groups.push({ book: ref.book, hadiths: [ref.hadithNumber] });
  }
  return groups;
}

/** Bookmark count per book, e.g. { 2: 3 }. */
export function countByBook(keys: readonly string[]): Record<number, number> {
  const counts: Record<number, number> = {};
  for (const g of groupBookmarks(keys)) counts[g.book] = g.hadiths.length;
  return counts;
}

/**
 * Filter bookmarks by a query matched (case-insensitively) against the
 * "book:hadithNumber" reference, the book number, the hadith number, and optional book names
 * (englishName keyed by book number).
 */
export function filterBookmarks(
  keys: readonly string[],
  query: string,
  bookNames?: Readonly<Record<number, string>>
): string[] {
  const q = query.trim().toLowerCase();
  const sorted = sortBookmarks(keys);
  if (!q) return sorted;
  return sorted.filter((key) => {
    const ref = parseBookmarkKey(key)!;
    const name = bookNames?.[ref.book]?.toLowerCase() ?? '';
    return (
      key.toLowerCase().includes(q) ||
      String(ref.book) === q ||
      String(ref.hadithNumber) === q ||
      name.includes(q)
    );
  });
}

/** Serialize bookmarks to a portable JSON backup. */
export function exportBookmarks(keys: readonly string[], exportedAt: string): string {
  return JSON.stringify(
    { app: 'Sahih al-Bukhari', kind: 'bookmarks', version: 1, exportedAt, bookmarks: sortBookmarks(keys) },
    null,
    2
  );
}

/**
 * Parse an exported backup (or a plain JSON array of "book:hadithNumber" strings).
 * Returns the sorted, valid keys; throws with a friendly message otherwise.
 */
export function parseImportedBookmarks(text: string): string[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  const list = Array.isArray(data) ? data : (data as { bookmarks?: unknown })?.bookmarks;
  if (!Array.isArray(list) || !list.every((x) => typeof x === 'string')) {
    throw new Error('Expected a bookmarks backup file from Sahih al-Bukhari.');
  }
  const valid = sortBookmarks(list as string[]);
  if (valid.length === 0) throw new Error('No valid bookmarks were found in that file.');
  return valid;
}
