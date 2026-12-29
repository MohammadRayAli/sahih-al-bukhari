import type { BookInfo, Hadith, SearchableHadith } from './types';
import { transliterate } from './transliteration';
import booksData from './data/books.json';

// Public hadith data (fawazahmed0/hadith-api, Unlicense). Text is fetched at runtime, not bundled.
const API_BASE = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions';
const ARA_EDITION = 'ara-bukhari';
const ENG_EDITION = 'eng-bukhari';

// Baked from the API's metadata (97 books). Static import — see src/data/books.json.
export const BOOKS: BookInfo[] = booksData as BookInfo[];

const bookCache = new Map<number, Hadith[]>();

function clean(s: string): string {
  return s.replace(/^\uFEFF/, '').trim();
}

async function fetchJson(path: string): Promise<any> {
  const res = await fetch(API_BASE + path);
  if (!res.ok) throw new Error(`Network error (${res.status}). Check your connection and try again.`);
  return res.json();
}

function normalizeSection(book: number, arabic: any[], english: any[]): Hadith[] {
  const engByNum = new Map<number, string>();
  for (const h of english) {
    const n = Number(h.hadithnumber);
    if (Number.isFinite(n) && (h.reference?.book ?? 0) >= 1) engByNum.set(n, clean(String(h.text ?? '')));
  }
  return arabic
    .filter((h) => (h.reference?.book ?? 0) >= 1)
    .map((h) => {
      const n = Number(h.hadithnumber);
      const arabicText = clean(String(h.text ?? ''));
      return {
        book,
        hadithNumber: n,
        arabic: arabicText,
        transliteration: transliterate(arabicText),
        translation: engByNum.get(n) ?? '',
      };
    })
    .filter((h) => Number.isFinite(h.hadithNumber) && h.translation.length > 0)
    .sort((a, b) => a.hadithNumber - b.hadithNumber);
}

/** Fetch one book: Arabic + English, with transliteration generated in the browser. */
export async function fetchBook(book: number): Promise<Hadith[]> {
  const cached = bookCache.get(book);
  if (cached) return cached;

  const [araJson, engJson] = await Promise.all([
    fetchJson(`/${ARA_EDITION}/sections/${book}.json`),
    fetchJson(`/${ENG_EDITION}/sections/${book}.json`),
  ]);
  const hadiths = normalizeSection(book, araJson.hadiths ?? [], engJson.hadiths ?? []);
  if (hadiths.length === 0) throw new Error('Incomplete data received for this book.');
  bookCache.set(book, hadiths);
  return hadiths;
}

let searchIndexCache: SearchableHadith[] | null = null;

/**
 * Fetch every hadith's transliteration and translation for search.
 * Two requests (one per edition), each about 10 MB — for the full collection.
 */
export async function fetchSearchIndex(): Promise<SearchableHadith[]> {
  if (searchIndexCache) return searchIndexCache;

  const [araJson, engJson] = await Promise.all([
    fetchJson(`/${ARA_EDITION}.min.json`),
    fetchJson(`/${ENG_EDITION}.min.json`),
  ]);

  const engByNum = new Map<number, string>();
  for (const h of engJson.hadiths ?? []) {
    if ((h.reference?.book ?? 0) < 1) continue;
    const n = Number(h.hadithnumber);
    if (Number.isFinite(n)) engByNum.set(n, clean(String(h.text ?? '')));
  }

  const index: SearchableHadith[] = [];
  for (const h of araJson.hadiths ?? []) {
    if ((h.reference?.book ?? 0) < 1) continue;
    const n = Number(h.hadithnumber);
    const arabicText = clean(String(h.text ?? ''));
    const translation = engByNum.get(n);
    if (!Number.isFinite(n) || !translation) continue;
    index.push({
      book: h.reference.book,
      hadithNumber: n,
      transliteration: transliterate(arabicText),
      translation,
    });
  }
  index.sort((a, b) => a.hadithNumber - b.hadithNumber);
  searchIndexCache = index;
  return index;
}
