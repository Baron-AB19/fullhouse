import React, { useRef, useState } from 'react';
import { SUPPORTED_CITIES } from '../data/mockData';
import type { Movie, Theatre } from '../types';

interface LocationModalProps {
  open: boolean;
  currentCity: string;
  onClose: () => void;
  onSelectCity: (city: string) => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  open,
  currentCity,
  onClose,
  onSelectCity,
}) => {
  const [search, setSearch] = useState('');
  const [gpsMsg, setGpsMsg] = useState(
    'PostGIS & Nominatim ready — permission denied? Pick any city below.'
  );

  if (!open) return null;

  const filtered = SUPPORTED_CITIES.filter((c) =>
    c.toLowerCase().includes(search.trim().toLowerCase())
  );

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setGpsMsg('Geolocation unavailable — select any city manually below.');
      return;
    }
    setGpsMsg('Requesting GPS coordinates & reverse geocoding via Nominatim...');
    navigator.geolocation.getCurrentPosition(
      () => {
        setGpsMsg('GPS verified: Bengaluru, Karnataka, India.');
        onSelectCity('Bengaluru');
        onClose();
      },
      () => {
        setGpsMsg('Location permission denied — please search or pick your city below.');
      }
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
      className="fixed inset-0 z-50 bg-midnight-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg bg-dark-surface-container-lowest border border-metallic-gold p-6 flex flex-col gap-4 animate-view-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-dark-outline-variant pb-4">
          <div className="flex flex-col gap-1">
            <h2 id="location-modal-title" className="font-headline text-title-lg text-dark-on-surface">
              SELECT YOUR CITY
            </h2>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              Auto-detect via GPS &amp; Nominatim or choose any supported city
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close city selector"
            className="w-9 h-9 rounded-full bg-dark-surface-container-high flex items-center justify-center text-dark-on-surface hover:border hover:border-metallic-gold cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <button
            type="button"
            onClick={handleDetectGps}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg hover:bg-light-primary transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              my_location
            </span>
            <span>Detect My Location</span>
          </button>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search city, state, or country (e.g., Mumbai, London)..."
            className="flex-1 rounded bg-dark-surface-container-low border border-dark-outline-variant text-body-md text-dark-on-surface px-4 py-2.5 focus:outline-none focus:border-metallic-gold"
          />
        </div>

        <p className="font-body text-body-sm text-metallic-gold">{gpsMsg}</p>

        <div className="flex flex-col gap-2">
          <span className="font-label text-label-sm text-dark-on-surface-variant">
            INDIA &amp; GLOBAL CITIES
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {filtered.map((city) => {
              const active = city === currentCity;
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => {
                    onSelectCity(city);
                    onClose();
                  }}
                  className={`px-4 py-2.5 rounded border font-label text-label-lg text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-metallic-gold bg-dark-surface-container-high text-metallic-gold'
                      : 'border-dark-outline-variant bg-dark-surface-container-low text-dark-on-surface hover:border-metallic-gold'
                  }`}
                >
                  {city}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="col-span-full text-body-sm text-dark-on-surface-variant py-4 text-center">
                No cities match &ldquo;{search}&rdquo;.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface AiDrawerProps {
  open: boolean;
  currentCity: string;
  onClose: () => void;
  onBookMovie: (movieId: string) => void;
}

interface ChatMessage {
  role: 'ai' | 'user';
  text: string;
  meta?: string;
  ctaMovieId?: string;
  ctaLabel?: string;
}

export const AiConciergeDrawer: React.FC<AiDrawerProps> = ({
  open,
  currentCity,
  onClose,
  onBookMovie,
}) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'ai',
      text: `I found 2 IMAX Laser shows for Eclipse Horizon tonight in ${currentCity} with Sweet Spot center seats (Row G) and 4-wheeler Level B1 parking available.`,
      meta: 'SEMANTIC MATCH · ROW G SWEET SPOT',
      ctaMovieId: 'eclipse-horizon',
      ctaLabel: 'Open 3D Seat Preview',
    },
  ]);

  if (!open) return null;

  const handleAsk = () => {
    const q = input.trim();
    if (!q) return;
    const lower = q.toLowerCase();
    let reply: ChatMessage;

    if (lower.includes('food') || lower.includes('snack') || lower.includes('popcorn')) {
      reply = {
        role: 'ai',
        text: 'Orion Gourmet Kitchen recommends the Royal Premiere Combo (₹540) or Truffle Butter Popcorn (₹420). Orders auto-fire 25 mins before showtime for zero-queue Counter B pickup.',
        meta: 'EXPRESS COUNTER B · QR PICKUP',
      };
    } else if (lower.includes('park')) {
      reply = {
        role: 'ai',
        text: `Level B1 at PVR Director's Cut has 24 bays free (₹100 for 4W, ₹40 for 2W) with ANPR & QR barrier access.`,
        meta: 'SMART PARKING · LIVE BAYS',
      };
    } else if (lower.includes('kollywood') || lower.includes('tamil') || lower.includes('action')) {
      reply = {
        role: 'ai',
        text: `Vazhiye Veeran (9.4 ★) leads Kollywood action dramas in ${currentCity} with 32 Dolby Atmos shows nearby.`,
        meta: 'KOLLYWOOD PICK · 94% MATCH',
        ctaMovieId: 'vazhiye-veeran',
        ctaLabel: 'Book Vazhiye Veeran',
      };
    } else if (lower.includes('romance') || lower.includes('bollywood') || lower.includes('hindi')) {
      reply = {
        role: 'ai',
        text: `Darbar-e-Ishq (8.7 ★) is playing in Luxe 2D tonight with 21 shows across ${currentCity}.`,
        meta: 'BOLLYWOOD PICK · 91% MATCH',
        ctaMovieId: 'darbar-e-ishq',
        ctaLabel: 'Book Darbar-e-Ishq',
      };
    } else {
      reply = {
        role: 'ai',
        text: `For "${q}", I recommend Eclipse Horizon or Obsidian Protocol in IMAX Laser tonight. Row G seats G7–G8 offer the best 18.4m acoustic sweet spot.`,
        meta: 'FULL HOUSE CONCIERGE · 98% MATCH',
        ctaMovieId: 'eclipse-horizon',
        ctaLabel: 'Select Seats & 3D View',
      };
    }

    setMessages((prev) => [...prev, { role: 'user', text: q }, reply]);
    setInput('');
  };

  return (
    <div className="fixed inset-0 z-40 bg-midnight-black/50 flex justify-end" onClick={onClose}>
      <aside
        className="w-full max-w-md h-full bg-dark-surface-container-lowest border-l border-metallic-gold p-6 flex flex-col justify-between gap-4 animate-view-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col gap-4 overflow-y-auto flex-1 pr-1">
          <div className="flex items-center justify-between border-b border-dark-outline-variant pb-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-metallic-gold text-title-lg" aria-hidden="true">
                auto_awesome
              </span>
              <h2 className="font-headline text-title-lg text-dark-on-surface">
                FULL HOUSE Concierge
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Concierge"
              className="w-9 h-9 rounded-full bg-dark-surface-container-high flex items-center justify-center text-dark-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-md border flex flex-col gap-2 ${
                  m.role === 'ai'
                    ? 'bg-dark-surface-container-low border-dark-outline-variant'
                    : 'bg-dark-surface-container-high border-metallic-gold/40 self-end max-w-[85%]'
                }`}
              >
                <p className="font-body text-body-md text-dark-on-surface">{m.text}</p>
                {m.meta && (
                  <span className="font-label text-label-sm text-metallic-gold">{m.meta}</span>
                )}
                {m.ctaMovieId && m.ctaLabel && (
                  <button
                    type="button"
                    onClick={() => {
                      onBookMovie(m.ctaMovieId!);
                      onClose();
                    }}
                    className="self-start mt-1 px-3 py-1.5 rounded bg-cinema-red text-on-cinema-red font-label text-label-sm hover:bg-light-primary transition-colors cursor-pointer"
                  >
                    {m.ctaLabel}
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {['Best Kollywood movie?', 'Parking near Indiranagar', 'Food combo deals'].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setInput(chip)}
                className="px-3 py-1 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-body-sm text-dark-on-surface-variant hover:border-metallic-gold hover:text-dark-on-surface cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        <form
          className="flex items-center gap-2 pt-2 border-t border-dark-outline-variant"
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about showtimes, seats, or combos..."
            className="flex-1 rounded bg-dark-surface-container-low border border-dark-outline-variant text-body-md text-dark-on-surface px-4 py-2.5 focus:outline-none focus:border-metallic-gold"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg hover:bg-light-primary cursor-pointer"
          >
            Ask
          </button>
        </form>
      </aside>
    </div>
  );
};

interface TrailerModalProps {
  movie: Movie | null;
  onClose: () => void;
  onBook: (movieId: string) => void;
}

export const TrailerModal: React.FC<TrailerModalProps> = ({ movie, onClose, onBook }) => {
  if (!movie) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-midnight-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg overflow-hidden bg-dark-surface-container-low border border-metallic-gold animate-view-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-outline-variant bg-midnight-black">
          <div>
            <h3 className="font-headline text-title-lg text-dark-on-surface">
              {movie.title.toUpperCase()} — OFFICIAL TRAILER
            </h3>
            <p className="font-body text-body-sm text-metallic-gold">
              {movie.format} · {movie.duration}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trailer"
            className="w-9 h-9 rounded-full bg-dark-surface-container-high flex items-center justify-center text-dark-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>
        <div className="relative aspect-video bg-midnight-black flex flex-col items-center justify-center overflow-hidden">
          <img
            src={movie.poster}
            alt={movie.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-40"
          />
          <div className="relative z-10 flex flex-col items-center gap-3 text-center px-6">
            <div className="w-16 h-16 rounded-full bg-cinema-red/90 border-2 border-metallic-gold flex items-center justify-center text-on-cinema-red shadow-lg">
              <span className="material-symbols-outlined text-4xl">play_arrow</span>
            </div>
            <p className="font-editorial text-editorial-md text-dark-on-surface">
              {movie.tagline || 'Experience it on the biggest curved screen with Dolby Atmos.'}
            </p>
            <span className="font-label text-label-sm text-metallic-gold tracking-widest">
              IMAX LASER PREVIEW · 02:38
            </span>
          </div>
        </div>
        <div className="px-6 py-4 flex items-center justify-between gap-4 bg-dark-surface-container-lowest">
          <span className="font-body text-body-sm text-dark-on-surface-variant">
            {movie.genre} · TMDB {movie.rating} ★
          </span>
          <button
            type="button"
            onClick={() => {
              onBook(movie.id);
              onClose();
            }}
            className="px-5 py-2.5 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg hover:bg-light-primary cursor-pointer"
          >
            Select Seats &amp; 3D View
          </button>
        </div>
      </div>
    </div>
  );
};

interface DirectionsModalProps {
  theatre: Theatre | null;
  city: string;
  onClose: () => void;
}

export const DirectionsModal: React.FC<DirectionsModalProps> = ({ theatre, city, onClose }) => {
  if (!theatre) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-midnight-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg bg-dark-surface-container-lowest border border-metallic-gold p-6 flex flex-col gap-4 animate-view-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-headline text-title-lg text-dark-on-surface">{theatre.shortName}</h3>
            <p className="font-body text-body-sm text-dark-on-surface-variant">{theatre.address}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close directions"
            className="w-8 h-8 rounded-full bg-dark-surface-container-high flex items-center justify-center text-dark-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>
        <div className="p-4 rounded bg-dark-surface-container-low border border-dark-outline-variant flex flex-col gap-2">
          <div className="flex justify-between text-body-sm">
            <span className="text-dark-on-surface-variant">Estimated Distance</span>
            <span className="text-success font-semibold tabular-nums">{theatre.distanceKm} km</span>
          </div>
          <div className="flex justify-between text-body-sm">
            <span className="text-dark-on-surface-variant">Estimated Drive ({city})</span>
            <span className="text-metallic-gold font-semibold tabular-nums">
              {Math.max(7, Math.round(theatre.distanceKm * 3.8))} mins
            </span>
          </div>
          <div className="flex justify-between text-body-sm">
            <span className="text-dark-on-surface-variant">Parking Entry Gate</span>
            <span className="text-dark-on-surface font-semibold">Gate A · Basement B1</span>
          </div>
        </div>
        <p className="font-body text-body-sm text-dark-on-surface-variant">
          ANPR camera and QR barrier reader are active at Basement B1. Have your Unified Pass ready upon arrival.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg hover:bg-light-primary cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
};

interface DemoVideoModalProps {
  open: boolean;
  onClose: () => void;
}

const DEMO_CHAPTERS = [
  { label: 'Login & Sign Up', time: 0, display: '0:00' },
  { label: 'Browse Movies', time: 11, display: '0:11' },
  { label: 'Seats & 3D POV', time: 18, display: '0:18' },
  { label: 'Smart Parking', time: 30, display: '0:30' },
  { label: 'Food & Digital Pass', time: 35, display: '0:35' },
  { label: 'Write a Review', time: 45, display: '0:45' },
  { label: 'Ask Cinema AI', time: 54, display: '0:54' },
];

export const DemoVideoModal: React.FC<DemoVideoModalProps> = ({ open, onClose }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  if (!open) return null;

  const jumpTo = (seconds: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = seconds;
    void videoRef.current.play();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-video-modal-title"
      className="fixed inset-0 z-50 bg-midnight-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-lg overflow-hidden bg-dark-surface-container-lowest border border-metallic-gold animate-view-in flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-dark-outline-variant bg-midnight-black">
          <div className="flex flex-col gap-0.5">
            <h3
              id="demo-video-modal-title"
              className="font-headline text-title-lg text-dark-on-surface"
            >
              FULL HOUSE — USER WALKTHROUGH
            </h3>
            <p className="font-body text-body-sm text-metallic-gold">
              7-Step Demo · 1280×720 HD · 1:02
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/demo/fullhouse-user-demo.mp4"
              download="fullhouse-user-demo.mp4"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-sm hover:bg-light-primary transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                download
              </span>
              <span>Download MP4</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close demo video"
              className="w-9 h-9 rounded-full bg-dark-surface-container-high flex items-center justify-center text-dark-on-surface hover:border hover:border-metallic-gold cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>

        <div className="bg-midnight-black aspect-video w-full">
          <video
            ref={videoRef}
            src="/demo/fullhouse-user-demo.mp4"
            poster="/demo/poster.jpg"
            controls
            autoPlay
            playsInline
            className="w-full h-full object-contain bg-midnight-black"
          />
        </div>

        <div className="px-5 py-3 border-t border-dark-outline-variant bg-dark-surface-container-low flex flex-wrap items-center gap-2">
          {DEMO_CHAPTERS.map((ch) => (
            <button
              key={ch.label}
              type="button"
              onClick={() => jumpTo(ch.time)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-dark-outline-variant bg-dark-surface-container-lowest text-body-sm text-dark-on-surface hover:border-metallic-gold hover:text-metallic-gold transition-colors cursor-pointer"
            >
              <span className="font-label text-label-sm text-metallic-gold tabular-nums">
                {ch.display}
              </span>
              <span>{ch.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
