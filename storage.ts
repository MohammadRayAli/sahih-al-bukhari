import type { ReadingBookmark } from './types';
import { parseReadingBookmark } from './bookmarks';

export type TextSize = 'small' | 'medium' | 'large';

export interface Settings {
  textSize: TextSize;
  lastBook: number;
  bookmarks: string[]; // "book:hadithNumber" saved hadiths (Saved tab)
  /** Where the user left off — shown as the "Continue" banner. */
  readingBookmark: ReadingBookmark | null;
}

const KEY = 'sahih-al-bukhari:v1';

const defaults: Settings = {
  textSize: 'medium',
  lastBook: 1,
  bookmarks: [],
  readingBookmark: null,
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...defaults };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      textSize:
        parsed.textSize === 'small' || parsed.textSize === 'medium' || parsed.textSize === 'large'
          ? parsed.textSize
          : defaults.textSize,
      lastBook: Number.isInteger(parsed.lastBook) && (parsed.lastBook as number) >= 1 && (parsed.lastBook as number) <= 97
        ? (parsed.lastBook as number)
        : defaults.lastBook,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks.filter((b) => typeof b === 'string') : [],
      readingBookmark: parseReadingBookmark(parsed.readingBookmark),
    };
  } catch {
    return { ...defaults };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Storage may be unavailable (private mode, full quota). The app still works.
  }
}
