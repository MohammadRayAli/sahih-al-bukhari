import { useMemo, useState } from 'react';
import { countByBook } from '../bookmarks';
import type { BookInfo } from '../types';

interface Props {
  books: BookInfo[];
  bookmarks?: string[];
  onOpen: (book: number) => void;
}

export default function BookList({ books, bookmarks = [], onOpen }: Props) {
  const bookmarkCounts = useMemo(() => countByBook(bookmarks), [bookmarks]);
  const [filter, setFilter] = useState('');

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return books;
    return books.filter((b) => String(b.number) === q || b.englishName.toLowerCase().includes(q));
  }, [books, filter]);

  return (
    <section className="list-section">
      <input
        className="filter"
        type="search"
        placeholder="Search books"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        aria-label="Find a book"
      />
      <ul className="surah-list">
        {visible.map((b) => (
          <li key={b.number}>
            <button className="surah-row" onClick={() => onOpen(b.number)}>
              <span className="num">{b.number}</span>
              <span className="names">
                <span className="en">
                  {b.englishName}
                  {bookmarkCounts[b.number] > 0 && (
                    <span className="surah-bookmark-count" aria-label={`${bookmarkCounts[b.number]} saved hadith(s) in this book`}>
                      ★ {bookmarkCounts[b.number]}
                    </span>
                  )}
                </span>
                <span className="meaning">
                  Book {b.number} · {b.hadithCount} hadith{b.hadithCount === 1 ? '' : 's'} · {b.startHadith}–{b.endHadith}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
