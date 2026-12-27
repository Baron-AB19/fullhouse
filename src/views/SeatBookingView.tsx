import React, { useEffect, useMemo, useState } from 'react';
import { Auditorium3DViewer } from '../components/Auditorium3DViewer';
import { buildAuditoriumLayout, formatMoney, getMovieLanguages } from '../data/mockData';
import { pickNextFreeBayLabel } from '../data/parkingData';
import { getScreensAtShowtime } from '../data/scheduleData';
import type { BookingRecord, Movie, ParkingBay, SeatConfig, Theatre, TheatreSize } from '../types';

interface SeatBookingViewProps {
  movie: Movie;
  movies?: Movie[];
  theatre: Theatre;
  showtime: string;
  initialScreenSize?: TheatreSize | null;
  initialLanguage?: string | null;
  initialAudioType?: 'Original' | 'Dubbed' | null;
  currentCity: string;
  maintenanceSeatIds: string[];
  parkingBays?: ParkingBay[];
  onBack: () => void;
  onSwitchSlot?: (
    movieId: string,
    showtime: string,
    screenSize: TheatreSize,
    language?: string,
    audioType?: 'Original' | 'Dubbed'
  ) => void;
  onConfirmBooking: (booking: BookingRecord) => void;
}

const HALL_TABS: { size: TheatreSize; shortLabel: string; seatsCount: number; audiName: string }[] = [
  { size: 'big', shortLabel: 'Big Hall', seatsCount: 528, audiName: 'Audi 1' },
  { size: 'medium', shortLabel: 'Medium', seatsCount: 262, audiName: 'Audi 2' },
  { size: 'small', shortLabel: 'Small', seatsCount: 118, audiName: 'Audi 3' },
  { size: 'tiny', shortLabel: 'Very Small', seatsCount: 56, audiName: 'Audi 4' },
];

const TIER_LABEL: Record<SeatConfig['tier'], string> = {
  royal: 'Recliner',
  prime: 'Prime',
  executive: 'Exec',
  classic: 'Classic',
};

const COMBO_PRICE_INR = 180;
const PARKING_4W_INR = 40;
const PARKING_2W_INR = 20;

