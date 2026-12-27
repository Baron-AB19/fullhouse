import React, { useMemo, useState } from 'react';
import {
  MOVIE_HIGHLIGHT_TAGS,
  THEATRE_HIGHLIGHT_TAGS,
} from '../data/reviewsData';
import type { CommunityReview, Movie, Theatre } from '../types';

interface ReviewsViewProps {
  currentCity: string;
  userName: string;
  movies: Movie[];
  cityTheatres: Theatre[];
  reviews: CommunityReview[];
  helpfulReviewIds: string[];
  onAddReview: (review: Omit<CommunityReview, 'id' | 'createdAt' | 'helpfulCount'>) => void;
  onToggleHelpful: (reviewId: string) => void;
  onDeleteReview: (reviewId: string) => void;
  onBookMovie: (movieId: string) => void;
  onOpenTheatres: () => void;
}

type TypeFilter = 'all' | 'movie' | 'theatre';
type SortOption = 'recent' | 'highest' | 'helpful';

export const ReviewsView: React.FC<ReviewsViewProps> = ({
  currentCity,
  userName,
  movies,
  cityTheatres,
  reviews,
  helpfulReviewIds,
  onAddReview,
  onToggleHelpful,
  onDeleteReview,
  onBookMovie,
  onOpenTheatres,
}) => {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [cityScope, setCityScope] = useState<'all' | 'city'>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTarget, setSelectedTarget] = useState<string>('all');
  const [revealedSpoilers, setRevealedSpoilers] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Write Review Modal state
  const [writeOpen, setWriteOpen] = useState(false);
  const [draftType, setDraftType] = useState<'movie' | 'theatre'>('movie');
  const [draftTargetId, setDraftTargetId] = useState<string>(movies[0]?.id || '');
  const [draftRating, setDraftRating] = useState<number>(5);
  const [draftAspectScores, setDraftAspectScores] = useState<[number, number, number]>([5, 5, 5]);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftComment, setDraftComment] = useState('');
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [draftSpoiler, setDraftSpoiler] = useState(false);
  const [draftAnonymous, setDraftAnonymous] = useState(true);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const openWriteModal = (presetType: 'movie' | 'theatre' = 'movie') => {
    setDraftType(presetType);
    setDraftTargetId(
      presetType === 'movie' ? movies[0]?.id || '' : cityTheatres[0]?.id || ''
    );
    setDraftRating(5);
    setDraftAspectScores([5, 5, 5]);
    setDraftTitle('');
    setDraftComment('');
    setDraftTags([]);
    setDraftSpoiler(false);
    setWriteOpen(true);
  };

  const stats = useMemo(() => {
    const total = reviews.length;
    const avg =
      total > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / total : 0;
    const movieReviews = reviews.filter((r) => r.targetType === 'movie');
    const theatreReviews = reviews.filter((r) => r.targetType === 'theatre');
    const verifiedCount = reviews.filter((r) => r.verifiedBooking).length;

    const topMovie = (() => {
      const map = new Map<string, { name: string; id: string; sum: number; count: number }>();
      movieReviews.forEach((r) => {
        const cur = map.get(r.targetId) || { name: r.targetName, id: r.targetId, sum: 0, count: 0 };
        cur.sum += r.rating;
        cur.count += 1;
        map.set(r.targetId, cur);
      });
      return [...map.values()].sort((a, b) => b.sum / b.count - a.sum / a.count)[0];
    })();

    const topTheatre = (() => {
      const map = new Map<string, { name: string; id: string; sum: number; count: number; city: string }>();
      theatreReviews.forEach((r) => {
        const cur = map.get(r.targetId) || { name: r.targetName, id: r.targetId, sum: 0, count: 0, city: r.city };
        cur.sum += r.rating;
        cur.count += 1;
        map.set(r.targetId, cur);
      });
      return [...map.values()].sort((a, b) => b.sum / b.count - a.sum / a.count)[0];
    })();

    const dist = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => r.rating === star).length,
      pct: total > 0 ? Math.round((reviews.filter((r) => r.rating === star).length / total) * 100) : 0,
    }));

    const aspectTotals = new Map<string, { sum: number; count: number }>();
    theatreReviews.forEach((r) => {
      r.aspects.forEach((a) => {
        const cur = aspectTotals.get(a.label) || { sum: 0, count: 0 };
        cur.sum += a.score;
        cur.count += 1;
        aspectTotals.set(a.label, cur);
      });
    });
    const theatreAspects = [...aspectTotals.entries()].map(([label, v]) => ({
      label,
      avg: (v.sum / v.count).toFixed(1),
      pct: Math.round((v.sum / v.count / 5) * 100),
    }));

    return {
      total,
      avg: avg.toFixed(1),
      movieCount: movieReviews.length,
      theatreCount: theatreReviews.length,
      verifiedCount,
      topMovie,
      topTheatre,
      dist,
      theatreAspects,
    };
  }, [reviews]);

  const targetOptions = useMemo(() => {
    const seen = new Map<string, { id: string; name: string; type: 'movie' | 'theatre' }>();
    reviews.forEach((r) => {
      if (typeFilter !== 'all' && r.targetType !== typeFilter) return;
      if (!seen.has(r.targetId)) {
        seen.set(r.targetId, { id: r.targetId, name: r.targetName, type: r.targetType });
      }
    });
    return [...seen.values()];
  }, [reviews, typeFilter]);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = reviews.filter((r) => {
      if (typeFilter !== 'all' && r.targetType !== typeFilter) return false;
      if (cityScope === 'city' && r.city !== currentCity) return false;
      if (minRating > 0 && r.rating < minRating) return false;
      if (selectedTarget !== 'all' && r.targetId !== selectedTarget) return false;
      if (q) {
        const hay = `${r.targetName} ${r.title} ${r.comment} ${r.author} ${r.city} ${r.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sortBy === 'highest') return [...list].sort((a, b) => b.rating - a.rating || b.helpfulCount - a.helpfulCount);
    if (sortBy === 'helpful') return [...list].sort((a, b) => b.helpfulCount - a.helpfulCount);
    return list;
  }, [reviews, typeFilter, cityScope, currentCity, minRating, selectedTarget, searchQuery, sortBy]);

  const aspectLabels =
    draftType === 'movie'
      ? ['Story', 'Visuals', 'Sound']
      : ['Screen & Sound', 'Comfort', 'Food & Parking'];

  const highlightTagPool =
    draftType === 'movie' ? MOVIE_HIGHLIGHT_TAGS : THEATRE_HIGHLIGHT_TAGS;

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = draftTitle.trim();
    const cleanComment = draftComment.trim();
    if (!cleanTitle || !cleanComment) return;

    const targetObj =
      draftType === 'movie'
        ? movies.find((m) => m.id === draftTargetId) || movies[0]
        : cityTheatres.find((t) => t.id === draftTargetId) || cityTheatres[0];

    const targetName =
      draftType === 'movie'
        ? (targetObj as Movie).title
        : (targetObj as Theatre).shortName;

    onAddReview({
      targetType: draftType,
      targetId: targetObj.id,
      targetName,
      city: currentCity,
      author: draftAnonymous ? 'Verified Guest' : userName || 'Cinema Guest',
      rating: draftRating,
      title: cleanTitle,
      comment: cleanComment,
      verifiedBooking: true,
      isUserOwned: true,
      spoiler: draftType === 'movie' ? draftSpoiler : false,
      tags: draftTags.length > 0 ? draftTags : [highlightTagPool[0]],
      aspects: aspectLabels.map((label, idx) => ({
        label,
        score: draftAspectScores[idx],
      })),
    });

    setWriteOpen(false);
    showToast(`Review posted for ${targetName}! +25 loyalty points earned.`);
  };

  const toggleDraftTag = (tag: string) => {
    setDraftTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length < 3 ? [...prev, tag] : prev
    );
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5 animate-view-in">
      {/* Compact Hero Banner */}
      <section className="rounded-lg bg-dark-surface-container-low border border-metallic-gold/60 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-sm bg-metallic-gold text-on-metallic-gold font-label text-label-sm">
              VERIFIED AUDIENCE VOICE
            </span>
            <span className="font-label text-label-sm text-success tabular-nums">
              {stats.verifiedCount} VERIFIED TICKET REVIEWS
            </span>
          </div>
          <h1 className="font-headline text-headline-lg text-dark-on-surface">
            MOVIE &amp; THEATRE REVIEWS
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant max-w-2xl">
            Honest ratings on movies, Dolby Atmos sound, screen brightness, recliner comfort, food counters, and parking across {currentCity} and partner cities.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => openWriteModal('movie')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-lg cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              rate_review
            </span>
            <span>Review a Movie</span>
          </button>
          <button
            type="button"
            onClick={() => openWriteModal('theatre')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded border border-metallic-gold bg-dark-surface-container-high text-metallic-gold hover:bg-dark-surface-container-highest font-label text-label-lg cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              theaters
            </span>
            <span>Review a Theatre</span>
          </button>
        </div>
      </section>

      {feedback && (
        <div className="px-4 py-2.5 rounded bg-dark-surface-container-high border border-success text-success font-body text-body-sm flex items-center justify-between gap-2">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-label text-label-sm cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4-Card Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
          <span className="font-label text-label-sm text-dark-on-surface-variant">
            COMMUNITY AVERAGE
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-headline text-headline-md text-metallic-gold tabular-nums">
              {stats.avg} ★
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
              / 5.0 ({stats.total} reviews)
            </span>
          </div>
          <span className="font-body text-body-sm text-success">
            {stats.movieCount} Movies · {stats.theatreCount} Theatres
          </span>
        </article>

        <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col justify-between gap-1">
          <span className="font-label text-label-sm text-dark-on-surface-variant">
            TOP-RATED MOVIE
          </span>
          <span className="font-title text-title-lg text-dark-on-surface truncate">
            {stats.topMovie ? stats.topMovie.name : '—'}
          </span>
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-metallic-gold tabular-nums">
              {stats.topMovie ? `${(stats.topMovie.sum / stats.topMovie.count).toFixed(1)} ★ AVG` : 'No data'}
            </span>
            {stats.topMovie && (
              <button
                type="button"
                onClick={() => onBookMovie(stats.topMovie!.id)}
                className="font-label text-label-sm text-cinema-red hover:underline cursor-pointer"
              >
                Book Now →
              </button>
            )}
          </div>
        </article>

        <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col justify-between gap-1">
          <span className="font-label text-label-sm text-dark-on-surface-variant">
            TOP-RATED THEATRE
          </span>
          <span className="font-title text-title-lg text-dark-on-surface truncate">
            {stats.topTheatre ? stats.topTheatre.name : '—'}
          </span>
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-success tabular-nums">
              {stats.topTheatre
                ? `${(stats.topTheatre.sum / stats.topTheatre.count).toFixed(1)} ★ · ${stats.topTheatre.city}`
                : 'No data'}
            </span>
            <button
              type="button"
              onClick={onOpenTheatres}
              className="font-label text-label-sm text-metallic-gold hover:underline cursor-pointer"
            >
              Showtimes →
            </button>
          </div>
        </article>

        <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col justify-between gap-1">
          <span className="font-label text-label-sm text-dark-on-surface-variant">
            REVIEWER REWARD
          </span>
          <span className="font-headline text-headline-md text-dark-on-surface tabular-nums">
            +25 PTS
          </span>
          <span className="font-body text-body-sm text-dark-on-surface-variant">
            Instant bonus for every movie or hall review
          </span>
        </article>
      </section>

      {/* Main Content Grid: Left Sidebar Insights + Right Review Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 4 cols: Rating Breakdown & Theatre Experience Scores */}
        <aside className="lg:col-span-4 flex flex-col gap-4 lg:sticky lg:top-24">
          <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-5 flex flex-col gap-3">
            <h2 className="font-headline text-title-lg text-dark-on-surface">
              RATING DISTRIBUTION
            </h2>
            <div className="flex flex-col gap-2">
              {stats.dist.map((d) => (
                <button
                  key={d.star}
                  type="button"
                  onClick={() => setMinRating(minRating === d.star ? 0 : d.star)}
                  className={`flex items-center gap-3 p-1.5 rounded transition-colors cursor-pointer ${
                    minRating === d.star ? 'bg-dark-surface-container-high' : 'hover:bg-dark-surface-container'
                  }`}
                >
                  <span className="w-10 font-label text-label-sm text-metallic-gold tabular-nums text-left">
                    {d.star} ★
                  </span>
                  <div className="flex-1 h-2.5 rounded-full bg-dark-surface-container-highest overflow-hidden">
                    <div
                      className="h-full bg-metallic-gold rounded-full transition-all"
                      style={{ width: `${d.pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right font-label text-label-sm text-dark-on-surface-variant tabular-nums">
                    {d.count}
                  </span>
                </button>
              ))}
            </div>
            {minRating > 0 && (
              <button
                type="button"
                onClick={() => setMinRating(0)}
                className="self-start font-label text-label-sm text-metallic-gold hover:underline cursor-pointer"
              >
                Clear {minRating}★ filter
              </button>
            )}
          </section>

          <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-5 flex flex-col gap-3">
            <h2 className="font-headline text-title-lg text-dark-on-surface">
              THEATRE EXPERIENCE SCORES
            </h2>
            <div className="flex flex-col gap-3">
              {stats.theatreAspects.map((a) => (
                <div key={a.label} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-body-sm">
                    <span className="text-dark-on-surface">{a.label}</span>
                    <span className="font-label text-label-sm text-success tabular-nums">
                      {a.avg} / 5.0
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-dark-surface-container-highest overflow-hidden">
                    <div
                      className="h-full bg-success rounded-full"
                      style={{ width: `${a.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-5 flex flex-col gap-3">
            <h2 className="font-headline text-title-lg text-dark-on-surface">
              POPULAR HIGHLIGHTS
            </h2>
            <div className="flex flex-wrap gap-2">
              {[...MOVIE_HIGHLIGHT_TAGS.slice(0, 3), ...THEATRE_HIGHLIGHT_TAGS.slice(0, 4)].map(
                (tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSearchQuery(searchQuery === tag ? '' : tag)}
                    className={`px-2.5 py-1 rounded-full border font-label text-[11px] cursor-pointer transition-colors ${
                      searchQuery === tag
                        ? 'bg-cinema-red text-on-cinema-red border-cinema-red'
                        : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                    }`}
                  >
                    {tag}
                  </button>
                )
              )}
            </div>
          </section>
        </aside>

        {/* Right 8 cols: Filters & Review Feed */}
        <section className="lg:col-span-8 flex flex-col gap-4">
          {/* Filter Toolbar */}
          <div className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded bg-dark-surface-container border border-dark-outline-variant gap-1">
                {(
                  [
                    { id: 'all', label: `All (${reviews.length})` },
                    { id: 'movie', label: `Movies (${stats.movieCount})` },
                    { id: 'theatre', label: `Theatres (${stats.theatreCount})` },
                  ] as { id: TypeFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setTypeFilter(tab.id);
                      setSelectedTarget('all');
                    }}
                    className={`px-3 py-1.5 rounded-sm font-label text-label-sm cursor-pointer transition-colors ${
                      typeFilter === tab.id
                        ? 'bg-cinema-red text-on-cinema-red'
                        : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex p-1 rounded bg-dark-surface-container border border-dark-outline-variant gap-1">
                <button
                  type="button"
                  onClick={() => setCityScope('all')}
                  className={`px-3 py-1 rounded-sm font-label text-label-sm cursor-pointer ${
                    cityScope === 'all'
                      ? 'bg-metallic-gold text-on-metallic-gold'
                      : 'text-dark-on-surface-variant'
                  }`}
                >
                  All Cities
                </button>
                <button
                  type="button"
                  onClick={() => setCityScope('city')}
                  className={`px-3 py-1 rounded-sm font-label text-label-sm cursor-pointer ${
                    cityScope === 'city'
                      ? 'bg-metallic-gold text-on-metallic-gold'
                      : 'text-dark-on-surface-variant'
                  }`}
                >
                  {currentCity}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search movie, theatre, or sound..."
                className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-body-sm text-dark-on-surface focus:outline-none focus:border-metallic-gold"
              />
              <select
                value={selectedTarget}
                onChange={(e) => setSelectedTarget(e.target.value)}
                className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-body-sm text-dark-on-surface focus:outline-none focus:border-metallic-gold"
              >
                <option value="all">All Movies &amp; Theatres</option>
                {targetOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    [{opt.type === 'movie' ? 'Movie' : 'Theatre'}] {opt.name}
                  </option>
                ))}
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-body-sm text-dark-on-surface focus:outline-none focus:border-metallic-gold"
              >
                <option value="recent">Sort: Most Recent</option>
                <option value="highest">Sort: Highest Rated</option>
                <option value="helpful">Sort: Most Helpful</option>
              </select>
            </div>
          </div>

          {/* Review Cards Grid */}
          {filteredReviews.length === 0 ? (
            <div className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-8 text-center flex flex-col items-center gap-3">
              <p className="font-title text-title-md text-dark-on-surface">
                No reviews match these filters yet.
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setTypeFilter('all');
                    setCityScope('all');
                    setMinRating(0);
                    setSelectedTarget('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 rounded border border-dark-outline-variant text-dark-on-surface font-label text-label-sm cursor-pointer"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={() => openWriteModal(typeFilter === 'theatre' ? 'theatre' : 'movie')}
                  className="px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-sm cursor-pointer"
                >
                  Write First Review
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              {filteredReviews.map((review) => {
                const isHelpful = helpfulReviewIds.includes(review.id);
                const isSpoilerHidden = Boolean(review.spoiler && !revealedSpoilers.includes(review.id));
                return (
                  <article
                    key={review.id}
                    className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant hover:border-metallic-gold/70 transition-colors p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-sm font-label text-[10px] ${
                                review.targetType === 'movie'
                                  ? 'bg-cinema-red/20 text-cinema-red border border-cinema-red/40'
                                  : 'bg-metallic-gold/20 text-metallic-gold border border-metallic-gold/40'
                              }`}
                            >
                              {review.targetType === 'movie' ? 'MOVIE' : 'THEATRE'}
                            </span>
                            <span className="font-title text-body-md font-semibold text-dark-on-surface truncate">
                              {review.targetName}
                            </span>
                          </div>
                          <span className="font-body text-[12px] text-dark-on-surface-variant">
                            by {review.author} · {review.city} · {review.createdAt}
                          </span>
                        </div>
                        <span className="shrink-0 px-2 py-1 rounded bg-dark-surface-container-high border border-metallic-gold/50 font-label text-label-sm text-metallic-gold tabular-nums">
                          {review.rating}.0 ★
                        </span>
                      </div>

                      <h3 className="font-title text-title-md text-dark-on-surface">
                        {review.title}
                      </h3>

                      {isSpoilerHidden ? (
                        <div className="p-3 rounded bg-dark-surface-container border border-dark-outline-variant flex items-center justify-between gap-2">
                          <span className="font-body text-body-sm text-warning">
                            Contains minor plot spoiler
                          </span>
                          <button
                            type="button"
                            onClick={() => setRevealedSpoilers((p) => [...p, review.id])}
                            className="font-label text-label-sm text-metallic-gold hover:underline cursor-pointer"
                          >
                            Reveal
                          </button>
                        </div>
                      ) : (
                        <p className="font-body text-body-sm text-dark-on-surface-variant leading-relaxed">
                          {review.comment}
                        </p>
                      )}

                      {/* Aspect Scores */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {review.aspects.map((a) => (
                          <span
                            key={a.label}
                            className="px-2 py-0.5 rounded bg-dark-surface-container-high text-[11px] font-label text-dark-on-surface tabular-nums"
                          >
                            {a.label}: <span className="text-metallic-gold">{a.score}/5</span>
                          </span>
                        ))}
                      </div>

                      {/* Tags */}
                      {review.tags.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {review.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-full border border-dark-outline-variant text-[10px] font-label text-dark-on-surface-variant"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-dark-outline-variant/60 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleHelpful(review.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border font-label text-[11px] tabular-nums cursor-pointer transition-colors ${
                            isHelpful
                              ? 'bg-success/15 border-success text-success'
                              : 'border-dark-outline-variant text-dark-on-surface-variant hover:border-metallic-gold'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                            thumb_up
                          </span>
                          <span>Helpful ({review.helpfulCount})</span>
                        </button>
                        {review.verifiedBooking && (
                          <span className="inline-flex items-center gap-0.5 font-label text-[10px] text-success">
                            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                              verified
                            </span>
                            Verified
                          </span>
                        )}
                      </div>

                      {review.isUserOwned && (
                        <button
                          type="button"
                          onClick={() => onDeleteReview(review.id)}
                          className="font-label text-[11px] text-cinema-red hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Write a Review Modal */}
      {writeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-midnight-black/80 flex items-center justify-center p-4"
          onClick={() => setWriteOpen(false)}
        >
          <form
            onSubmit={handleSubmitReview}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-lg bg-dark-surface-container-lowest border border-metallic-gold p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-title-lg text-dark-on-surface">
                WRITE A {draftType.toUpperCase()} REVIEW
              </h2>
              <button
                type="button"
                onClick={() => setWriteOpen(false)}
                className="text-dark-on-surface-variant hover:text-dark-on-surface cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Switch Movie / Theatre */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraftType('movie');
                  setDraftTargetId(movies[0]?.id || '');
                  setDraftTags([]);
                }}
                className={`py-2 rounded border font-label text-label-sm cursor-pointer ${
                  draftType === 'movie'
                    ? 'bg-cinema-red text-on-cinema-red border-cinema-red'
                    : 'border-dark-outline-variant text-dark-on-surface'
                }`}
              >
                Movie Review
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftType('theatre');
                  setDraftTargetId(cityTheatres[0]?.id || '');
                  setDraftTags([]);
                }}
                className={`py-2 rounded border font-label text-label-sm cursor-pointer ${
                  draftType === 'theatre'
                    ? 'bg-cinema-red text-on-cinema-red border-cinema-red'
                    : 'border-dark-outline-variant text-dark-on-surface'
                }`}
              >
                Theatre Review
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm text-dark-on-surface-variant">
                Select {draftType === 'movie' ? 'Movie' : `Theatre (${currentCity})`}
              </label>
              <select
                value={draftTargetId}
                onChange={(e) => setDraftTargetId(e.target.value)}
                className="rounded bg-dark-surface-container-low border border-dark-outline-variant px-3 py-2 text-body-sm text-dark-on-surface focus:outline-none focus:border-metallic-gold"
              >
                {draftType === 'movie'
                  ? movies.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({m.format})
                      </option>
                    ))
                  : cityTheatres.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.shortName} · {t.sizeLabel}
                      </option>
                    ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm text-dark-on-surface-variant">
                Overall Rating
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setDraftRating(star)}
                    className={`text-2xl cursor-pointer ${
                      star <= draftRating ? 'text-metallic-gold' : 'text-dark-outline-variant'
                    }`}
                  >
                    ★
                  </button>
                ))}
                <span className="ml-2 font-label text-label-sm text-metallic-gold tabular-nums">
                  {draftRating}.0 / 5
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {aspectLabels.map((label, idx) => (
                <div
                  key={label}
                  className="p-2 rounded bg-dark-surface-container-low border border-dark-outline-variant flex flex-col gap-1"
                >
                  <span className="font-label text-[10px] text-dark-on-surface-variant">
                    {label}
                  </span>
                  <select
                    value={draftAspectScores[idx]}
                    onChange={(e) => {
                      const next = [...draftAspectScores] as [number, number, number];
                      next[idx] = Number(e.target.value);
                      setDraftAspectScores(next);
                    }}
                    className="bg-transparent text-body-sm text-metallic-gold font-semibold focus:outline-none"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n} className="text-midnight-black">
                        {n} / 5 ★
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm text-dark-on-surface-variant">
                Headline
              </label>
              <input
                type="text"
                required
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder={
                  draftType === 'movie'
                    ? 'e.g. Incredible visuals & bass on IMAX!'
                    : 'e.g. Clean seats, sharp laser & smooth parking'
                }
                className="rounded bg-dark-surface-container-low border border-dark-outline-variant px-3 py-2 text-body-sm text-dark-on-surface focus:outline-none focus:border-metallic-gold"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm text-dark-on-surface-variant">
                Your Review
              </label>
              <textarea
                rows={3}
                required
                value={draftComment}
                onChange={(e) => setDraftComment(e.target.value)}
                placeholder="Share honest thoughts to help other moviegoers..."
                className="rounded bg-dark-surface-container-low border border-dark-outline-variant px-3 py-2 text-body-sm text-dark-on-surface focus:outline-none focus:border-metallic-gold"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-sm text-dark-on-surface-variant">
                Highlights (pick up to 3)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {highlightTagPool.map((tag) => {
                  const selected = draftTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleDraftTag(tag)}
                      className={`px-2.5 py-1 rounded-full border font-label text-[11px] cursor-pointer ${
                        selected
                          ? 'bg-metallic-gold text-on-metallic-gold border-metallic-gold'
                          : 'border-dark-outline-variant text-dark-on-surface-variant hover:border-metallic-gold'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-4 flex-wrap">
              {draftType === 'movie' && (
                <label className="inline-flex items-center gap-2 text-body-sm text-dark-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftSpoiler}
                    onChange={(e) => setDraftSpoiler(e.target.checked)}
                  />
                  <span>Contains plot spoiler</span>
                </label>
              )}
              <label className="inline-flex items-center gap-2 text-body-sm text-dark-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftAnonymous}
                  onChange={(e) => setDraftAnonymous(e.target.checked)}
                />
                <span>Post anonymously (hide my name)</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-dark-outline-variant">
              <button
                type="button"
                onClick={() => setWriteOpen(false)}
                className="px-4 py-2 rounded border border-dark-outline-variant text-dark-on-surface font-label text-label-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-sm cursor-pointer"
              >
                Post Review (+25 PTS)
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};
