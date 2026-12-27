import React, { useMemo, useState } from 'react';
import { IMAGES } from '../data/mockData';
import { getTheatreParkingStructure } from '../data/parkingData';
import { buildTheatreScreenMatrix } from '../data/scheduleData';
import { getTheatreCredentials } from '../data/theatreAuth';
import type { Movie, ShowSchedule, Theatre, ViewId } from '../types';

interface TheatreAdminViewProps {
  currentCity: string;
  theatre?: Theatre;
  cityTheatres?: Theatre[];
  movies?: Movie[];
  removedMovies?: Movie[];
  showSchedules: ShowSchedule[];
  maintenanceSeatIds: string[];
  onSelectTheatre?: (theatreId: string) => void;
  onToggleMaintenanceSeat: (seatId: string) => void;
  onAddShowtime: (schedule: ShowSchedule) => void;
  onUpdateShowSchedule?: (schedule: ShowSchedule) => void;
  onDeleteShowSchedule?: (id: string) => void;
  onUpdateShowPrice: (id: string, recliner: number, sweetSpot: number, classic: number) => void;
  onRemoveMovie?: (movieId: string) => void;
  onRestoreMovie?: (movieId: string) => void;
  onAddMovie?: (movie: Movie) => void;
  onUpdateTheatreShowtimes?: (theatreId: string, showtimes: string[]) => void;
  onNavigate: (view: ViewId) => void;
}

const ADMIN_SEATS = ['G5', 'G6', 'G7', 'G8', 'G9', 'G10', 'G11', 'G12'];
const SOLD_ADMIN_SEATS = ['G8', 'G9', 'G10'];

