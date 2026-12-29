import { useEffect, useMemo, useState } from 'react';
import { fetchSearchIndex } from '../api';
import { searchHadiths, type SearchHit } from '../search';
import type { BookInfo, SearchableHadith } from '../types';

interface Props {
  books: BookInfo[] | null;
  bookmarks: string[];
  onToggleBookmark: (key: string) => void;
  onOpen: (book: number, hadithNumber: number) => void;
}

export default function SearchPanel({ books, bookmarks, onToggleBookmark, onOpen }: Props) {
  const [index, setIndex] = useState<SearchableHadith[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    setIndex(null);
    setError(null);
    fetchSearchIndex()
      .then((data) => !cancelled && setIndex(data))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, []);

  const hits: SearchHit[] = useMemo(
    () => (index ? searchHadiths(index, query, 100) : []),
    [index, query]
  );

  const nameOf = (n: number) => books?.find((b) => b.number === n)?.englishName ?? `Book ${n}`;

  return (
    <section>
      <input
        className="filter"
        type="search"
        placeholder="Search English or transliteration"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search Sahih al-Bukhari"
        disabled={!index}
      />
      {!index && !error && <p className="muted">Loading the search index (one-time, about 14 MB)…</p>}
      {error && <p className="error">{error}</p>}
      {index && query.trim() && (
        <p className="muted">{hits.length === 100 ? 'Showing first 100 results' : `${hits.length} result(s)`}</p>
      )}
      <ul className="hit-list">
        {hits.map((h) => {
          const key = `${h.book}:${h.hadithNumber}`;
          const saved = bookmarks.includes(key);
          return (
            <li key={key} className="bookmark-row">
              <button className="hit" onClick={() => onOpen(h.book, h.hadithNumber)}>
                <div className="hit-ref">{nameOf(h.book)} · Hadith {h.hadithNumber}</div>
                <div className="translation">{h.translation}</div>
              </button>
              <button
                className={`bookmark ${saved ? 'on' : ''}`}
                onClick={() => onToggleBookmark(key)}
                aria-pressed={saved}
                aria-label={saved ? `Remove bookmark for hadith ${h.hadithNumber}` : `Bookmark hadith ${h.hadithNumber}`}
              >
                {saved ? '★' : '☆'}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
