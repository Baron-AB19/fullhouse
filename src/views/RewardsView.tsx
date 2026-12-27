import React, { useState } from 'react';
import { CinemaImage } from '../components/CinemaImage';
import { IMAGES } from '../data/mockData';
import type { BookingRecord, RewardRedemption } from '../types';

interface RewardsViewProps {
  currentCity: string;
  loyaltyPoints: number;
  redeemedVouchers: RewardRedemption[];
  watchlistNotifyIds: string[];
  history: BookingRecord[];
  onRedeem: (title: string, cost: number) => void;
  onToggleNotify: (movieId: string) => void;
  onBookMovie: (movieId: string) => void;
  onOpenReviews?: () => void;
  onOpenPass: (booking: BookingRecord) => void;
  onUpdateReview: (bookingId: string, rating: number, review: string) => void;
}

const REWARD_OPTIONS = [
  { cost: 500, title: 'Free 4W Parking' },
  { cost: 900, title: 'Popcorn Combo' },
  { cost: 1500, title: 'IMAX Upgrade' },
];

const WATCHLIST_ITEMS = [
  {
    id: 'eclipse-horizon',
    title: 'Eclipse Horizon',
    meta: '98% AI MATCH · NOW SHOWING',
    metaTone: 'text-success',
    poster: IMAGES.scifi,
    upcoming: false,
  },
  {
    id: 'vazhiye-veeran',
    title: 'Kaveri Chronicles',
    meta: '94% AI MATCH · KOLLYWOOD',
    metaTone: 'text-metallic-gold',
    poster: IMAGES.kollywood,
    upcoming: false,
  },
  {
    id: 'midnight-sovereign',
    title: 'Midnight Sovereign',
    meta: 'RELEASING NEXT FRIDAY',
    metaTone: 'text-dark-on-surface-variant',
    poster: IMAGES.hollywood,
    upcoming: true,
  },
  {
    id: 'darbar-e-ishq',
    title: 'Royal Mirage',
    meta: '91% AI MATCH · BOLLYWOOD',
    metaTone: 'text-success',
    poster: IMAGES.bollywood,
    upcoming: false,
  },
];

