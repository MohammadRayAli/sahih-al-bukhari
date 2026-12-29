export interface BookInfo {
  /** Book number 1–97 (as on sunnah.com). */
  number: number;
  englishName: string;
  hadithCount: number;
  startHadith: number;
  endHadith: number;
}

export interface Hadith {
  book: number;
  /** Canonical hadith number (1–7563), as on sunnah.com. */
  hadithNumber: number;
  arabic: string;
  transliteration: string;
  translation: string;
}

/** The reader's saved place: where to resume ("Continue — Book …, Hadith …"). */
export interface ReadingBookmark {
  book: number;
  hadithNumber: number;
}

export interface SearchableHadith {
  book: number;
  hadithNumber: number;
  transliteration: string;
  translation: string;
}
