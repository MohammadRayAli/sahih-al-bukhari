import { useEffect, useState } from 'react';
import BookList from './components/BookList';
import BookReader from './components/BookReader';
import FeaturedIntention from './components/FeaturedIntention';
import SearchPanel from './components/SearchPanel';
import SavedPanel from './components/SavedPanel';
import { mergeBookmarks } from './bookmarks';
import { BookIcon, BookmarkIcon, SearchIcon } from './components/Icons';
import { BOOKS } from './api';
import { loadSettings, saveSettings, type Settings, type TextSize } from './storage';

type Tab = 'books' | 'search' | 'saved';

const TITLES: Record<Tab, string> = {
  books: 'Books',
  search: 'Search',
  saved: 'Saved',
};

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [tab, setTab] = useState<Tab>('books');
  const [openBook, setOpenBook] = useState<number | null>(null);
  const [highlightHadith, setHighlightHadith] = useState<number | undefined>(undefined);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const update = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));

  const open = (book: number, hadith?: number) => {
    setOpenBook(book);
    setHighlightHadith(hadith);
    update({ lastBook: book });
  };

  const toggleBookmark = (key: string) =>
    update({
      bookmarks: settings.bookmarks.includes(key)
        ? settings.bookmarks.filter((b) => b !== key)
        : [...settings.bookmarks, key],
    });

  const info = openBook ? BOOKS.find((b) => b.number === openBook) : undefined;
  const lastName = BOOKS.find((b) => b.number === settings.lastBook)?.englishName;
  const readingBookmark = settings.readingBookmark;
  const bookmarkName = readingBookmark
    ? BOOKS.find((b) => b.number === readingBookmark.book)?.englishName
    : undefined;

  // Floating pill menu: icon-only tabs; the active tab expands to show its label.
  const tabButton = (t: Tab, label: string, icon: React.ReactNode) => (
    <button
      className={tab === t ? 'active' : ''}
      onClick={() => setTab(t)}
      aria-label={label}
      title={label}
      aria-current={tab === t ? 'page' : undefined}
    >
      {icon}
      <span className="tab-label">{label}</span>
    </button>
  );

  return (
    <div className="app">
      <main className="content">
        {info ? (
          <BookReader
            info={info}
            textSize={settings.textSize}
            bookmarks={settings.bookmarks}
            onToggleBookmark={toggleBookmark}
            readingBookmark={settings.readingBookmark}
            onSetReadingBookmark={(ref) => update({ readingBookmark: ref })}
            onBack={() => setOpenBook(null)}
            onNavigate={(n) => open(n)}
            canPrev={info.number > 1}
            canNext={info.number < 97}
            onChangeTextSize={(s: TextSize) => update({ textSize: s })}
            highlightHadith={highlightHadith}
          />
        ) : (
          <>
            <h1 className="large-title">{TITLES[tab]}</h1>

            {tab === 'books' && (
              <>
                <FeaturedIntention onOpen={() => open(1, 1)} />
                {readingBookmark ? (
                  <div className="resume-row">
                    <button
                      className="resume"
                      onClick={() => open(readingBookmark.book, readingBookmark.hadithNumber)}
                      aria-label={`Continue at Book ${readingBookmark.book}, hadith ${readingBookmark.hadithNumber}`}
                    >
                      <span className="resume-label">🔖 Continue where you left off</span>
                      <span className="resume-name">
                        {bookmarkName ?? `Book ${readingBookmark.book}`} · Hadith {readingBookmark.hadithNumber}
                      </span>
                    </button>
                    <button
                      className="ghost resume-clear"
                      onClick={() => update({ readingBookmark: null })}
                      aria-label="Clear reading bookmark"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  settings.lastBook > 1 && (
                    <button className="resume" onClick={() => open(settings.lastBook)}>
                      <span className="resume-label">Continue reading</span>
                      <span className="resume-name">{lastName ?? `Book ${settings.lastBook}`}</span>
                    </button>
                  )
                )}
                <BookList books={BOOKS} bookmarks={settings.bookmarks} onOpen={(n) => open(n)} />
                <p className="small-note muted" style={{ marginTop: 22 }}>
                  Arabic text: <a style={{ color: 'var(--accent)' }} href="https://github.com/fawazahmed0/hadith-api" target="_blank" rel="noreferrer">fawazahmed0/hadith-api</a> (Unlicense) ·
                  English translation: Dr. Muhammad Muhsin Khan (via sunnah.com) ·
                  Transliteration: generated in your browser (approximate)
                </p>
              </>
            )}
            {tab === 'search' && (
              <SearchPanel
                books={BOOKS}
                bookmarks={settings.bookmarks}
                onToggleBookmark={toggleBookmark}
                onOpen={(b, h) => { setTab('books'); open(b, h); }}
              />
            )}
            {tab === 'saved' && (
              <SavedPanel
                bookmarks={settings.bookmarks}
                books={BOOKS}
                onOpen={(b, h) => { setTab('books'); open(b, h); }}
                onRemove={toggleBookmark}
                onClear={() => update({ bookmarks: [] })}
                onImport={(keys) => update({ bookmarks: mergeBookmarks(settings.bookmarks, keys) })}
              />
            )}
          </>
        )}
      </main>

      {!info && (
        <nav className="tabs" aria-label="Main">
          {tabButton('books', 'Books', <BookIcon />)}
          {tabButton('search', 'Search', <SearchIcon />)}
          {tabButton(
            'saved',
            'Saved',
            <span className="tab-icon">
              <BookmarkIcon />
              {settings.bookmarks.length > 0 && (
                <span className="tab-badge" aria-label={`${settings.bookmarks.length} saved`}>
                  {settings.bookmarks.length}
                </span>
              )}
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