export const SeatBookingView: React.FC<SeatBookingViewProps> = ({
  movie,
  movies,
  theatre,
  showtime,
  initialScreenSize,
  initialLanguage,
  initialAudioType,
  currentCity,
  maintenanceSeatIds,
  parkingBays = [],
  onBack,
  onSwitchSlot,
  onConfirmBooking,
}) => {
  const movieLangs = useMemo(() => getMovieLanguages(movie), [movie]);
  const [hallSize, setHallSize] = useState<TheatreSize>(
    initialScreenSize || theatre.auditoriumSize || 'big'
  );
  const [activeShowtime, setActiveShowtime] = useState<string>(showtime);
  const [activeLanguage, setActiveLanguage] = useState<string>(
    initialLanguage || movieLangs.original
  );
  const [activeAudioType, setActiveAudioType] = useState<'Original' | 'Dubbed'>(
    initialAudioType || (initialLanguage && initialLanguage !== movieLangs.original ? 'Dubbed' : 'Original')
  );
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [quickQty, setQuickQty] = useState<number>(2);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [previewSeatId, setPreviewSeatId] = useState<string>('');
  const [includeFood, setIncludeFood] = useState<boolean>(false);
  const [parkingChoice, setParkingChoice] = useState<'4w' | '2w' | 'none'>('none');
  const [secondsLeft, setSecondsLeft] = useState<number>(9 * 60 + 42);
  const [groupOpen, setGroupOpen] = useState<boolean>(false);
  const [groupCount, setGroupCount] = useState<number>(2);
  const [isPaying, setIsPaying] = useState<boolean>(false);

  const screenRotation = useMemo(() => {
    const list = movies && movies.length > 0 ? movies : [movie];
    return getScreensAtShowtime(theatre, list, activeShowtime, currentCity);
  }, [theatre, movies, movie, activeShowtime, currentCity]);

  useEffect(() => {
    setHallSize(initialScreenSize || theatre.auditoriumSize || 'big');
  }, [theatre.id, theatre.auditoriumSize, initialScreenSize]);

  useEffect(() => {
    setActiveShowtime(showtime);
  }, [showtime]);

  useEffect(() => {
    const nextLang = initialLanguage && movieLangs.all.includes(initialLanguage)
      ? initialLanguage
      : movieLangs.original;
    setActiveLanguage(nextLang);
    setActiveAudioType(
      initialAudioType && nextLang === initialLanguage
        ? initialAudioType
        : nextLang === movieLangs.original
          ? 'Original'
          : 'Dubbed'
    );
  }, [movie.id, movieLangs.original, initialLanguage, initialAudioType]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const layout = useMemo(
    () =>
      buildAuditoriumLayout(
        hallSize,
        `${theatre.id}-${activeShowtime}`,
        maintenanceSeatIds,
        currentCity
      ),
    [hallSize, theatre.id, activeShowtime, maintenanceSeatIds, currentCity]
  );

  useEffect(() => {
    const sweetRowSeats = layout.seats.filter(
      (s) => s.row === layout.sweetSpotRow && s.status === 'available'
    );
    const mid = Math.floor(sweetRowSeats.length / 2);
    const defaultPick = sweetRowSeats.slice(Math.max(0, mid - 1), Math.max(0, mid - 1) + 2);
    if (defaultPick.length > 0) {
      setSelectedSeats(defaultPick.map((s) => s.id));
      setPreviewSeatId(defaultPick[0].id);
    } else {
      const firstAvail = layout.seats.find((s) => s.status === 'available');
      setSelectedSeats(firstAvail ? [firstAvail.id] : []);
      setPreviewSeatId(firstAvail ? firstAvail.id : layout.seats[0].id);
    }
    setZoomPct(hallSize === 'big' ? 85 : 100);
  }, [layout.size, theatre.id, activeShowtime]);

  const seats = layout.seats;
  const availableCount = useMemo(
    () => seats.filter((s) => s.status === 'available').length,
    [seats]
  );

  const toggleSeat = (seat: SeatConfig) => {
    if (seat.status !== 'available') return;
    setPreviewSeatId(seat.id);
    setSelectedSeats((prev) =>
      prev.includes(seat.id) ? prev.filter((id) => id !== seat.id) : [...prev, seat.id]
    );
  };

  const handleAutoPickSeats = (qty: number) => {
    setQuickQty(qty);
    const candidateRows = [
      layout.sweetSpotRow,
      ...Array.from(new Set(seats.map((s) => s.row))).filter((r) => r !== layout.sweetSpotRow),
    ];

    for (const r of candidateRows) {
      const rowSeats = seats.filter((s) => s.row === r);
      const center = rowSeats.length / 2;
      let bestBlock: SeatConfig[] | null = null;
      let bestDist = Infinity;

      for (let i = 0; i <= rowSeats.length - qty; i++) {
        const slice = rowSeats.slice(i, i + qty);
        if (slice.every((s) => s.status === 'available')) {
          const midIdx = i + qty / 2;
          const dist = Math.abs(midIdx - center);
          if (dist < bestDist) {
            bestDist = dist;
            bestBlock = slice;
          }
        }
      }
      if (bestBlock) {
        setSelectedSeats(bestBlock.map((s) => s.id));
        setPreviewSeatId(bestBlock[0].id);
        return;
      }
    }
  };

  const seatSubtotal = useMemo(
    () =>
      selectedSeats.reduce((sum, id) => {
        const s = seats.find((item) => item.id === id);
        return sum + (s ? s.price : 0);
      }, 0),
    [selectedSeats, seats]
  );

  const foodTotal = includeFood ? COMBO_PRICE_INR : 0;
  const parkingTotal =
    parkingChoice === '4w' ? PARKING_4W_INR : parkingChoice === '2w' ? PARKING_2W_INR : 0;
  const bookingFee = selectedSeats.length > 0 ? Math.round(seatSubtotal * 0.06) : 0;
  const grandTotal = seatSubtotal + foodTotal + parkingTotal + bookingFee;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const activeHallMeta = HALL_TABS.find((t) => t.size === hallSize) || HALL_TABS[0];

  const handlePay = () => {
    if (selectedSeats.length === 0) return;
    setIsPaying(true);
    window.setTimeout(() => {
      const bookingId = `FH-${Math.floor(10000 + Math.random() * 89999)}`;
      const perPerson = Math.round(grandTotal / selectedSeats.length);
      const newBooking: BookingRecord = {
        id: bookingId,
        movieTitle: movie.title,
        format: movie.format.split('·')[0].trim(),
        language: activeLanguage,
        audioType: activeAudioType,
        theatreName: theatre.shortName,
        audi: `${activeHallMeta.audiName} (${layout.totalSeats} Seats)`,
        city: currentCity,
        showtime: activeShowtime,
        dateLabel: 'TODAY',
        seats: [...selectedSeats].sort(),
        seatSubtotal,
        foodItems: includeFood
          ? [{ name: 'Regular Popcorn + Coke Combo', qty: 1, price: COMBO_PRICE_INR }]
          : [],
        foodTotal,
        parkingType: parkingChoice,
        parkingBay:
          parkingChoice === 'none'
            ? 'None'
            : parkingBays.length > 0
              ? pickNextFreeBayLabel(parkingBays, parkingChoice).displayLabel
              : parkingChoice === '4w'
                ? 'B1 · P-014'
                : 'B2 · T-004',
        parkingTotal,
        convenienceFee: bookingFee,
        totalPaid: grandTotal,
        pointsEarned: Math.round(grandTotal / 10),
        status: 'upcoming',
        groupSplit: selectedSeats.map((seatId, idx) => ({
          initials: idx === 0 ? 'YO' : `G${idx + 1}`,
          name: idx === 0 ? 'You (Host)' : `Guest ${idx + 1}`,
          seat: seatId,
          note: idx === 0 ? 'Paid via Razorpay UPI' : 'Shared Pass Ready',
          amount: perPerson,
          host: idx === 0,
        })),
      };
      setIsPaying(false);
      onConfirmBooking(newBooking);
    }, 550);
  };

  const seatBoxClass =
    hallSize === 'big'
      ? 'w-[22px] h-[22px] text-[9px]'
      : hallSize === 'medium'
        ? 'w-6 h-6 text-[10px]'
        : hallSize === 'small'
          ? 'w-7 h-7 sm:w-8 sm:h-8 text-[11px]'
          : 'w-8 h-8 sm:w-9 sm:h-9 text-label-sm';

  const seatGapClass = hallSize === 'big' ? 'gap-[3px]' : 'gap-1';
  const aisleWidthClass =
    hallSize === 'big' ? 'w-3 sm:w-4' : hallSize === 'medium' ? 'w-3 sm:w-5' : 'w-4 sm:w-6';

  return (
    <div className="min-h-screen flex flex-col pb-24 lg:pb-8 animate-view-in">
      {/* Contextual Booking Header */}
      <header className="sticky top-0 z-30 bg-midnight-black/95 backdrop-blur border-b border-dark-outline-variant">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back to discovery"
                className="w-10 h-10 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center text-dark-on-surface hover:border-metallic-gold transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  arrow_back
                </span>
              </button>
              <div className="flex flex-col">
                <h1 className="font-headline text-title-md sm:text-title-lg text-dark-on-surface">
                  {movie.title.toUpperCase()} · {movie.format.split('·')[0].trim().toUpperCase()} · {activeLanguage.toUpperCase()}
                  {activeAudioType === 'Dubbed' ? ' (DUB)' : ''}
                </h1>
                <p className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
                  {theatre.name} · {activeHallMeta.shortLabel} ({layout.totalSeats} Seats) · Today, {activeShowtime}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                role="status"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-warning text-on-warning font-label text-label-sm tabular-nums"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  timer
                </span>
                <span>HOLD {formatTimer(secondsLeft)}</span>
              </span>

              <button
                type="button"
                onClick={() => setGroupOpen(true)}
                className="hidden sm:inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded border border-metallic-gold bg-dark-surface-container-low text-metallic-gold hover:bg-dark-surface-container-high transition-colors cursor-pointer font-label text-label-sm"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  group_add
                </span>
                <span>Group Split ({groupCount})</span>
              </button>
            </div>
          </div>

          {/* Showtime Strip + 4 Hall Size Tabs */}
          <div className="flex items-center justify-between gap-4 flex-wrap pt-2 border-t border-dark-outline-variant/60">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-label text-[11px] text-dark-on-surface-variant mr-1">
                SHOWTIME ({theatre.showtimes.length}):
              </span>
              {theatre.showtimes.map((st) => {
                const active = st === activeShowtime;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setActiveShowtime(st)}
                    className={`px-2.5 py-1 rounded-sm border font-label text-[11px] tabular-nums cursor-pointer transition-colors ${
                      active
                        ? 'bg-success border-success text-on-success'
                        : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface hover:border-success'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-label text-[11px] text-dark-on-surface-variant mr-1">
                HALL SIZE:
              </span>
              {HALL_TABS.map((tab) => {
                const active = hallSize === tab.size;
                return (
                  <button
                    key={tab.size}
                    type="button"
                    onClick={() => setHallSize(tab.size)}
                    className={`px-2.5 py-1 rounded border font-label text-[11px] tabular-nums cursor-pointer transition-colors ${
                      active
                        ? 'bg-cinema-red border-cinema-red text-on-cinema-red'
                        : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                    }`}
                  >
                    {tab.shortLabel} ({tab.seatsCount})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Audio Language & Regional Dub Selector */}
          <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-dark-outline-variant/60">
            <span className="font-label text-[11px] text-dark-on-surface-variant mr-1">
              AUDIO LANGUAGE:
            </span>
            {movieLangs.all.map((lang) => {
              const isOrig = lang === movieLangs.original;
              const active = activeLanguage === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    setActiveLanguage(lang);
                    setActiveAudioType(isOrig ? 'Original' : 'Dubbed');
                  }}
                  className={`px-2.5 py-1 rounded-sm border font-label text-[11px] cursor-pointer transition-colors ${
                    active
                      ? isOrig
                        ? 'bg-metallic-gold border-metallic-gold text-on-metallic-gold'
                        : 'bg-dark-surface-container-highest border-metallic-gold text-metallic-gold'
                      : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                  }`}
                >
                  {lang} · {isOrig ? 'ORIGINAL' : 'DUBBED'}
                </button>
              );
            })}
          </div>

          {/* Live Simultaneous Screens & Next-Show Rotation Bar */}
          {movies && movies.length > 0 && (
            <div className="pt-2 border-t border-dark-outline-variant/60 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-label text-[10px] text-metallic-gold tracking-wider">
                  PLAYING SIMULTANEOUSLY AT {activeShowtime} ({screenRotation.current.screens.length} SCREENS)
                </span>
                <span className="font-body text-[11px] text-dark-on-surface-variant">
                  Next show ({screenRotation.next.showtime}): movies rotate Big ↔ Med ↔ Small
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {screenRotation.current.screens.map((sc) => {
                  const isCurrentScreen = sc.movie.id === movie.id && sc.size === hallSize;
                  return (
                    <button
                      key={`${screenRotation.current.showtime}-${sc.screenNumber}`}
                      type="button"
                      onClick={() => {
                        setHallSize(sc.size);
                        setActiveShowtime(sc.showtime);
                        setActiveLanguage(sc.language);
                        setActiveAudioType(sc.audioType);
                        onSwitchSlot?.(sc.movie.id, sc.showtime, sc.size, sc.language, sc.audioType);
                      }}
                      className={`px-3 py-1.5 rounded border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isCurrentScreen
                          ? 'bg-dark-surface-container-high border-metallic-gold'
                          : 'bg-dark-surface-container border-dark-outline-variant hover:border-metallic-gold/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="block font-label text-[10px] text-dark-on-surface-variant">
                          {sc.screenName} · {sc.sizeLabel} ({sc.seatsCount}) · {sc.language} {sc.audioType === 'Dubbed' ? 'DUB' : ''}
                        </span>
                        <span className="block font-title text-[12px] text-dark-on-surface truncate">
                          {sc.movie.title}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 font-label text-[9px] px-1.5 py-0.5 rounded ${
                          isCurrentScreen
                            ? 'bg-cinema-red text-on-cinema-red'
                            : 'text-success bg-success/10'
                        }`}
                      >
                        {isCurrentScreen ? 'VIEWING' : 'SWITCH'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 xl:col-span-9 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-4 sm:p-5 flex flex-col gap-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-wrap">
              <div
                role="tablist"
                aria-label="Seat view mode"
                className="inline-flex p-1 rounded bg-midnight-black border border-dark-outline-variant gap-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === '2d'}
                  onClick={() => setViewMode('2d')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm font-label text-label-sm transition-colors cursor-pointer ${
                    viewMode === '2d'
                      ? 'bg-dark-surface-container-highest text-metallic-gold border border-metallic-gold'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    grid_view
                  </span>
                  <span>2D Seat Map ({layout.totalSeats})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === '3d'}
                  onClick={() => setViewMode('3d')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm font-label text-label-sm transition-colors cursor-pointer ${
                    viewMode === '3d'
                      ? 'bg-dark-surface-container-highest text-metallic-gold border border-metallic-gold'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    view_in_ar
                  </span>
                  <span>3D View (All {layout.totalSeats} Seats)</span>
                </button>
              </div>

              <span className="px-2.5 py-1 rounded-sm bg-dark-surface-container-high border border-dark-outline-variant font-label text-[11px] text-success tabular-nums">
                {availableCount} / {layout.totalSeats} AVAILABLE
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-label text-[11px] text-dark-on-surface-variant">
                BEST SEATS:
              </span>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleAutoPickSeats(n)}
                  title={`Auto-select ${n} best adjacent seats`}
                  className={`w-7 h-7 rounded-full border font-label text-[11px] cursor-pointer transition-colors ${
                    quickQty === n && selectedSeats.length === n
                      ? 'bg-metallic-gold border-metallic-gold text-on-metallic-gold'
                      : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                  }`}
                >
                  {n}
                </button>
              ))}

              {viewMode === '2d' && (
                <div className="hidden sm:inline-flex items-center gap-1 ml-2 pl-2 border-l border-dark-outline-variant">
                  <button
                    type="button"
                    aria-label="Zoom out seat map"
                    onClick={() => setZoomPct((z) => Math.max(65, z - 10))}
                    className="w-7 h-7 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold cursor-pointer"
                  >
                    −
                  </button>
                  <span className="font-label text-[11px] text-dark-on-surface-variant w-10 text-center tabular-nums">
                    {zoomPct}%
                  </span>
                  <button
                    type="button"
                    aria-label="Zoom in seat map"
                    onClick={() => setZoomPct((z) => Math.min(125, z + 10))}
                    className="w-7 h-7 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              )}
            </div>
          </div>

          {viewMode === '2d' ? (
            <div className="flex flex-col gap-5">
              <div className="overflow-x-auto pb-2 -mx-2 px-2">
                <div
                  className="flex flex-col gap-4 mx-auto transition-transform origin-top"
                  style={{
                    minWidth:
                      hallSize === 'big'
                        ? '800px'
                        : hallSize === 'medium'
                          ? '720px'
                          : hallSize === 'small'
                            ? '540px'
                            : '420px',
                    transform: zoomPct !== 100 ? `scale(${zoomPct / 100})` : undefined,
                  }}
                >
                  {layout.tiers.map((tierGroup) => {
                    const tierSeats = seats.filter((s) => s.tier === tierGroup.tier);
                    const tierAvail = tierSeats.filter((s) => s.status === 'available').length;
                    return (
                      <div key={tierGroup.tier} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between border-b border-dark-outline-variant/80 pb-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`font-label text-label-sm ${
                                tierGroup.tier === 'royal' ? 'text-metallic-gold' : 'text-dark-on-surface'
                              }`}
                            >
                              {tierGroup.label} · {formatMoney(tierGroup.price, currentCity)}
                            </span>
                            <span className="font-label text-[11px] text-success tabular-nums">
                              {tierAvail} LEFT
                            </span>
                          </div>
                          <span className="font-body text-body-sm text-dark-on-surface-variant hidden sm:inline">
                            {tierGroup.subtitle}
                          </span>
                        </div>

                        <div className="flex flex-col gap-1 pt-0.5">
                          {tierGroup.rows.map((rowSpec) => {
                            const rowSeats = seats.filter((s) => s.row === rowSpec.row);
                            const isSweetRow = rowSpec.row === layout.sweetSpotRow;
                            return (
                              <div
                                key={rowSpec.row}
                                className={`flex items-center justify-center gap-1 ${
                                  isSweetRow ? 'py-0.5 rounded bg-metallic-gold/5' : ''
                                }`}
                              >
                                <span
                                  className={`w-5 font-label text-[10px] text-center shrink-0 ${
                                    isSweetRow ? 'text-metallic-gold font-bold' : 'text-dark-on-surface-variant'
                                  }`}
                                >
                                  {rowSpec.row}
                                </span>

                                <div className={`flex items-center ${seatGapClass}`}>
                                  {rowSeats.map((seat) => {
                                    const isSelected = selectedSeats.includes(seat.id);
                                    const isAisleAfter = rowSpec.aislesAfter.includes(seat.num);
                                    let seatClass =
                                      'border border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold';

                                    if (seat.status === 'sold') {
                                      seatClass =
                                        'bg-dark-surface-container-highest text-dark-on-surface-variant opacity-25 cursor-not-allowed';
                                    } else if (seat.status === 'held') {
                                      seatClass =
                                        'bg-warning text-on-warning cursor-not-allowed';
                                    } else if (seat.status === 'maintenance') {
                                      seatClass =
                                        'bg-warning/20 border border-warning text-warning cursor-not-allowed';
                                    } else if (isSelected) {
                                      seatClass =
                                        'bg-cinema-red border border-cinema-red text-on-cinema-red shadow-sm';
                                    } else if (seat.accessible) {
                                      seatClass =
                                        'border border-dark-tertiary text-dark-tertiary hover:bg-dark-tertiary/15';
                                    } else if (seat.tier === 'royal') {
                                      seatClass =
                                        'border border-metallic-gold text-metallic-gold hover:bg-metallic-gold/15';
                                    } else if (seat.tier === 'prime') {
                                      seatClass =
                                        'border border-success/70 text-success hover:bg-success/15';
                                    }

                                    return (
                                      <React.Fragment key={seat.id}>
                                        <button
                                          type="button"
                                          disabled={seat.status !== 'available'}
                                          onClick={() => toggleSeat(seat)}
                                          onMouseEnter={() =>
                                            seat.status === 'available' && setPreviewSeatId(seat.id)
                                          }
                                          aria-label={`${seat.accessible ? 'Accessible seat ' : 'Seat '}${seat.id} ${formatMoney(seat.price, currentCity)} ${seat.status}`}
                                          title={
                                            seat.status === 'sold'
                                              ? `${seat.id} · Sold`
                                              : seat.status === 'held'
                                                ? `${seat.id} · Held by another guest`
                                                : seat.status === 'maintenance'
                                                  ? `${seat.id} · Maintenance`
                                                  : `${seat.id} (${TIER_LABEL[seat.tier]}) · ${formatMoney(seat.price, currentCity)}`
                                          }
                                          className={`${seatBoxClass} rounded-[3px] font-label flex items-center justify-center transition-colors cursor-pointer shrink-0 ${seatClass}`}
                                        >
                                          {seat.accessible && !isSelected ? (
                                            <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                                              accessible
                                            </span>
                                          ) : (
                                            seat.num
                                          )}
                                        </button>
                                        {isAisleAfter && <span className={`${aisleWidthClass} shrink-0`} />}
                                      </React.Fragment>
                                    );
                                  })}
                                </div>

                                <span
                                  className={`w-5 font-label text-[10px] text-center shrink-0 ${
                                    isSweetRow ? 'text-metallic-gold font-bold' : 'text-dark-on-surface-variant'
                                  }`}
                                >
                                  {rowSpec.row}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {/* Curved Screen */}
                  <div className="flex flex-col items-center gap-1 pt-3">
                    <svg viewBox="0 0 640 36" className="w-full max-w-2xl h-9" aria-hidden="true">
                      <path
                        d={
                          hallSize === 'big'
                            ? 'M 10 10 Q 320 35 630 10'
                            : hallSize === 'medium'
                              ? 'M 40 10 Q 320 33 600 10'
                              : hallSize === 'small'
                                ? 'M 95 10 Q 320 30 545 10'
                                : 'M 165 12 Q 320 28 475 12'
                        }
                        fill="none"
                        stroke="#D4AF37"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="font-label text-label-sm text-metallic-gold tracking-widest">
                      {layout.screenLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Legend */}
              <div className="flex items-center justify-center gap-4 sm:gap-6 flex-wrap pt-4 border-t border-dark-outline-variant">
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-sm border border-metallic-gold" />
                  <span className="font-body text-body-sm text-dark-on-surface-variant">Recliner</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-sm border border-success/70" />
                  <span className="font-body text-body-sm text-dark-on-surface-variant">Prime</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-sm border border-dark-outline-variant" />
                  <span className="font-body text-body-sm text-dark-on-surface-variant">Exec / Classic</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-sm bg-cinema-red" />
                  <span className="font-body text-body-sm text-dark-on-surface-variant">Selected</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-sm bg-warning" />
                  <span className="font-body text-body-sm text-dark-on-surface-variant">Held</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-sm bg-dark-surface-container-highest opacity-35" />
                  <span className="font-body text-body-sm text-dark-on-surface-variant">Sold</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-sm border border-dark-tertiary" />
                  <span className="font-body text-body-sm text-dark-on-surface-variant">Accessible</span>
                </div>
              </div>
            </div>
          ) : (
            <Auditorium3DViewer
              layout={layout}
              movie={movie}
              theatreName={theatre.shortName}
              currentCity={currentCity}
              selectedSeats={selectedSeats}
              previewSeatId={previewSeatId}
              onPreviewSeat={setPreviewSeatId}
              onToggleSeat={toggleSeat}
            />
          )}
        </section>

        {/* Right Summary Column */}
        <aside className="lg:col-span-4 xl:col-span-3 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-5 flex flex-col gap-5 lg:sticky lg:top-28">
          <div className="flex flex-col gap-1 border-b border-dark-outline-variant pb-3">
            <h2 className="font-headline text-title-lg text-dark-on-surface">
              BOOKING SUMMARY
            </h2>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              {activeHallMeta.shortLabel} · {layout.totalSeats}-Seat Hall · {activeLanguage} ({activeAudioType})
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-title text-title-md text-dark-on-surface">
                Seats ({selectedSeats.length})
              </span>
              <span className="font-title text-title-md text-dark-on-surface tabular-nums">
                {formatMoney(seatSubtotal, currentCity)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap min-h-[28px]">
              {selectedSeats.length > 0 ? (
                selectedSeats.slice().sort().map((id) => {
                  const s = seats.find((item) => item.id === id);
                  return (
                    <span key={id} className="px-2 py-0.5 rounded-sm bg-cinema-red text-on-cinema-red font-label text-[11px]">
                      {id} · {s ? formatMoney(s.price, currentCity) : ''}
                    </span>
                  );
                })
              ) : (
                <span className="font-body text-body-sm text-warning">
                  Select at least 1 seat to continue.
                </span>
              )}
            </div>
            {bookingFee > 0 && (
              <div className="flex items-center justify-between text-body-sm text-dark-on-surface-variant pt-1">
                <span>Booking fee (6%)</span>
                <span className="tabular-nums">{formatMoney(bookingFee, currentCity)}</span>
              </div>
            )}
          </div>

          {/* Realistic Food Add-on */}
          <div className="p-3.5 rounded-md bg-dark-surface-container border border-dark-outline-variant flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-metallic-gold text-title-md" aria-hidden="true">
                  fastfood
                </span>
                <span className="font-title text-body-md font-semibold text-dark-on-surface">Food &amp; Drinks</span>
              </div>
              <span className="font-label text-[10px] text-metallic-gold">OPTIONAL</span>
            </div>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeFood}
                  onChange={(e) => setIncludeFood(e.target.checked)}
                  className="rounded accent-cinema-red w-4 h-4 cursor-pointer"
                />
                <span className="font-body text-body-sm text-dark-on-surface">
                  Popcorn + Drink Combo
                </span>
              </div>
              <span className="font-body text-body-sm text-dark-on-surface tabular-nums">
                {formatMoney(COMBO_PRICE_INR, currentCity)}
              </span>
            </label>
          </div>

          {/* Realistic Parking Add-on */}
          <div className="p-3.5 rounded-md bg-dark-surface-container border border-dark-outline-variant flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-metallic-gold text-title-md" aria-hidden="true">
                  local_parking
                </span>
                <span className="font-title text-body-md font-semibold text-dark-on-surface">Smart Parking</span>
              </div>
              <span className="font-label text-[10px] text-success tabular-nums">
                {theatre.parkingFree}
                {theatre.parkingTotal ? ` / ${theatre.parkingTotal}` : ''} FREE
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setParkingChoice(parkingChoice === '4w' ? 'none' : '4w')}
                className={`p-2 rounded border text-left flex flex-col cursor-pointer transition-colors ${
                  parkingChoice === '4w'
                    ? 'border-metallic-gold bg-dark-surface-container-high'
                    : 'border-dark-outline-variant bg-midnight-black hover:border-metallic-gold/60'
                }`}
              >
                <span className={`font-label text-[11px] ${parkingChoice === '4w' ? 'text-metallic-gold' : 'text-dark-on-surface-variant'}`}>
                  4-Wheeler
                </span>
                <span className="font-body text-body-sm text-dark-on-surface tabular-nums">
                  {formatMoney(PARKING_4W_INR, currentCity)}
                </span>
                {typeof theatre.parkingCarFree === 'number' && (
                  <span className="font-label text-[9px] text-success tabular-nums mt-0.5">
                    {theatre.parkingCarFree} bays free
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setParkingChoice(parkingChoice === '2w' ? 'none' : '2w')}
                className={`p-2 rounded border text-left flex flex-col cursor-pointer transition-colors ${
                  parkingChoice === '2w'
                    ? 'border-metallic-gold bg-dark-surface-container-high'
                    : 'border-dark-outline-variant bg-midnight-black hover:border-metallic-gold/60'
                }`}
              >
                <span className={`font-label text-[11px] ${parkingChoice === '2w' ? 'text-metallic-gold' : 'text-dark-on-surface-variant'}`}>
                  2-Wheeler
                </span>
                <span className="font-body text-body-sm text-dark-on-surface tabular-nums">
                  {formatMoney(PARKING_2W_INR, currentCity)}
                </span>
                {typeof theatre.parkingBikeFree === 'number' && (
                  <span className="font-label text-[9px] text-success tabular-nums mt-0.5">
                    {theatre.parkingBikeFree} bays free
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="border-t border-dark-outline-variant pt-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-title text-title-md text-dark-on-surface">Total Payable</span>
              <span className="font-headline text-title-lg text-metallic-gold tabular-nums">
                {formatMoney(grandTotal, currentCity)}
              </span>
            </div>
            <button
              type="button"
              disabled={selectedSeats.length === 0 || isPaying}
              onClick={handlePay}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer font-label text-label-lg tabular-nums"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                qr_code_2
              </span>
              <span>
                {isPaying ? 'Confirming...' : `Pay ${formatMoney(grandTotal, currentCity)}`}
              </span>
            </button>
          </div>
        </aside>
      </main>

      <footer className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-midnight-black border-t border-dark-outline-variant px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex flex-col min-w-0">
          <span className="font-label text-label-sm text-dark-on-surface-variant truncate">
            {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'No seats'}
            {includeFood ? ' + FOOD' : ''}
            {parkingChoice !== 'none' ? ' + PARK' : ''}
          </span>
          <span className="font-headline text-title-lg text-metallic-gold tabular-nums">
            {formatMoney(grandTotal, currentCity)}
          </span>
        </div>
        <button
          type="button"
          disabled={selectedSeats.length === 0 || isPaying}
          onClick={handlePay}
          className="shrink-0 px-5 py-2.5 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg disabled:opacity-50 cursor-pointer"
        >
          {isPaying ? 'Processing...' : 'Pay Now'}
        </button>
      </footer>

      {groupOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-midnight-black/80 flex items-center justify-center p-4"
          onClick={() => setGroupOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-dark-surface-container-lowest border border-metallic-gold p-6 flex flex-col gap-4 animate-view-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg text-dark-on-surface">
                GROUP BOOKING INVITE
              </h3>
              <button
                type="button"
                onClick={() => setGroupOpen(false)}
                className="w-8 h-8 rounded-full bg-dark-surface-container-high flex items-center justify-center text-dark-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              Split tickets, snacks, and parking into individual QR passes automatically.
            </p>
            <div className="flex items-center justify-between p-3 rounded bg-dark-surface-container-low border border-dark-outline-variant">
              <span className="font-label text-label-lg text-dark-on-surface">Group Size</span>
              <div className="flex items-center gap-2">
                {[2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setGroupCount(n)}
                    className={`w-9 h-9 rounded font-label text-label-lg cursor-pointer border ${
                      groupCount === n
                        ? 'bg-cinema-red border-cinema-red text-on-cinema-red'
                        : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="p-3 rounded bg-dark-surface-container-high font-body text-body-sm text-metallic-gold flex items-center justify-between">
              <span>Est. per person</span>
              <span className="tabular-nums font-semibold">
                {formatMoney(Math.round(grandTotal / groupCount), currentCity)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setGroupOpen(false)}
              className="w-full py-2.5 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg cursor-pointer"
            >
              Apply Split ({groupCount} Members)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
