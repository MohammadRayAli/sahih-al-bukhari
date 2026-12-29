// Approximate Arabic → Latin transliteration for hadith text.
// Vowel harakat are attached to the preceding letter; shadda is ignored;
// it is a reading aid, not a scholarly transliteration — the UI labels it as such.

const VOWEL_MAP: Record<string, string> = {
  '\u064E': 'a', // fatha
  '\u064F': 'u', // damma
  '\u0650': 'i', // kasra
  '\u064B': 'a', // fathatan
  '\u064C': 'i', // kasratan
  '\u064D': 'u', // dammatan
  '\u0670': 'aa', // alif above with thumb mark
  '\u0652': '', // sukun
  '\u0651': '', // shadda
  '\u0653': 'a', '\u0654': 'a', '\u0655': 'a',
  '\u0656': 'a', '\u0657': 'a', '\u0658': 'u',
  '\u0659': 'i', '\u065A': 'u', '\u065F': 'a',
};

const LETTER_MAP: Record<string, string> = {
  'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'aa', 'ٱ': 'a', 'ئ': 'i', 'ؤ': 'u', 'ى': 'a',
  'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh',
  'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh',
  'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': "'", 'غ': 'gh',
  'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n',
  'ه': 'h', 'و': 'w', 'ي': 'y', 'ة': 'a', 'ء': '',
  'ٸ': 'i', 'ە': 'h', 'ھ': 'h', 'ٰ': 'a', 'ْ': '',
};

/** Transliterate a piece of Arabic text to approximate Latin letters. */
export function transliterate(input: string): string {
  const s = input.replace(/ﷺ/g, ''); // peace symbol — not part of the text
  let out = '';
  let pending: string | null = null;
  const flush = (vowel: string) => {
    if (pending != null) {
      out += pending + vowel;
      pending = null;
    }
  };

  for (const ch of [...s]) {
    if (ch in VOWEL_MAP) {
      flush(VOWEL_MAP[ch]);
      continue;
    }
    if (ch in LETTER_MAP) {
      flush('');
      pending = LETTER_MAP[ch];
      continue;
    }
    if (/[0-9]/.test(ch) || /[\p{L}]/u.test(ch)) {
      flush('');
      out += ch;
      continue;
    }
    flush('');
    out += ' ';
  }
  flush('');
  return out
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:!?؟])/g, '$1')
    .trim();
}
