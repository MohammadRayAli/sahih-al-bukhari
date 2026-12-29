import { useEffect, useState } from 'react';
import { fetchBook } from '../api';
import { isReadingBookmarkAt } from '../bookmarks';
import type { BookInfo, Hadith, ReadingBookmark } from '../types';
import { BookmarkIcon } from './Icons';
import type { TextSize } from '../storage';

interface Props {
  info: BookInfo;
  textSize: TextSize;
  bookmarks: string[];
  onToggleBookmark: (key: string) => void;
  readingBookmark: ReadingBookmark | null;
  onSetReadingBookmark: (ref: ReadingBookmark | null) => void;
  onBack: () => void;
  onNavigate: (book: number) => void;
  canPrev: boolean;
  canNext: boolean;
  onChangeTextSize: (s: TextSize) => void;
  highlightHadith?: number;
}

export default function BookReader(props: Props) {
  const { info, textSize, bookmarks, onToggleBookmark, readingBookmark, onSetReadingBookmark, onBack, onNavigate, canPrev, canNext } = props;
  const [hadiths, setHadiths] = useState<Hadith[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  // The hadith closest to the top of the screen — what the header Bookmark button marks.
  const [currentHadith, setCurrentHadith] = useState(props.highlightHadith ?? 1);

  useEffect(() => {
    let cancelled = false;
    setHadiths(null);
    setError(null);
    fetchBook(info.number)
      .then((data) => !cancelled && setHadiths(data))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [info.number]);

  useEffect(() => {
    if (!hadiths) return;
    const target = props.highlightHadith
      ? document.getElementById(`hadith-${info.number}-${props.highlightHadith}`)
      : null;
    if (target) target.scrollIntoView({ block: 'center' });
    else window.scrollTo({ top: 0 });
  }, [hadiths, info.number, props.highlightHadith]);

  // Track the hadith currently in view (band just below the sticky header) so the
  // header Bookmark button always knows where the reader has reached.
  useEffect(() => {
    if (!hadiths) return;
    setCurrentHadith(props.highlightHadith ?? hadiths[0].hadithNumber);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const n = Number(e.target.getAttribute('data-hadith'));
            if (Number.isFinite(n) && n > 0) setCurrentHadith(n);
          }
        }
      },
      { rootMargin: '-90px 0px -55% 0px', threshold: 0 }
    );
    document.querySelectorAll('[data-hadith]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [hadiths, info.number, props.highlightHadith]);

  const currentIsBookmarked = isReadingBookmarkAt(readingBookmark, info.number, currentHadith);
  const toggleReadingBookmark = (hadithNumber: number) =>
    onSetReadingBookmark(
      isReadingBookmarkAt(readingBookmark, info.number, hadithNumber) ? null : { book: info.number, hadithNumber }
    );

  return (
    <section className="reader">
      <header className="reader-header">
        <button className="ghost" onClick={onBack} aria-label="Back to book list">← Books</button>
        <div className="title">
          <div className="en">{info.number}. {info.englishName}</div>
          <div className="meaning">{info.hadithCount} hadith{info.hadithCount === 1 ? '' : 's'} · {info.startHadith}–{info.endHadith}</div>
        </div>
        <div className="header-actions">
          <button
            className={`header-bookmark-btn ${currentIsBookmarked ? 'on' : ''}`}
            onClick={() => toggleReadingBookmark(currentHadith)}
            aria-pressed={currentIsBookmarked}
            aria-label={
              currentIsBookmarked
                ? `Remove reading bookmark at hadith ${currentHadith}`
                : `Bookmark my place at hadith ${currentHadith}`
            }
            title={currentIsBookmarked ? `Bookmarked — Hadith ${currentHadith}` : `Bookmark at Hadith ${currentHadith}`}
          >
            <BookmarkIcon size={20} />
          </button>
          <button className="ghost" onClick={() => setShowSettings((v) => !v)} aria-expanded={showSettings}>Aa</button>
        </div>
      </header>

      {readingBookmark && hadiths && (
        <div className="reading-bookmark-strip" role="status">
          <span>
            🔖{' '}
            {readingBookmark.book === info.number
              ? `Bookmarked at Hadith ${readingBookmark.hadithNumber}`
              : `Bookmarked — Book ${readingBookmark.book}, Hadith ${readingBookmark.hadithNumber}`}
          </span>
          <button className="ghost" onClick={() => onSetReadingBookmark(null)} aria-label="Clear reading bookmark">
            Clear
          </button>
        </div>
      )}

      {showSettings && (
        <div className="settings">
          <label>
            Text size
            <select value={textSize} onChange={(e) => props.onChangeTextSize(e.target.value as TextSize)}>
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
          </label>
        </div>
      )}

      {!hadiths && !error && <p className="muted">Loading…</p>}
      {error && <p className="error">{error}</p>}

      <div className={`ayahs size-${textSize}`}>
        {hadiths?.map((h) => {
          const key = `${h.book}:${h.hadithNumber}`;
          const saved = bookmarks.includes(key);
          const current = isReadingBookmarkAt(readingBookmark, h.book, h.hadithNumber);
          return (
            <article key={key} id={`hadith-${h.book}-${h.hadithNumber}`} data-hadith={h.hadithNumber} className="ayah">
              <div className="ayah-top">
                <span className="ayah-num">{h.hadithNumber}</span>
                <span className="ayah-actions">
                  <button
                    className={`ayah-ribbon ${current ? 'on' : ''}`}
                    onClick={() => toggleReadingBookmark(h.hadithNumber)}
                    aria-pressed={current}
                    aria-label={
                      current
                        ? `Remove reading bookmark at hadith ${h.hadithNumber}`
                        : `Bookmark my place at hadith ${h.hadithNumber}`
                    }
                    title="Bookmark my place here"
                  >
                    <BookmarkIcon size={16} />
                  </button>
                  <button
                    className={`bookmark ${saved ? 'on' : ''}`}
                    onClick={() => onToggleBookmark(key)}
                    aria-pressed={saved}
                    aria-label={saved ? `Remove saved hadith ${h.hadithNumber} from Saved` : `Save hadith ${h.hadithNumber} to Saved`}
                  >
                    {saved ? '★ Saved' : '☆ Save'}
                  </button>
                </span>
              </div>
              <p className="arabic" dir="rtl" lang="ar">{h.arabic}</p>
              <p className="translit">{h.transliteration}</p>
              <p className="translation">{h.translation}</p>
            </article>
          );
        })}
      </div>

      <nav className="pager">
        <button onClick={() => onNavigate(info.number - 1)} disabled={!canPrev}>← Previous book</button>
        <button onClick={() => onNavigate(info.number + 1)} disabled={!canNext}>Next book →</button>
      </nav>
    </section>
  );
}
