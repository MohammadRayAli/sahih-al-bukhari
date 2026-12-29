import { useEffect, useMemo, useState } from 'react';
import { fetchBook } from '../api';
import {
  exportBookmarks,
  filterBookmarks,
  groupBookmarks,
  mergeBookmarks,
  parseImportedBookmarks,
} from '../bookmarks';
import type { BookInfo, Hadith } from '../types';

interface Props {
  bookmarks: string[];
  books: BookInfo[] | null;
  onOpen: (book: number, hadithNumber: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
  onImport: (keys: string[]) => void;
}

export default function SavedPanel({
  bookmarks,
  books,
  onOpen,
  onRemove,
  onClear,
  onImport,
}: Props) {
  const [query, setQuery] = useState('');
  const [cache, setCache] = useState<Record<number, Hadith[]>>({});
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const nameOf = (n: number) => books?.find((b) => b.number === n)?.englishName ?? `Book ${n}`;
  const bookNames = useMemo(() => {
    const names: Record<number, string> = {};
    for (const b of books ?? []) names[b.number] = b.englishName;
    return names;
  }, [books]);

  const uniqueBooks = useMemo(
    () => [...new Set(bookmarks.map((k) => Number(k.split(':')[0])))].sort((a, b) => a - b),
    [bookmarks]
  );

  // Load the bookmarked books (once per book-set) for text previews.
  const booksKey = uniqueBooks.join(',');
  useEffect(() => {
    if (uniqueBooks.length === 0) return;
    let cancelled = false;
    setCache({});
    setFailed({});
    Promise.allSettled(uniqueBooks.map((n) => fetchBook(n))).then((results) => {
      if (cancelled) return;
      const nextCache: Record<number, Hadith[]> = {};
      const nextFailed: Record<number, boolean> = {};
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') nextCache[uniqueBooks[i]] = r.value;
        else nextFailed[uniqueBooks[i]] = true;
      });
      setCache(nextCache);
      setFailed(nextFailed);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booksKey]);

  const hadithOf = (book: number, hadithNumber: number) =>
    cache[book]?.find((h) => h.hadithNumber === hadithNumber);

  const filtered = filterBookmarks(bookmarks, query, bookNames);
  const groups = groupBookmarks(filtered);

  const doExport = () => {
    const text = exportBookmarks(bookmarks, new Date().toISOString());
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `sahih-al-bukhari-bookmarks-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice(`Exported ${bookmarks.length} bookmark(s).`);
  };

  const doImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = parseImportedBookmarks(await file.text());
      const merged = mergeBookmarks(bookmarks, parsed);
      onImport(parsed);
      setNotice(`Imported ${parsed.length} bookmark(s) — you now have ${merged.length} saved.`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'That file could not be imported.');
    }
  };

  if (bookmarks.length === 0) {
    return (
      <section className="saved">
        <p className="muted">
          No saved hadiths yet. Tap “☆ Save” on any hadith while reading, or use the ☆ button on search results —
          they'll live here.
        </p>
        <div className="bookmark-actions">
          <label className="button-like" htmlFor="bookmark-import-empty">Import bookmarks</label>
          <input
            id="bookmark-import-empty"
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              void doImport(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
        {notice && <p className="muted small-note" role="status">{notice}</p>}
      </section>
    );
  }

  return (
    <section className="saved size-medium">
      <input
        className="filter"
        type="search"
        placeholder="Filter by book name or reference (e.g. 2:255)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Filter bookmarks"
      />

      {query.trim() && filtered.length === 0 && (
        <p className="muted">No bookmarks match “{query.trim()}”.</p>
      )}

      {groups.map((g) => (
        <div key={g.book} className="bookmark-group">
          <h3 className="bookmark-group-title">
            ★ {nameOf(g.book)} <span className="meaning">({g.book}) · {g.hadiths.length} saved</span>
          </h3>
          {g.hadiths.map((n) => {
            const key = `${g.book}:${n}`;
            const hadith = hadithOf(g.book, n);
            return (
              <article key={key} className="ayah saved-card">
                <div className="ayah-top">
                  <span className="ayah-num">{n}</span>
                  <button className="hit-ref saved-open" onClick={() => onOpen(g.book, n)}>
                    {nameOf(g.book)} · Hadith {n} →
                  </button>
                  <button
                    className="bookmark on"
                    onClick={() => onRemove(key)}
                    aria-label={`Remove bookmark ${g.book}:${n}`}
                  >
                    ★ Saved
                  </button>
                </div>
                {hadith ? (
                  <>
                    <p className="arabic" dir="rtl" lang="ar">{hadith.arabic}</p>
                    <p className="translit">{hadith.transliteration}</p>
                    <p className="translation">{hadith.translation}</p>
                  </>
                ) : failed[g.book] ? (
                  <p className="muted small-note">Text couldn't be loaded right now — tap the reference to open it.</p>
                ) : (
                  <p className="muted">Loading…</p>
                )}
              </article>
            );
          })}
        </div>
      ))}

      <div className="bookmark-actions">
        <button onClick={doExport}>Export bookmarks</button>
        <label className="button-like" htmlFor="bookmark-import">Import bookmarks</label>
        <input
          id="bookmark-import"
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            void doImport(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button
          className="danger-ghost"
          onClick={() => {
            if (confirmClear) {
              onClear();
              setConfirmClear(false);
              setNotice('All bookmarks cleared.');
            } else {
              setConfirmClear(true);
            }
          }}
        >
          {confirmClear ? `Tap again to clear all ${bookmarks.length}` : 'Clear all'}
        </button>
      </div>
      {notice && <p className="muted small-note" role="status">{notice}</p>}
      <p className="muted small-note">
        Bookmarks live on this device. Export makes a backup file you can import again here (merged with what you have).
      </p>
    </section>
  );
}