export const TheatreAdminView: React.FC<TheatreAdminViewProps> = ({
  currentCity,
  theatre,
  cityTheatres = [],
  movies = [],
  removedMovies = [],
  showSchedules,
  maintenanceSeatIds,
  onSelectTheatre,
  onToggleMaintenanceSeat,
  onAddShowtime,
  onUpdateShowSchedule,
  onDeleteShowSchedule,
  onUpdateShowPrice,
  onRemoveMovie,
  onRestoreMovie,
  onAddMovie,
  onUpdateTheatreShowtimes,
  onNavigate,
}) => {
  const [selectedAudi, setSelectedAudi] = useState<'audi1' | 'audi2' | 'audi3'>('audi1');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('11:15 PM');
  const [newAudi, setNewAudi] = useState<'audi1' | 'audi2' | 'audi3'>('audi1');
  const [newRecliner, setNewRecliner] = useState(290);
  const [newSweet, setNewSweet] = useState(200);
  const [newClassic, setNewClassic] = useState(110);

  const [editingShow, setEditingShow] = useState<ShowSchedule | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftTime, setDraftTime] = useState('');
  const [draftAudi, setDraftAudi] = useState<'audi1' | 'audi2' | 'audi3'>('audi1');
  const [draftRecliner, setDraftRecliner] = useState(290);
  const [draftSweet, setDraftSweet] = useState(200);
  const [draftClassic, setDraftClassic] = useState(110);

  // Theatre Owner: Showtime Slot Switcher & Editor
  const [editingSlotIdx, setEditingSlotIdx] = useState<number | null>(null);
  const [draftSlotValue, setDraftSlotValue] = useState('');
  const [newSlotInput, setNewSlotInput] = useState('');

  // Theatre Owner: Add New Movie Modal
  const [addMovieOpen, setAddMovieOpen] = useState(false);
  const [movieTitle, setMovieTitle] = useState('');
  const [movieGenre, setMovieGenre] = useState('Action Drama');
  const [movieDuration, setMovieDuration] = useState('2h 20m');
  const [movieIndustry, setMovieIndustry] = useState<'hollywood' | 'kollywood' | 'bollywood'>('kollywood');
  const [movieFormat, setMovieFormat] = useState('Dolby Atmos · 4K');

  // Toast status feedback
  const [feedback, setFeedback] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2600);
  };

  const visibleSchedules = showSchedules.filter((s) => s.audi === selectedAudi);

  const rotationMatrix = useMemo(() => {
    if (!theatre || movies.length === 0) return [];
    return buildTheatreScreenMatrix(theatre, movies);
  }, [theatre, movies]);

  const openEditShow = (s: ShowSchedule) => {
    setEditingShow(s);
    setDraftTitle(s.movieTitle);
    setDraftTime(s.time);
    setDraftAudi(s.audi);
    setDraftRecliner(s.reclinerPrice);
    setDraftSweet(s.sweetSpotPrice);
    setDraftClassic(s.classicPrice);
  };

  const handleSaveSlotTime = (idx: number) => {
    if (!theatre || !onUpdateTheatreShowtimes) return;
    const clean = draftSlotValue.trim();
    if (!clean) return;
    const next = [...theatre.showtimes];
    const oldVal = next[idx];
    next[idx] = clean;
    onUpdateTheatreShowtimes(theatre.id, next);
    setEditingSlotIdx(null);
    showToast(`Switched ${oldVal} → ${clean} across all screens.`);
  };

  const handleRemoveSlotTime = (idx: number) => {
    if (!theatre || !onUpdateTheatreShowtimes || theatre.showtimes.length <= 1) return;
    const removed = theatre.showtimes[idx];
    const next = theatre.showtimes.filter((_, i) => i !== idx);
    onUpdateTheatreShowtimes(theatre.id, next);
    showToast(`Removed ${removed} show slot.`);
  };

  const handleAddSlotTime = () => {
    if (!theatre || !onUpdateTheatreShowtimes) return;
    const clean = newSlotInput.trim();
    if (!clean) return;
    if (theatre.showtimes.includes(clean)) {
      showToast(`${clean} already exists in schedule.`);
      return;
    }
    onUpdateTheatreShowtimes(theatre.id, [...theatre.showtimes, clean]);
    setNewSlotInput('');
    showToast(`Added ${clean} rotating show slot.`);
  };

  const handleCreateMovie = () => {
    if (!onAddMovie || !movieTitle.trim()) return;
    const poster =
      movieIndustry === 'kollywood'
        ? IMAGES.kollywood
        : movieIndustry === 'bollywood'
          ? IMAGES.bollywood
          : IMAGES.hollywood;
    const created: Movie = {
      id: `custom-${Date.now()}`,
      title: movieTitle.trim(),
      industry: movieIndustry,
      genre: movieGenre.trim() || 'Drama',
      duration: movieDuration.trim() || '2h 15m',
      format: movieFormat.trim() || 'Dolby Atmos',
      rating: '8.8',
      showsCount: 12,
      status: 'now_showing',
      poster,
      badge: 'NEW RELEASE',
      badgeVariant: 'gold',
      matchScore: 93,
    };
    onAddMovie(created);
    setMovieTitle('');
    setAddMovieOpen(false);
    showToast(`Added "${created.title}" to active movie lineup.`);
  };

  return (
    <div className="min-h-screen flex flex-col animate-view-in">
      <header className="sticky top-0 z-30 bg-midnight-black border-b border-dark-outline-variant">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-9 h-9 rounded bg-cinema-red flex items-center justify-center text-on-cinema-red">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  theaters
                </span>
              </span>
              <div className="flex flex-col">
                <span className="font-headline text-title-lg text-dark-on-surface tracking-widest leading-none">
                  {(theatre?.shortName || 'ORION GRAND IMAX').toUpperCase()}
                </span>
                <span className="font-label text-[11px] text-metallic-gold mt-0.5">
                  {currentCity.toUpperCase()} · THEATRE OWNER CONSOLE
                </span>
              </div>
            </div>

            {cityTheatres.length > 0 && theatre && onSelectTheatre && (
              <select
                aria-label="Select theatre to manage"
                value={theatre.id}
                onChange={(e) => onSelectTheatre(e.target.value)}
                className="rounded bg-dark-surface-container-high border border-metallic-gold/60 px-2.5 py-1.5 font-label text-[11px] text-dark-on-surface cursor-pointer focus:outline-none focus:border-metallic-gold"
              >
                {cityTheatres.map((t) => (
                  <option key={t.id} value={t.id} className="bg-midnight-black text-dark-on-surface">
                    {t.shortName} ({t.screensCount || 3} screens)
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="px-2.5 py-1 rounded bg-dark-surface-container-high border border-success/50 text-success font-label text-[10px]">
              PRIVACY LOCK · NO AUDIENCE PII
            </span>
            <button
              type="button"
              onClick={() => onNavigate('ops')}
              className="font-label text-label-sm text-dark-on-surface-variant hover:text-metallic-gold cursor-pointer"
            >
              Switch Ops Account
            </button>
            <button
              type="button"
              onClick={() => {
                setNewAudi(selectedAudi);
                setNewTitle(movies[0]?.title || 'Special Screening');
                setShowAddModal(true);
              }}
              className="px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-sm hover:bg-light-primary transition-colors cursor-pointer"
            >
              + Add Showtime
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
        {feedback && (
          <div
            role="status"
            className="rounded-md bg-success/15 border border-success text-success px-4 py-2.5 font-label text-label-sm flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              check_circle
            </span>
            <span>{feedback}</span>
          </div>
        )}

        {/* KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              TODAY&apos;S BOX OFFICE
            </span>
            <span className="font-headline text-headline-md text-metallic-gold tabular-nums">
              ₹6,42,800
            </span>
            <span className="font-body text-body-sm text-success tabular-nums">
              {showSchedules.length} Configured Shows
            </span>
          </article>
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              ACTIVE MOVIES
            </span>
            <span className="font-headline text-headline-md text-dark-on-surface tabular-nums">
              {movies.length} Live
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
              {removedMovies.length} Removed / Hidden
            </span>
          </article>
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              DAILY SHOW SLOTS
            </span>
            <span className="font-headline text-headline-md text-dark-on-surface tabular-nums">
              {theatre?.showtimes.length || 0} Slots
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Big ↔ Med ↔ Small Rotation
            </span>
          </article>
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              MAINTENANCE SEATS
            </span>
            <span className="font-headline text-headline-md text-warning tabular-nums">
              {maintenanceSeatIds.length} Blocked
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Synced live to 2D &amp; 3D maps
            </span>
          </article>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Showtime Switching + Individual Screen Schedule CRUD */}
          <section className="lg:col-span-7 flex flex-col gap-6">
            {/* Live Theatre Showtime Slot Switcher */}
            {theatre && onUpdateTheatreShowtimes && (
              <article className="rounded-lg bg-dark-surface-container-low border border-metallic-gold/60 p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h1 className="font-headline text-title-lg text-dark-on-surface">
                      SWITCH SHOWTIMES — {theatre.shortName.toUpperCase()}
                    </h1>
                    <p className="font-body text-body-sm text-dark-on-surface-variant">
                      Edit any time, add a new show slot, or remove one — updates Theatres &amp; Seat Booking immediately.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {theatre.showtimes.map((st, idx) =>
                    editingSlotIdx === idx ? (
                      <div
                        key={`edit-${idx}`}
                        className="inline-flex items-center gap-1 bg-dark-surface-container-high border border-metallic-gold rounded px-2 py-1"
                      >
                        <input
                          type="text"
                          value={draftSlotValue}
                          onChange={(e) => setDraftSlotValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveSlotTime(idx);
                            if (e.key === 'Escape') setEditingSlotIdx(null);
                          }}
                          className="w-24 bg-transparent text-dark-on-surface font-label text-[11px] tabular-nums focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveSlotTime(idx)}
                          className="text-success font-label text-[11px] px-1 cursor-pointer"
                          title="Save new time"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSlotIdx(null)}
                          className="text-dark-on-surface-variant font-label text-[11px] cursor-pointer"
                          title="Cancel"
                        >
                          ×
                        </button>
                      </div>
                    ) : (
                      <div
                        key={`${st}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded bg-dark-surface-container-high border border-dark-outline-variant hover:border-metallic-gold px-2.5 py-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSlotIdx(idx);
                            setDraftSlotValue(st);
                          }}
                          title="Click to switch showtime"
                          className="font-label text-[11px] text-dark-on-surface hover:text-metallic-gold tabular-nums cursor-pointer inline-flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[13px] text-metallic-gold" aria-hidden="true">
                            edit
                          </span>
                          {st}
                        </button>
                        {theatre.showtimes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSlotTime(idx)}
                            aria-label={`Remove ${st} showtime`}
                            title="Remove slot"
                            className="text-dark-on-surface-variant hover:text-cinema-red cursor-pointer text-sm leading-none ml-0.5"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    )
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newSlotInput}
                    onChange={(e) => setNewSlotInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddSlotTime()}
                    placeholder="Add slot (e.g. 11:30 PM)"
                    className="flex-1 max-w-xs rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-1.5 text-body-sm text-dark-on-surface focus:outline-none focus:border-metallic-gold"
                  />
                  <button
                    type="button"
                    onClick={handleAddSlotTime}
                    className="px-3.5 py-1.5 rounded bg-cinema-red text-on-cinema-red font-label text-[11px] cursor-pointer hover:bg-light-primary"
                  >
                    + Add Slot
                  </button>
                </div>
              </article>
            )}

            {/* Screen Schedules & Rotating Matrix */}
            <article className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="font-headline text-title-lg text-dark-on-surface">
                    SCREEN SCHEDULES &amp; PRICING
                  </h2>
                  <span className="font-body text-body-sm text-dark-on-surface-variant">
                    Edit time, swap screen (Big / Med / Small), change movie, or remove show
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      ['audi1', 'Screen 1 · Big (528)'],
                      ['audi2', 'Screen 2 · Med (262)'],
                      ['audi3', 'Screen 3 · Small (118)'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedAudi(id)}
                      className={`px-3 py-1 rounded-full font-label text-[11px] cursor-pointer ${
                        selectedAudi === id
                          ? 'bg-cinema-red text-on-cinema-red'
                          : 'bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rotating 3-Screen Show Matrix */}
              {rotationMatrix.length > 0 && (
                <div className="rounded bg-midnight-black border border-metallic-gold/40 p-3.5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-label text-[11px] text-metallic-gold">
                      LIVE MULTI-SCREEN ROTATION MATRIX (BIG ↔ MED ↔ SMALL)
                    </span>
                    <span className="font-body text-[11px] text-dark-on-surface-variant">
                      Synced with active movie lineup
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[12px]">
                      <thead>
                        <tr className="border-b border-dark-outline-variant text-dark-on-surface-variant font-label text-[10px]">
                          <th className="py-1.5 pr-3">SLOT</th>
                          <th className="py-1.5 pr-3">SCREEN 1 · BIG (528)</th>
                          <th className="py-1.5 pr-3">SCREEN 2 · MED (262)</th>
                          {rotationMatrix[0]?.screens.length === 3 && (
                            <th className="py-1.5">SCREEN 3 · SMALL (118)</th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {rotationMatrix.map((slot) => (
                          <tr key={slot.showtime} className="border-b border-dark-outline-variant/40">
                            <td className="py-2 pr-3 font-label text-[11px] text-metallic-gold whitespace-nowrap tabular-nums">
                              {slot.showtime}
                            </td>
                            {slot.screens.map((sc) => (
                              <td key={sc.screenNumber} className="py-2 pr-3 text-dark-on-surface whitespace-nowrap">
                                <span className="font-medium">{sc.movie.title}</span>
                                <span className="ml-1.5 text-[10px] text-dark-on-surface-variant tabular-nums">
                                  ({sc.soldPct}%)
                                </span>
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3">
                {visibleSchedules.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded-md bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-between gap-4 flex-wrap"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-title text-title-md text-dark-on-surface">
                          {s.movieTitle}
                        </span>
                        <span className="font-label text-label-sm text-metallic-gold tabular-nums">
                          {s.time}
                        </span>
                      </div>
                      <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
                        Recliner ₹{s.reclinerPrice} · Sweet Spot ₹{s.sweetSpotPrice} · Classic ₹{s.classicPrice}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`font-label text-label-sm tabular-nums ${
                          s.soldPct >= 85
                            ? 'text-success'
                            : s.soldPct >= 75
                              ? 'text-metallic-gold'
                              : 'text-dark-on-surface'
                        }`}
                      >
                        {s.soldPct}% Sold
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditShow(s)}
                        className="px-3 py-1 rounded border border-metallic-gold text-metallic-gold hover:bg-dark-surface-container-low font-label text-[11px] cursor-pointer"
                      >
                        Edit / Switch
                      </button>
                      {onDeleteShowSchedule && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteShowSchedule(s.id);
                            showToast(`Removed "${s.movieTitle}" (${s.time}).`);
                          }}
                          className="px-3 py-1 rounded border border-dark-outline-variant text-dark-on-surface-variant hover:border-cinema-red hover:text-cinema-red font-label text-[11px] cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {visibleSchedules.length === 0 && (
                  <p className="text-center py-6 text-body-sm text-dark-on-surface-variant">
                    No shows scheduled on this screen. Click <strong>+ Add Showtime</strong> to assign one.
                  </p>
                )}
              </div>
            </article>

            {/* 2D Seat Layout & Blocking */}
            <article className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="font-headline text-title-lg text-dark-on-surface">
                    SEAT MAINTENANCE BLOCKING
                  </h2>
                  <span className="font-body text-body-sm text-dark-on-surface-variant">
                    Tap any seat to toggle Maintenance Block vs. Bookable
                  </span>
                </div>
                <span className="font-label text-label-sm text-metallic-gold">
                  {theatre?.shortName || 'AUDI 1'}
                </span>
              </div>

              <div className="p-5 rounded bg-midnight-black border border-dark-outline-variant flex flex-col items-center gap-4">
                <div className="w-3/4 h-1.5 rounded-full bg-metallic-gold/70" />
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  IMAX LASER SCREEN
                </span>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {ADMIN_SEATS.map((seatId) => {
                    const isSold = SOLD_ADMIN_SEATS.includes(seatId);
                    const isMaint = maintenanceSeatIds.includes(seatId);
                    return (
                      <button
                        key={seatId}
                        type="button"
                        disabled={isSold}
                        onClick={() => onToggleMaintenanceSeat(seatId)}
                        className={`w-9 h-9 rounded-sm font-label text-label-sm transition-colors ${
                          isSold
                            ? 'bg-cinema-red text-on-cinema-red cursor-not-allowed'
                            : isMaint
                              ? 'bg-warning text-on-warning cursor-pointer'
                              : 'bg-dark-surface-container-high border border-metallic-gold text-metallic-gold cursor-pointer hover:bg-metallic-gold/20'
                        }`}
                      >
                        {seatId}
                      </button>
                    );
                  })}
                </div>
                <span className="font-body text-body-sm text-dark-on-surface-variant text-center">
                  Gold Border = Sweet Spot · Highlight = Sold · Amber = Maintenance Block
                </span>
              </div>
            </article>
          </section>

          {/* Right 5 Cols: MOVIE LINEUP MANAGER (Remove / Add / Restore Movies) */}
          <aside className="lg:col-span-5 flex flex-col gap-6">
            <section className="rounded-lg bg-dark-surface-container-low border border-metallic-gold/60 p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h2 className="font-headline text-title-lg text-dark-on-surface">
                    MOVIE LINEUP MANAGER
                  </h2>
                  <p className="font-body text-body-sm text-dark-on-surface-variant">
                    Remove movies from rotation or add new releases immediately
                  </p>
                </div>
                {onAddMovie && (
                  <button
                    type="button"
                    onClick={() => setAddMovieOpen(true)}
                    className="px-3 py-1.5 rounded bg-cinema-red text-on-cinema-red font-label text-[11px] cursor-pointer hover:bg-light-primary"
                  >
                    + Add Movie
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                {movies.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-title text-body-md font-semibold text-dark-on-surface truncate">
                          {m.title}
                        </p>
                        <span className="px-1.5 py-0.5 rounded bg-dark-surface-container border border-dark-outline-variant font-label text-[9px] text-metallic-gold uppercase">
                          {m.status === 'now_showing' ? 'PLAYING' : 'UPCOMING'}
                        </span>
                      </div>
                      <p className="font-body text-[11px] text-dark-on-surface-variant truncate">
                        {m.industry.toUpperCase()} · {m.genre} · {m.duration}
                      </p>
                    </div>
                    {onRemoveMovie && (
                      <button
                        type="button"
                        disabled={movies.length <= 1}
                        onClick={() => {
                          onRemoveMovie(m.id);
                          showToast(`Removed "${m.title}" from Movies & rotating schedules.`);
                        }}
                        title={
                          movies.length <= 1
                            ? 'Keep at least 1 active movie'
                            : 'Remove movie from theatre lineup'
                        }
                        className="shrink-0 px-3 py-1.5 rounded border border-dark-outline-variant text-dark-on-surface-variant hover:border-cinema-red hover:text-cinema-red font-label text-[11px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {removedMovies.length > 0 && onRestoreMovie && (
                <div className="pt-3 border-t border-dark-outline-variant flex flex-col gap-2">
                  <span className="font-label text-[11px] text-warning">
                    REMOVED MOVIES ({removedMovies.length}) — CLICK TO RESTORE
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {removedMovies.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          onRestoreMovie(m.id);
                          showToast(`Restored "${m.title}" back to lineup.`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-dark-surface-container border border-success/60 text-success hover:bg-success hover:text-on-success font-label text-[11px] cursor-pointer transition-colors"
                      >
                        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                          restore
                        </span>
                        {m.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Quick Staff Portals & Unique Login IDs */}
            <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-title-lg text-dark-on-surface">
                  STAFF LOGIN IDs &amp; CONSOLES
                </h2>
                <span className="font-label text-label-sm text-metallic-gold">UNIQUE TO VENUE</span>
              </div>
              {theatre && (() => {
                const creds = getTheatreCredentials(theatre);
                const ps = getTheatreParkingStructure(theatre);
                return (
                  <>
                    <div className="p-3 rounded bg-midnight-black/60 border border-dark-outline-variant flex flex-col gap-1 text-[11px]">
                      <div className="flex justify-between gap-2">
                        <span className="font-label text-metallic-gold">OWNER ID</span>
                        <span className="font-label text-dark-on-surface tabular-nums">{creds.adminCode}</span>
                      </div>
                      <span className="font-body text-dark-on-surface-variant break-all">{creds.adminEmail}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('food-staff')}
                      className="w-full p-3.5 rounded bg-dark-surface-container-high border border-transparent hover:border-metallic-gold flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-dark-on-surface">Food Staff · {creds.foodCode}</p>
                        <p className="font-body text-[12px] text-dark-on-surface-variant truncate">
                          {creds.foodEmail}
                        </p>
                      </div>
                      <span className="font-label text-label-sm text-success shrink-0">OPEN →</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('parking-staff')}
                      className="w-full p-3.5 rounded bg-dark-surface-container-high border border-transparent hover:border-metallic-gold flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-dark-on-surface">Parking Staff · {creds.parkingCode}</p>
                        <p className="font-body text-[12px] text-dark-on-surface-variant truncate">
                          {creds.parkingEmail}
                        </p>
                        <p className="font-label text-[10px] text-metallic-gold tabular-nums mt-0.5">
                          {ps.styleName} · {ps.carTotal} 4W / {ps.bikeTotal} 2W / {ps.evTotal} EV
                        </p>
                      </div>
                      <span className="font-label text-label-sm text-success shrink-0">OPEN →</span>
                    </button>
                  </>
                );
              })()}
            </section>
          </aside>
        </div>
      </main>

      {/* Add Showtime Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-midnight-black/80 flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-dark-surface-container-lowest border border-metallic-gold p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-headline text-title-lg text-dark-on-surface">ADD SHOWTIME</h3>
            <label className="flex flex-col gap-1 text-body-sm text-dark-on-surface-variant">
              Movie
              <input
                type="text"
                list="owner-movies-datalist"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface"
                placeholder="Movie Title"
              />
              <datalist id="owner-movies-datalist">
                {movies.map((m) => (
                  <option key={m.id} value={m.title} />
                ))}
              </datalist>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-body-sm text-dark-on-surface-variant">
                Screen
                <select
                  value={newAudi}
                  onChange={(e) => setNewAudi(e.target.value as 'audi1' | 'audi2' | 'audi3')}
                  className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface"
                >
                  <option value="audi1">Screen 1 · Big (528)</option>
                  <option value="audi2">Screen 2 · Med (262)</option>
                  <option value="audi3">Screen 3 · Small (118)</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-body-sm text-dark-on-surface-variant">
                Showtime
                <input
                  type="text"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface"
                  placeholder="11:15 PM"
                />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1 text-body-sm text-dark-on-surface-variant">
                Recliner (₹)
                <input
                  type="number"
                  value={newRecliner}
                  onChange={(e) => setNewRecliner(Number(e.target.value))}
                  className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1 text-body-sm text-dark-on-surface-variant">
                Prime (₹)
                <input
                  type="number"
                  value={newSweet}
                  onChange={(e) => setNewSweet(Number(e.target.value))}
                  className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1 text-body-sm text-dark-on-surface-variant">
                Classic (₹)
                <input
                  type="number"
                  value={newClassic}
                  onChange={(e) => setNewClassic(Number(e.target.value))}
                  className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface tabular-nums"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded border border-dark-outline-variant text-dark-on-surface font-label text-label-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddShowtime({
                    id: `s-${Date.now()}`,
                    audi: newAudi,
                    movieTitle: newTitle.trim() || 'Special Screening',
                    format: newAudi === 'audi1' ? 'IMAX Laser' : newAudi === 'audi2' ? 'Dolby Atmos' : '4K Laser',
                    time: newTime.trim() || '11:15 PM',
                    reclinerPrice: newRecliner,
                    sweetSpotPrice: newSweet,
                    classicPrice: newClassic,
                    soldPct: 12,
                  });
                  setSelectedAudi(newAudi);
                  setShowAddModal(false);
                  showToast(`Added "${newTitle.trim() || 'Special Screening'}" at ${newTime.trim()}.`);
                }}
                className="px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-sm cursor-pointer"
              >
                Publish Showtime
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit / Switch Showtime, Screen, Movie & Pricing Modal */}
      {editingShow && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-midnight-black/80 flex items-center justify-center p-4"
          onClick={() => setEditingShow(null)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-dark-surface-container-lowest border border-metallic-gold p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-headline text-title-lg text-dark-on-surface">
              EDIT / SWITCH SHOW
            </h3>
            <label className="flex flex-col gap-1 text-body-sm text-dark-on-surface-variant">
              Movie Title
              <input
                type="text"
                list="owner-edit-movies-datalist"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface"
              />
              <datalist id="owner-edit-movies-datalist">
                {movies.map((m) => (
                  <option key={m.id} value={m.title} />
                ))}
              </datalist>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-body-sm text-dark-on-surface-variant">
                Switch Screen
                <select
                  value={draftAudi}
                  onChange={(e) => setDraftAudi(e.target.value as 'audi1' | 'audi2' | 'audi3')}
                  className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface"
                >
                  <option value="audi1">Screen 1 · Big (528)</option>
                  <option value="audi2">Screen 2 · Med (262)</option>
                  <option value="audi3">Screen 3 · Small (118)</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-body-sm text-dark-on-surface-variant">
                Switch Showtime
                <input
                  type="text"
                  value={draftTime}
                  onChange={(e) => setDraftTime(e.target.value)}
                  className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface"
                />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1 text-body-sm text-dark-on-surface-variant">
                Recliner (₹)
                <input
                  type="number"
                  value={draftRecliner}
                  onChange={(e) => setDraftRecliner(Number(e.target.value))}
                  className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1 text-body-sm text-dark-on-surface-variant">
                Sweet Spot (₹)
                <input
                  type="number"
                  value={draftSweet}
                  onChange={(e) => setDraftSweet(Number(e.target.value))}
                  className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1 text-body-sm text-dark-on-surface-variant">
                Classic (₹)
                <input
                  type="number"
                  value={draftClassic}
                  onChange={(e) => setDraftClassic(Number(e.target.value))}
                  className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface tabular-nums"
                />
              </label>
            </div>
            <div className="flex justify-between gap-2 pt-1">
              {onDeleteShowSchedule && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteShowSchedule(editingShow.id);
                    setEditingShow(null);
                    showToast(`Removed "${editingShow.movieTitle}".`);
                  }}
                  className="px-3.5 py-2 rounded border border-cinema-red/70 text-cinema-red hover:bg-cinema-red hover:text-on-cinema-red font-label text-label-sm cursor-pointer"
                >
                  Remove Show
                </button>
              )}
              <div className="flex gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setEditingShow(null)}
                  className="px-4 py-2 rounded border border-dark-outline-variant text-dark-on-surface font-label text-label-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onUpdateShowSchedule) {
                      onUpdateShowSchedule({
                        ...editingShow,
                        movieTitle: draftTitle.trim() || editingShow.movieTitle,
                        time: draftTime.trim() || editingShow.time,
                        audi: draftAudi,
                        reclinerPrice: draftRecliner,
                        sweetSpotPrice: draftSweet,
                        classicPrice: draftClassic,
                      });
                    } else {
                      onUpdateShowPrice(editingShow.id, draftRecliner, draftSweet, draftClassic);
                    }
                    setSelectedAudi(draftAudi);
                    setEditingShow(null);
                    showToast(`Updated show to ${draftTime.trim()} (${draftAudi === 'audi1' ? 'Big' : draftAudi === 'audi2' ? 'Med' : 'Small'}).`);
                  }}
                  className="px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-sm cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add New Movie Modal */}
      {addMovieOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-midnight-black/80 flex items-center justify-center p-4"
          onClick={() => setAddMovieOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-dark-surface-container-lowest border border-metallic-gold p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-headline text-title-lg text-dark-on-surface">ADD NEW MOVIE</h3>
            <input
              type="text"
              value={movieTitle}
              onChange={(e) => setMovieTitle(e.target.value)}
              placeholder="Movie title"
              className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={movieIndustry}
                onChange={(e) =>
                  setMovieIndustry(e.target.value as 'hollywood' | 'kollywood' | 'bollywood')
                }
                className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface"
              >
                <option value="kollywood">Kollywood</option>
                <option value="bollywood">Bollywood</option>
                <option value="hollywood">Hollywood</option>
              </select>
              <input
                type="text"
                value={movieDuration}
                onChange={(e) => setMovieDuration(e.target.value)}
                placeholder="Duration (e.g. 2h 20m)"
                className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={movieGenre}
                onChange={(e) => setMovieGenre(e.target.value)}
                placeholder="Genre"
                className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface"
              />
              <input
                type="text"
                value={movieFormat}
                onChange={(e) => setMovieFormat(e.target.value)}
                placeholder="Format (e.g. IMAX)"
                className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-3 py-2 text-dark-on-surface"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddMovieOpen(false)}
                className="px-4 py-2 rounded border border-dark-outline-variant text-dark-on-surface font-label text-label-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateMovie}
                className="px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-sm cursor-pointer"
              >
                Publish Movie
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
