import { PlayIcon } from './Icons';

interface Props {
  onOpen: () => void;
}

// The first hadith of Sahih al-Bukhari —
// "The reward of deeds depends on intentions" (book 1, hadith 1).
const ARTWORK = 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ';

export default function FeaturedIntention({ onOpen }: Props) {
  return (
    <section className="featured" aria-label="Featured hadith">
      <div className="featured-label">Featured</div>
      <button className="featured-card" onClick={onOpen}>
        <div className="artwork" dir="rtl" lang="ar">{ARTWORK}</div>
        <div className="featured-meta">
          <div>
            <div className="featured-title">The Intention Hadith</div>
            <div className="featured-sub">Book 1 · Hadith 1 — “The reward of deeds depends on intentions”</div>
          </div>
          <span className="play-pill" aria-hidden="true"><PlayIcon size={14} /> Read</span>
        </div>
      </button>
    </section>
  );
}