export const RewardsView: React.FC<RewardsViewProps> = ({
  currentCity,
  loyaltyPoints,
  redeemedVouchers,
  watchlistNotifyIds,
  history,
  onRedeem,
  onToggleNotify,
  onBookMovie,
  onOpenReviews,
  onOpenPass,
  onUpdateReview,
}) => {
  const [editingBooking, setEditingBooking] = useState<BookingRecord | null>(null);
  const [draftRating, setDraftRating] = useState<number>(5);
  const [draftReview, setDraftReview] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const toPlatinum = Math.max(0, 3000 - loyaltyPoints);
  const progressPct = Math.min(100, Math.round((loyaltyPoints / 3000) * 100));

  const handleRedeemClick = (title: string, cost: number) => {
    if (loyaltyPoints < cost) {
      setFeedback(`Need ${cost - loyaltyPoints} more points to redeem ${title}.`);
      return;
    }
    onRedeem(title, cost);
    setFeedback(`Redeemed "${title}"! Your voucher code appears below.`);
  };

  const openEditReview = (b: BookingRecord) => {
    setEditingBooking(b);
    setDraftRating(b.userRating || 5);
    setDraftReview(b.userReview || '');
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-6 animate-view-in">
      {/* Loyalty Tier Hero Banner */}
      <section className="rounded-lg bg-dark-surface-container-low border border-metallic-gold p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-metallic-gold text-on-metallic-gold font-label text-label-sm">
              {loyaltyPoints >= 3000
                ? 'PLATINUM PREMIERE MEMBER'
                : loyaltyPoints >= 1000
                  ? 'GOLD PREMIERE MEMBER'
                  : loyaltyPoints > 0
                    ? 'SILVER MEMBER'
                    : 'NEW MEMBER'}
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
              {toPlatinum > 0 ? `${toPlatinum.toLocaleString('en-IN')} pts to Platinum` : 'Top Tier Unlocked'}
            </span>
          </div>
          <h1 className="font-headline text-headline-lg text-dark-on-surface tabular-nums">
            {loyaltyPoints.toLocaleString('en-IN')} FULL HOUSE POINTS
          </h1>
          <div className="w-full h-2.5 rounded-full bg-dark-surface-container-highest overflow-hidden">
            <div
              className="h-full bg-metallic-gold rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            Earn points on every IMAX ticket, pre-ordered F&amp;B combo, and smart parking reservation across all 42 cities.
          </p>
          {feedback && (
            <p className="font-body text-body-sm text-metallic-gold">{feedback}</p>
          )}
        </div>

        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {REWARD_OPTIONS.map((opt) => (
            <button
              key={opt.title}
              type="button"
              onClick={() => handleRedeemClick(opt.title, opt.cost)}
              className="p-4 rounded-md bg-dark-surface-container-high border border-dark-outline-variant hover:border-metallic-gold flex flex-col items-start gap-1 text-left transition-colors cursor-pointer"
            >
              <span className="font-label text-label-sm text-metallic-gold tabular-nums">
                {opt.cost.toLocaleString('en-IN')} PTS
              </span>
              <span className="font-title text-title-md text-dark-on-surface">{opt.title}</span>
            </button>
          ))}
        </div>
      </section>

      {redeemedVouchers.length > 0 && (
        <section className="-mt-2 flex flex-col gap-3">
          <h2 className="font-label text-label-lg text-metallic-gold">ACTIVE REDEEMED VOUCHERS</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {redeemedVouchers.map((v) => (
              <div
                key={v.id}
                className="p-4 rounded-md bg-dark-surface-container-low border border-metallic-gold/60 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="font-title text-title-md text-dark-on-surface">{v.title}</p>
                  <p className="font-body text-body-sm text-dark-on-surface-variant">{v.redeemedAt}</p>
                </div>
                <span className="px-2.5 py-1 rounded bg-dark-surface-container-high font-label text-label-sm text-success tabular-nums">
                  {v.code}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Watchlist & AI Picks */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="font-headline text-headline-md text-dark-on-surface">
              YOUR WATCHLIST &amp; AI PICKS
            </h2>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Matched to {currentCity} IMAX &amp; Dolby Atmos availability
            </span>
          </div>
          <span className="font-label text-label-sm text-metallic-gold">
            {WATCHLIST_ITEMS.length} SAVED TITLES
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          {WATCHLIST_ITEMS.map((item) => {
            const notified = watchlistNotifyIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant hover:border-metallic-gold transition-colors overflow-hidden flex flex-col"
              >
                <CinemaImage
                  src={item.poster}
                  alt={`${item.title} poster`}
                  fallbackTitle={item.title}
                  className="w-full h-56 object-cover"
                />
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className={`font-label text-label-sm ${item.metaTone}`}>{item.meta}</span>
                    <h3 className="font-title text-title-md text-dark-on-surface">{item.title}</h3>
                  </div>
                  {item.upcoming ? (
                    <button
                      type="button"
                      onClick={() => onToggleNotify(item.id)}
                      className={`w-full py-2 rounded border font-label text-label-lg cursor-pointer transition-colors ${
                        notified
                          ? 'bg-metallic-gold text-on-metallic-gold border-metallic-gold'
                          : 'border-metallic-gold text-metallic-gold hover:bg-dark-surface-container-high'
                      }`}
                    >
                      {notified ? 'Alert Enabled' : 'Notify When Open'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onBookMovie(item.id)}
                      className="w-full py-2 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-lg cursor-pointer"
                    >
                      Book in {currentCity}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Booking History & Reviews */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-headline text-headline-md text-dark-on-surface">
            BOOKING HISTORY &amp; REVIEWS
          </h2>
          {onOpenReviews && (
            <button
              type="button"
              onClick={onOpenReviews}
              className="px-4 py-2 rounded border border-metallic-gold text-metallic-gold hover:bg-dark-surface-container-high font-label text-label-sm cursor-pointer"
            >
              Open Full Reviews Hub (+25 PTS) →
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {history.length === 0 && (
            <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-5 flex flex-col justify-between gap-2">
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                NO BOOKINGS YET
              </span>
              <h3 className="font-title text-title-md text-dark-on-surface">
                Start at 0 Points
              </h3>
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                Book your first show to unlock your QR pass, booking history, and loyalty points.
              </p>
            </article>
          )}
          {history.map((b) => (
            <article
              key={b.id}
              className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex items-center justify-between gap-4 flex-wrap"
            >
              <div className="flex flex-col gap-1">
                <span
                  className={`font-label text-label-sm tabular-nums ${
                    b.status === 'upcoming' ? 'text-success' : 'text-dark-on-surface-variant'
                  }`}
                >
                  {b.status === 'upcoming'
                    ? `UPCOMING · ${b.dateLabel} ${b.showtime}`
                    : `COMPLETED · ${b.dateLabel} · ${b.city.toUpperCase()}`}
                </span>
                <h3 className="font-title text-title-md text-dark-on-surface">
                  {b.movieTitle} · {b.theatreName}
                </h3>
                <span className="font-body text-body-sm tabular-nums text-dark-on-surface-variant">
                  {b.status === 'upcoming' ? (
                    `Seats ${b.seats.join(', ')} · ${b.foodItems.length > 0 ? 'Food + ' : ''}${
                      b.parkingType !== 'none' ? `${b.parkingType.toUpperCase()} Parking · ` : ''
                    }₹${b.totalPaid.toLocaleString('en-IN')}`
                  ) : (
                    <span className="text-metallic-gold">
                      Rated {b.userRating || 5} ★ · Earned +{b.pointsEarned} Points
                    </span>
                  )}
                </span>
              </div>
              {b.status === 'upcoming' ? (
                <button
                  type="button"
                  onClick={() => onOpenPass(b)}
                  className="px-4 py-2 rounded border border-metallic-gold text-metallic-gold hover:bg-dark-surface-container-high font-label text-label-sm cursor-pointer"
                >
                  Open QR Pass
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openEditReview(b)}
                  className="px-4 py-2 rounded bg-dark-surface-container-high border border-dark-outline-variant hover:border-metallic-gold text-dark-on-surface font-label text-label-sm cursor-pointer"
                >
                  Edit Review
                </button>
              )}
            </article>
          ))}
          {onOpenReviews && (
            <article className="rounded-md bg-dark-surface-container-low border border-dashed border-metallic-gold/70 p-4 flex flex-col justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-metallic-gold">
                  EARN +25 POINTS
                </span>
                <h3 className="font-title text-title-md text-dark-on-surface">
                  Review a Movie or Theatre
                </h3>
                <p className="font-body text-body-sm text-dark-on-surface-variant">
                  Rate sound, screen brightness, seats, food &amp; parking to help fellow moviegoers.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenReviews}
                className="self-start px-4 py-2 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-sm cursor-pointer"
              >
                Write a Review
              </button>
            </article>
          )}
        </div>
      </section>

      {editingBooking && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-midnight-black/80 flex items-center justify-center p-4"
          onClick={() => setEditingBooking(null)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-dark-surface-container-lowest border border-metallic-gold p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-headline text-title-lg text-dark-on-surface">
              REVIEW · {editingBooking.movieTitle.toUpperCase()}
            </h3>
            <div className="flex items-center gap-2">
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
            </div>
            <textarea
              rows={3}
              value={draftReview}
              onChange={(e) => setDraftReview(e.target.value)}
              placeholder="Share your theatre, sound, and seat experience..."
              className="w-full rounded bg-dark-surface-container-low border border-dark-outline-variant p-3 text-body-md text-dark-on-surface focus:outline-none focus:border-metallic-gold"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="px-4 py-2 rounded border border-dark-outline-variant text-dark-on-surface font-label text-label-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateReview(editingBooking.id, draftRating, draftReview);
                  setEditingBooking(null);
                }}
                className="px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg cursor-pointer"
              >
                Save Review
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
