import React, { useMemo, useState } from 'react';
import {
  ALL_SHOW_LANGUAGES,
  getMovieLanguages,
  getTheatresForCity,
  LANGUAGE_SHORT_CODES,
} from '../data/mockData';
import type { CommunityReview, Industry, Movie } from '../types';
import { CinemaImage } from '../components/CinemaImage';

interface MovieDiscoveryViewProps {
  currentCity: string;
  movies: Movie[];
  reviews?: CommunityReview[];
  onBookMovie: (movieId: string, showtime?: string, theatreId?: string) => void;
  onOpenTheatres: () => void;
  onOpenReviews?: () => void;
  onOpenTrailer: (movie: Movie) => void;
}

const INDUSTRY_FILTERS: { id: Industry; label: string }[] = [
  { id: 'all', label: 'All Industries' },
  { id: 'hollywood', label: 'Hollywood' },
  { id: 'kollywood', label: 'Kollywood' },
  { id: 'bollywood', label: 'Bollywood' },
];

export const MovieDiscoveryView: React.FC<MovieDiscoveryViewProps> = ({
  currentCity,
  movies,
  reviews = [],
  onBookMovie,
  onOpenTheatres,
  onOpenReviews,
  onOpenTrailer,
}) => {
  const [searchQuery, setSearchQuery] = useState(
    'Sci-fi thriller under 2h 30m in IMAX Laser tonight'
  );
  const [statusTab, setStatusTab] = useState<'now_showing' | 'upcoming'>('now_showing');
  const [industry, setIndustry] = useState<Industry>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [activeSearchBanner, setActiveSearchBanner] = useState<string | null>(null);

  const heroMovie = movies.find((m) => m.id === 'eclipse-horizon') || movies[0];
  const heroLangs = getMovieLanguages(heroMovie);
  const cityTheatres = getTheatresForCity(currentCity);

  const gridMovies = useMemo(() => {
    return movies.filter((m) => {
      if (statusTab === 'now_showing' && m.id === 'eclipse-horizon' && languageFilter === 'all') return false;
      if (m.status !== statusTab) return false;
      if (industry !== 'all' && m.industry !== industry) return false;
      if (languageFilter !== 'all') {
        const langs = getMovieLanguages(m);
        if (!langs.all.includes(languageFilter)) return false;
      }
      return true;
    });
  }, [movies, statusTab, industry, languageFilter]);

  const handleFindShows = () => {
    const q = searchQuery.toLowerCase();
    if (q.includes('kollywood') || q.includes('action')) setIndustry('kollywood');
    else if (q.includes('bollywood') || q.includes('romance')) setIndustry('bollywood');
    else if (q.includes('sci-fi') || q.includes('imax') || q.includes('noir')) setIndustry('hollywood');
    else setIndustry('all');
    setStatusTab('now_showing');
    setActiveSearchBanner(`Showing best matches in ${currentCity} for "${searchQuery.trim()}"`);
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-7 animate-view-in">
      {/* AI Natural-Language & Mood Discovery Bar */}
      <section
        aria-label="AI Movie Discovery Search"
        className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4 flex-1">
          <span className="material-symbols-outlined text-metallic-gold text-headline-md shrink-0" aria-hidden="true">
            manage_search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setActiveSearchBanner(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleFindShows()}
            aria-label="Search movies by mood, natural language, or theatre"
            className="w-full bg-transparent border-0 focus:outline-none focus:ring-0 font-body text-body-md text-dark-on-surface placeholder-dark-on-surface-variant"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-metallic-gold text-on-metallic-gold font-label text-label-sm">
            SEMANTIC MATCH · 98%
          </span>
          <button
            type="button"
            onClick={handleFindShows}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary transition-colors cursor-pointer font-label text-label-lg"
          >
            Find Shows
          </button>
        </div>
      </section>

      {activeSearchBanner && (
        <div className="-mt-4 px-4 py-2 rounded bg-dark-surface-container-high border border-metallic-gold/50 flex items-center justify-between gap-3">
          <span className="font-body text-body-sm text-metallic-gold">{activeSearchBanner}</span>
          <button
            type="button"
            onClick={() => {
              setActiveSearchBanner(null);
              setIndustry('all');
            }}
            className="font-label text-label-sm text-dark-on-surface-variant hover:text-dark-on-surface cursor-pointer"
          >
            Reset Filter
          </button>
        </div>
      )}

      {/* Hero Premiere Spotlight */}
      <section
        aria-label="Featured Premiere"
        className="relative rounded-lg overflow-hidden border border-dark-outline-variant bg-midnight-black"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 relative min-h-[320px] lg:min-h-[400px]">
            <CinemaImage
              src={heroMovie.poster}
              alt={`${heroMovie.title} spacecraft descending over crimson and gold ocean`}
              fallbackTitle={heroMovie.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-midnight-black/30 via-transparent to-midnight-black" />
          </div>

          <div className="lg:col-span-5 p-6 lg:p-8 flex flex-col justify-between gap-6 bg-dark-surface-container-lowest">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center px-2.5 py-1 rounded-sm bg-metallic-gold text-on-metallic-gold font-label text-label-sm">
                  3D SEAT PREVIEW READY
                </span>
                <span className="px-2.5 py-1 rounded-sm bg-dark-surface-container-high border border-dark-outline-variant font-label text-label-sm text-dark-on-surface">
                  {heroMovie.format.toUpperCase()}
                </span>
              </div>

              <h1 className="font-display text-display-lg text-dark-on-surface text-balance">
                {heroMovie.title.toUpperCase()}
              </h1>
              <p className="font-editorial text-editorial-md text-metallic-gold">
                {heroMovie.tagline}
              </p>
              <p className="font-body text-body-md text-dark-on-surface-variant max-w-prose">
                Hollywood · {heroMovie.genre} · {heroMovie.duration} · {heroMovie.ageRating} · TMDB{' '}
                {heroMovie.rating} ★ ({heroMovie.reviewsCount})
              </p>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2 py-0.5 rounded-sm bg-dark-surface-container-high border border-metallic-gold/60 font-label text-[11px] text-metallic-gold">
                  {heroLangs.original} (Original)
                </span>
                {heroLangs.dubbed.length > 0 && (
                  <span className="px-2 py-0.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant font-body text-[12px] text-dark-on-surface-variant">
                    Dubbed: {heroLangs.dubbed.join(' · ')}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 text-body-sm text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-success text-title-md" aria-hidden="true">
                  verified
                </span>
                <span>Instant QR Ticket · Pre-Order Snacks · Smart Parking Pass</span>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => onBookMovie(heroMovie.id)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary transition-colors cursor-pointer font-label text-label-lg"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    event_seat
                  </span>
                  <span>Select Seats &amp; 3D View</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenTrailer(heroMovie)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded border border-metallic-gold bg-dark-surface-container-low text-metallic-gold hover:bg-dark-surface-container-high transition-colors cursor-pointer font-label text-label-lg"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    play_arrow
                  </span>
                  <span>Watch Trailer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Industry & Status Filter Controls + Movie Grid */}
      <section aria-label="Now Showing Movies" className="flex flex-col gap-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <h2 className="font-headline text-headline-lg text-dark-on-surface">
              {statusTab === 'now_showing' ? 'NOW SHOWING IN ' : 'UPCOMING IN '}
              {currentCity.toUpperCase()}
            </h2>
            <div
              role="tablist"
              aria-label="Release status"
              className="inline-flex p-1 rounded bg-dark-surface-container-low border border-dark-outline-variant gap-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={statusTab === 'now_showing'}
                onClick={() => setStatusTab('now_showing')}
                className={`px-4 py-1.5 rounded-sm font-label text-label-lg transition-colors cursor-pointer ${
                  statusTab === 'now_showing'
                    ? 'bg-cinema-red text-on-cinema-red'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                Now Showing
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={statusTab === 'upcoming'}
                onClick={() => setStatusTab('upcoming')}
                className={`px-4 py-1.5 rounded-sm font-label text-label-lg transition-colors cursor-pointer ${
                  statusTab === 'upcoming'
                    ? 'bg-cinema-red text-on-cinema-red'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                Upcoming
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {INDUSTRY_FILTERS.map((f) => {
              const active = industry === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setIndustry(f.id)}
                  className={`px-4 py-1.5 rounded-full border font-label text-label-lg transition-colors cursor-pointer ${
                    active
                      ? 'bg-cinema-red text-on-cinema-red border-cinema-red'
                      : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Audio & Regional Dubbed Language Filter */}
        <div className="flex items-center gap-2 flex-wrap -mt-2">
          <span className="font-label text-[11px] text-dark-on-surface-variant mr-1">
            LANGUAGE / DUB:
          </span>
          <button
            type="button"
            aria-pressed={languageFilter === 'all'}
            onClick={() => setLanguageFilter('all')}
            className={`px-3 py-1 rounded border font-label text-[11px] cursor-pointer transition-colors ${
              languageFilter === 'all'
                ? 'bg-metallic-gold border-metallic-gold text-on-metallic-gold'
                : 'bg-dark-surface-container-low border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
            }`}
          >
            All Languages
          </button>
          {ALL_SHOW_LANGUAGES.map((lang) => {
            const active = languageFilter === lang;
            return (
              <button
                key={lang}
                type="button"
                aria-pressed={active}
                onClick={() => setLanguageFilter(lang)}
                className={`px-3 py-1 rounded border font-label text-[11px] cursor-pointer transition-colors ${
                  active
                    ? 'bg-metallic-gold border-metallic-gold text-on-metallic-gold'
                    : 'bg-dark-surface-container-low border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                }`}
              >
                {lang}
              </button>
            );
          })}
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 gap-5 items-stretch ${
            gridMovies.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
          }`}
        >
          {gridMovies.map((movie) => {
            const isAiPick = movie.badgeVariant === 'gold';
            const langs = getMovieLanguages(movie);
            return (
              <article
                key={movie.id}
                className={`h-full rounded-md bg-dark-surface-container-low border transition-colors overflow-hidden flex flex-col ${
                  isAiPick
                    ? 'border-metallic-gold'
                    : 'border-dark-outline-variant hover:border-metallic-gold'
                }`}
              >
                <div className="relative aspect-[2/3] bg-midnight-black">
                  <CinemaImage
                    src={movie.poster}
                    alt={`${movie.title} film poster`}
                    fallbackTitle={movie.title}
                    className="w-full h-full object-cover"
                  />
                  {movie.badge && (
                    <span
                      className={`absolute top-3 left-3 px-2 py-1 rounded-sm font-label text-label-sm ${
                        isAiPick
                          ? 'bg-metallic-gold text-on-metallic-gold'
                          : 'bg-midnight-black/90 border border-metallic-gold text-metallic-gold'
                      }`}
                    >
                      {movie.badge}
                    </span>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="flex flex-col gap-1.5">
                    <h3 className="font-title text-title-lg text-dark-on-surface">{movie.title}</h3>
                    <p className="font-body text-body-sm text-dark-on-surface-variant">
                      {movie.genre} · {movie.duration} · {movie.format}
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-1.5 py-0.5 rounded-sm bg-dark-surface-container-high border border-metallic-gold/50 font-label text-[10px] text-metallic-gold">
                        {langs.original}
                      </span>
                      {langs.dubbed.length > 0 && (
                        <span className="font-body text-[11px] text-dark-on-surface-variant">
                          Dub: {langs.dubbed.map((d) => LANGUAGE_SHORT_CODES[d] || d).join(', ')}
                        </span>
                      )}
                    </div>
                    <p className="font-body text-body-sm text-metallic-gold tabular-nums">
                      {movie.status === 'now_showing'
                        ? `${movie.rating} ★ · ${movie.showsCount} Shows Nearby`
                        : movie.releaseDate}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onBookMovie(movie.id)}
                    className="w-full py-2.5 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-lg transition-colors cursor-pointer"
                  >
                    {movie.status === 'now_showing' ? 'Book Tickets' : 'Preview & Pre-Book'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {gridMovies.length === 0 && (
          <div className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-10 text-center flex flex-col items-center gap-3">
            <p className="font-title text-title-md text-dark-on-surface">
              No titles match this industry or language filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setIndustry('all');
                setLanguageFilter('all');
              }}
              className="px-4 py-2 rounded border border-metallic-gold text-metallic-gold font-label text-label-lg cursor-pointer"
            >
              Show All Movies
            </button>
          </div>
        )}
      </section>

      {/* Theatre Comparison Strip */}
      <section aria-label="Featured Theatres" className="flex flex-col gap-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-headline text-headline-md text-dark-on-surface">
            THEATRES IN {currentCity.toUpperCase()} ({cityTheatres.length})
          </h2>
          <button
            type="button"
            onClick={onOpenTheatres}
            className="font-body text-body-sm text-metallic-gold hover:underline cursor-pointer"
          >
            View All {cityTheatres.length} {currentCity} Venues &amp; Map →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {cityTheatres.slice(0, 6).map((t) => (
            <article
              key={t.id}
              className="h-full rounded-md bg-dark-surface-container-low border border-dark-outline-variant hover:border-metallic-gold transition-colors p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-title text-title-md text-dark-on-surface">{t.shortName}</h3>
                  <span className="font-label text-label-sm text-success tabular-nums shrink-0">
                    {t.distanceKm} km
                  </span>
                </div>
                <span className="self-start px-2 py-0.5 rounded-sm bg-dark-surface-container-high border border-dark-outline-variant font-label text-[11px] text-metallic-gold tabular-nums">
                  {t.sizeLabel} · {t.seatCapacity} SEATS · {t.screensCount}{' '}
                  {t.screensCount === 1 ? 'SCREEN' : 'SCREENS'}
                </span>
                <p className="font-body text-body-sm text-dark-on-surface-variant">{t.facilities}</p>
                <p className="font-body text-body-sm text-dark-on-surface-variant/75">{t.address}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {t.showtimes.slice(0, 5).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onBookMovie('eclipse-horizon', st, t.id)}
                    className="px-2 py-1 rounded-sm bg-dark-surface-container-high border border-transparent hover:border-metallic-gold font-label text-[11px] tabular-nums text-dark-on-surface cursor-pointer transition-colors"
                  >
                    {st}
                  </button>
                ))}
                {t.showtimes.length > 5 && (
                  <button
                    type="button"
                    onClick={onOpenTheatres}
                    className="px-2 py-1 rounded-sm font-label text-[11px] text-metallic-gold hover:underline cursor-pointer"
                  >
                    +{t.showtimes.length - 5} more
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Audience Reviews Preview Strip */}
      {reviews.length > 0 && (
        <section aria-label="Audience Reviews" className="flex flex-col gap-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="font-headline text-headline-md text-dark-on-surface">
                MOVIE &amp; THEATRE REVIEWS
              </h2>
              <span className="font-body text-body-sm text-dark-on-surface-variant">
                Verified audience feedback on sound, screens, seats, snacks &amp; parking
              </span>
            </div>
            {onOpenReviews && (
              <button
                type="button"
                onClick={onOpenReviews}
                className="px-4 py-2 rounded border border-metallic-gold text-metallic-gold hover:bg-dark-surface-container-high font-label text-label-sm cursor-pointer"
              >
                Read &amp; Write Reviews →
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {reviews.slice(0, 3).map((r) => (
              <article
                key={r.id}
                className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant hover:border-metallic-gold transition-colors p-4 flex flex-col justify-between gap-2.5"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-sm bg-dark-surface-container-high font-label text-[10px] text-metallic-gold uppercase">
                      {r.targetType} · {r.targetName}
                    </span>
                    <span className="font-label text-label-sm text-metallic-gold tabular-nums shrink-0">
                      {r.rating}.0 ★
                    </span>
                  </div>
                  <h3 className="font-title text-title-md text-dark-on-surface">{r.title}</h3>
                  <p className="font-body text-body-sm text-dark-on-surface-variant line-clamp-2">
                    {r.comment}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-label text-dark-on-surface-variant pt-2 border-t border-dark-outline-variant/50">
                  <span>{r.author} · {r.city}</span>
                  <span className="text-success tabular-nums">{r.helpfulCount} Helpful</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
