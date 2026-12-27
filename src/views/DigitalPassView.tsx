import React, { useEffect, useState } from 'react';
import { QrCodeSvg } from '../components/QrCodeSvg';
import type { BookingRecord } from '../types';

interface DigitalPassViewProps {
  booking: BookingRecord | null;
  onBack: () => void;
  onOpenRewards: () => void;
  onOpenReviews?: () => void;
}

type PassTab = 'master' | 'entry' | 'food' | 'parking';

export const DigitalPassView: React.FC<DigitalPassViewProps> = ({
  booking,
  onBack,
  onOpenRewards,
  onOpenReviews,
}) => {
  const [activeTab, setActiveTab] = useState<PassTab>('master');
  const [savedWallet, setSavedWallet] = useState(false);
  const [showGateModal, setShowGateModal] = useState(false);
  const [countdownSec, setCountdownSec] = useState(1 * 3600 + 42 * 60 + 15);

  useEffect(() => {
    if (!booking) return;
    const id = window.setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [booking]);

  if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-dark-surface animate-view-in">
        <div className="w-full max-w-md rounded-xl bg-dark-surface-container-low border border-metallic-gold/40 p-8 text-center flex flex-col items-center gap-4">
          <span className="w-12 h-12 rounded-lg bg-dark-surface-container-high flex items-center justify-center text-metallic-gold">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              confirmation_number
            </span>
          </span>
          <h1 className="font-headline text-headline-md text-dark-on-surface">
            No Active Pass Yet
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            Book a movie to get your entry, food pickup, and parking QR pass here.
          </p>
          <div className="flex items-center gap-3 mt-1">
            <button
              type="button"
              onClick={onBack}
              className="h-10 px-5 rounded-md bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-sm cursor-pointer"
            >
              Browse Movies
            </button>
            <button
              type="button"
              onClick={onOpenRewards}
              className="h-10 px-5 rounded-md border border-metallic-gold text-metallic-gold hover:bg-dark-surface-container-high font-label text-label-sm cursor-pointer"
            >
              Rewards
            </button>
          </div>
        </div>
      </div>
    );
  }

  const formatHMS = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return [h, m, sec].map((n) => String(n).padStart(2, '0')).join(':');
  };

  const tabMeta: Record<PassTab, { label: string; caption: string; badge: string; title: string }> = {
    master: {
      label: 'Master QR (All 3)',
      caption: `${booking.id}-MASTER`,
      badge: 'UNIFIED ENTRY + F&B + PARKING',
      title: `${booking.movieTitle} (${booking.format}${booking.language ? ` · ${booking.language}${booking.audioType === 'Dubbed' ? ' Dub' : ''}` : ''})`,
    },
    entry: {
      label: 'Cinema Entry',
      caption: `${booking.id}-AUDI1`,
      badge: `${booking.audi.toUpperCase()} ENTRY · SEATS ${booking.seats.join(', ')}`,
      title: `Cinema Entry QR · ${booking.showtime}`,
    },
    food: {
      label: 'Food Pickup',
      caption: `${booking.id}-FOOD-B`,
      badge: 'EXPRESS COUNTER B · SKIP THE QUEUE',
      title: 'Concession Pickup QR · 7:15 PM',
    },
    parking: {
      label: 'Parking Gate',
      caption: `${booking.id}-PARK-B1`,
      badge: `BASEMENT ${booking.parkingBay} (${booking.parkingType.toUpperCase()})`,
      title: 'Smart Parking Gate QR',
    },
  };

  const current = tabMeta[activeTab];

  return (
    <div className="min-h-screen flex flex-col animate-view-in">
      {/* Contextual Header */}
      <header className="sticky top-0 z-30 bg-midnight-black/95 backdrop-blur border-b border-dark-outline-variant">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Discovery"
              className="shrink-0 w-10 h-10 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center text-dark-on-surface hover:border-metallic-gold transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <div className="flex flex-col">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-headline text-title-md sm:text-title-lg text-dark-on-surface">
                  {booking.movieTitle.toUpperCase()} · {booking.format.toUpperCase()}
                  {booking.language ? ` · ${booking.language.toUpperCase()}${booking.audioType === 'Dubbed' ? ' DUB' : ''}` : ''}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-success text-on-success font-label text-label-sm">
                  CONFIRMED
                </span>
              </div>
              <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
                {booking.theatreName} · {booking.city} · {booking.showtime} · Booking #{booking.id}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-dark-surface-container-high border border-metallic-gold text-metallic-gold font-label text-label-sm tabular-nums">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                schedule
              </span>
              <span>SHOWTIME IN {formatHMS(countdownSec)}</span>
            </span>
            <button
              type="button"
              onClick={onOpenRewards}
              className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded border border-metallic-gold bg-dark-surface-container-low text-metallic-gold hover:bg-dark-surface-container-high font-label text-label-lg cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                group
              </span>
              <span>Group Split ({booking.groupSplit.length})</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5 md:py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 Cols: Unified Multi-QR Digital Pass */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-metallic-gold tracking-widest">
              ALL-IN-ONE CINEMA ECOSYSTEM PASS
            </span>
            <h1 className="font-headline text-headline-lg text-dark-on-surface">
              YOUR UNIFIED DIGITAL PASS
            </h1>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Scan once per checkpoint — auditorium entry, express food counter, and smart parking gate.
            </p>
          </div>

          {/* Pass Tabs */}
          <div
            role="tablist"
            aria-label="QR Pass Modes"
            className="flex items-center gap-2 flex-wrap border-b border-dark-outline-variant pb-3"
          >
            {(['master', 'entry', 'food', 'parking'] as PassTab[]).map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 rounded font-label text-label-lg transition-colors cursor-pointer ${
                    active
                      ? 'bg-cinema-red text-on-cinema-red'
                      : 'bg-dark-surface-container-high text-dark-on-surface border border-dark-outline-variant hover:border-metallic-gold'
                  }`}
                >
                  {tabMeta[tab].label}
                </button>
              );
            })}
          </div>

          {/* Primary QR Ticket Card */}
          <article className="rounded-lg bg-dark-surface-container-low border border-metallic-gold p-6 flex flex-col md:flex-row gap-6 items-center md:items-stretch">
            <div className="shrink-0 w-52 bg-on-cinema-red rounded-md p-4 flex flex-col items-center justify-center gap-2 border border-metallic-gold">
              <QrCodeSvg value={current.caption} className="w-40 h-40" ariaLabel={current.caption} />
              <span className="font-label text-label-sm text-midnight-black tabular-nums">
                {current.caption}
              </span>
            </div>

            <div className="flex-1 flex flex-col justify-between gap-4 w-full">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-label text-label-sm text-metallic-gold">{current.badge}</span>
                  <span className="font-label text-label-sm text-success">RAZORPAY VERIFIED</span>
                </div>
                <h2 className="font-headline text-headline-md text-dark-on-surface">
                  {current.title}
                </h2>
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  {booking.theatreName} · {booking.audi} · {booking.city}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 border-t border-dark-outline-variant">
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    SEATS (SWEET SPOT)
                  </span>
                  <span className="font-title text-title-md text-dark-on-surface tabular-nums">
                    {booking.seats.join(', ')}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    FOOD PICKUP
                  </span>
                  <span className="font-title text-title-md text-dark-on-surface tabular-nums">
                    {booking.foodItems.length > 0 ? 'Counter B · 7:15 PM' : 'None Added'}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    PARKING BAY
                  </span>
                  <span className="font-title text-title-md text-dark-on-surface tabular-nums">
                    {booking.parkingType === 'none'
                      ? 'Not Reserved'
                      : `${booking.parkingType.toUpperCase()} · ${booking.parkingBay}`}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 flex-wrap pt-2">
                <button
                  type="button"
                  onClick={() => setSavedWallet(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-lg cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {savedWallet ? 'check_circle' : 'wallet'}
                  </span>
                  <span>{savedWallet ? 'Saved to Wallet' : 'Save to Wallet'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowGateModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold font-label text-label-lg cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md text-metallic-gold" aria-hidden="true">
                    directions
                  </span>
                  <span>Navigate to Gate</span>
                </button>
              </div>
            </div>
          </article>

          {/* Sub-Pass Breakdown Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded bg-dark-surface-container-high flex items-center justify-center text-metallic-gold">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      fastfood
                    </span>
                  </span>
                  <div className="flex flex-col">
                    <h3 className="font-title text-title-md text-dark-on-surface">
                      Express Food Order
                    </h3>
                    <span className="font-body text-body-sm text-dark-on-surface-variant">
                      Gourmet Kitchen · Counter B
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-warning text-on-warning font-label text-label-sm">
                  {booking.foodItems.length > 0 ? 'SCHEDULED' : 'EMPTY'}
                </span>
              </div>
              <ul className="flex flex-col gap-1 text-body-sm text-dark-on-surface">
                {booking.foodItems.length > 0 ? (
                  booking.foodItems.map((item) => (
                    <li key={item.name} className="flex justify-between">
                      <span>
                        {item.qty}× {item.name}
                      </span>
                      <span className="tabular-nums">₹{item.price}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-dark-on-surface-variant">No pre-ordered snacks attached.</li>
                )}
              </ul>
              <p className="font-body text-body-sm text-metallic-gold">
                Auto-fires to kitchen 25 mins pre-showtime so snacks are hot on arrival.
              </p>
            </article>

            <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded bg-dark-surface-container-high flex items-center justify-center text-metallic-gold">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      local_parking
                    </span>
                  </span>
                  <div className="flex flex-col">
                    <h3 className="font-title text-title-md text-dark-on-surface">
                      Smart Parking Pass
                    </h3>
                    <span className="font-body text-body-sm text-dark-on-surface-variant">
                      {booking.parkingType === '4w'
                        ? '4-Wheeler · Basement B1'
                        : booking.parkingType === '2w'
                          ? '2-Wheeler · Basement B2'
                          : 'No parking selected'}
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-success text-on-success font-label text-label-sm">
                  {booking.parkingType === 'none' ? 'OPTIONAL' : 'BAY LOCKED'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-y border-dark-outline-variant">
                <span className="font-body text-body-sm text-dark-on-surface-variant">
                  Reserved Slot
                </span>
                <span className="font-title text-title-md text-dark-on-surface tabular-nums">
                  {booking.parkingType === 'none' ? '—' : `Bay ${booking.parkingBay}`}
                </span>
              </div>
              <p className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
                Valid 6:30 PM – 11:15 PM · ANPR &amp; QR barrier enabled
              </p>
            </article>
          </div>
        </section>

        {/* Right 5 Cols: Receipt & Group Split */}
        <aside className="lg:col-span-5 flex flex-col gap-6">
          <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-dark-outline-variant pb-3">
              <h2 className="font-headline text-title-lg text-dark-on-surface">PAYMENT RECEIPT</h2>
              <span className="font-label text-label-sm text-success">UPI · RAZORPAY</span>
            </div>

            <div className="flex flex-col gap-2 text-body-md">
              <div className="flex justify-between">
                <span className="text-dark-on-surface-variant">
                  {booking.seats.length}× Tickets ({booking.seats.join(', ')})
                </span>
                <span className="tabular-nums">₹{booking.seatSubtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-dark-on-surface-variant">Pre-Ordered Food &amp; Beverages</span>
                <span className="tabular-nums">₹{booking.foodTotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-dark-on-surface-variant">Smart Parking Pass</span>
                <span className="tabular-nums">₹{booking.parkingTotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-dark-on-surface-variant">Platform Fee &amp; GST</span>
                <span className="tabular-nums">₹{booking.convenienceFee.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-dark-outline-variant flex items-center justify-between">
              <span className="font-title text-title-md text-dark-on-surface">Total Paid</span>
              <span className="font-headline text-headline-md text-metallic-gold tabular-nums">
                ₹{booking.totalPaid.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="p-3 rounded bg-dark-surface-container-high border border-metallic-gold/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-metallic-gold text-title-md" aria-hidden="true">
                  stars
                </span>
                <span className="font-body text-body-sm text-dark-on-surface">
                  FULL HOUSE Loyalty Earned
                </span>
              </div>
              <span className="font-label text-label-lg text-metallic-gold tabular-nums">
                +{booking.pointsEarned} PTS
              </span>
            </div>
          </section>

          <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-dark-on-surface">GROUP BOOKING</h2>
              <span className="font-label text-label-sm text-metallic-gold tabular-nums">
                {booking.groupSplit.length} / {booking.groupSplit.length} SETTLED
              </span>
            </div>
            <ul className="flex flex-col gap-2">
              {booking.groupSplit.map((member) => (
                <li
                  key={member.name + member.seat}
                  className="flex items-center justify-between p-3 rounded bg-dark-surface-container-high"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-label text-label-sm ${
                        member.host
                          ? 'bg-cinema-red text-on-cinema-red'
                          : 'bg-metallic-gold text-on-metallic-gold'
                      }`}
                    >
                      {member.initials}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-body text-body-md text-dark-on-surface">
                        {member.name} · Seat {member.seat}
                      </span>
                      <span className="font-body text-body-sm text-dark-on-surface-variant">
                        {member.note}
                      </span>
                    </div>
                  </div>
                  <span className="font-label text-label-sm text-success tabular-nums">
                    ₹{member.amount}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {onOpenReviews && (
            <section className="rounded-lg bg-dark-surface-container-low border border-metallic-gold/50 p-5 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-metallic-gold">AFTER THE SHOW</span>
                <h2 className="font-title text-title-md text-dark-on-surface">
                  Rate {booking.movieTitle} &amp; {booking.theatreName}
                </h2>
                <span className="font-body text-body-sm text-dark-on-surface-variant">
                  Share sound, screen &amp; seat feedback for +25 loyalty pts
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenReviews}
                className="shrink-0 px-4 py-2 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-sm cursor-pointer"
              >
                Write Review
              </button>
            </section>
          )}
        </aside>
      </main>

      {showGateModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-midnight-black/80 flex items-center justify-center p-4"
          onClick={() => setShowGateModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-dark-surface-container-lowest border border-metallic-gold p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-headline text-title-lg text-dark-on-surface">
              GATE &amp; LIFT DIRECTIONS
            </h3>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              Enter via Gate A into Basement B1. Your bay <strong>{booking.parkingBay}</strong> is directly
              beside Lift Lobby B. Take the express elevator to Level 3 for {booking.audi} and Counter B.
            </p>
            <button
              type="button"
              onClick={() => setShowGateModal(false)}
              className="w-full py-2.5 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
