# Sahih al-Bukhari

Read every hadith of the **Sahih al-Bukhari** — 97 books, 7,278 hadiths — in a calm, dark,
content-first reader built for focused reading.

- **Arabic** — full text, isnād chains preserved as in the collection
- **Transliteration** — auto-generated in your browser (approximate, labeled as a reading aid)
- **English translation** — Dr. Muhammad Muhsin Khan (via sunnah.com).
  Note: this is the classical wording. No free modern-English edition of Sahih al-Bukhari exists,
  so this is the most authoritative public text and is kept as-is rather than rewritten.

Features:

- Browse all 97 books — with search, hadith counts and saved-count badges
- Full-collection search — English translation and transliteration
- Mark your place — reading bookmark, Continue banner, resume point
- Saved hadiths — a Saved list with text previews, filter, and JSON export / import / clear
- Text-size control — Small / Medium / Large

Runs as a single static page. No backend: hadith data is fetched at runtime from a public CDN,
and all settings (bookmarks, reading position, text size) live in your browser's localStorage.

## How it works

- 97 books, metadata baked in from the data's own book titles and hadith counts (`src/data/books.json`)
- Per-book Arabic + English are fetched at runtime from the [fawazahmed0/hadith-api](https://github.com/fawazahmed0/hadith-api) CDN
  and transliterated in-browser with a harakat-aware letter-to-Latin converter
  (`src/transliteration.ts`) — a reading aid, not a scholarly transliteration

## Run locally

```bash
npm install
npm run dev      # → http://localhost:5173
```

## Build

```bash
npm run build    # typecheck + vite build → dist/
```

## Deploy

No GitHub remote is wired up yet — deploy when you're ready:

1. Create a GitHub repo (based on local project files).
2. Push the local repo:
   ```bash
   cd /home/user/bukhari
   git remote add origin https://github.com/<you>/sahih-al-bukhari.git
   git branch -M main
   git push -u origin main
   ```
3. Connect the repo in Vercel (or deploy the `dist/` bundle directly).
   `vercel.json` is already configured: build `npm run build`, output `dist`, SPA rewrite,
   immutable asset caching, no-cache `index.html`.

## Sources and attribution

- **Arabic text** — [fawazahmed0/hadith-api](https://github.com/fawazahmed0/hadith-api) (Unlicense)
- **English translation** — Dr. Muhammad Muhsin Khan, *The Meanings of Sahih al-Bukhari*
  (published on sunnah.com) — please name him and sunnah.com when using it
- **Book titles and counts** — as in fawazahmed0/hadith-api
- **Transliteration** — generated locally by this app; approximate
