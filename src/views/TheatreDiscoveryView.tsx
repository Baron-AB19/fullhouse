import React, { useEffect, useMemo, useState } from 'react';
import {
  ALL_SHOW_LANGUAGES,
  getTheatresForCity,
  LANGUAGE_SHORT_CODES,
  SUPPORTED_CITIES,
} from '../data/mockData';
import {
  buildTheatreScreenMatrix,
  type ShowTimeBucket,
  type TimeSlotMatrixRow,
} from '../data/scheduleData';
import type { Movie, Theatre, TheatreSize } from '../types';

interface TheatreDiscoveryViewProps {
  currentCity: string;
  movies: Movie[];
  theatreShowtimesOverrides?: Record<string, string[]>;
  onSelectCity: (city: string) => void;
  onBookTheatre: (
    theatreId: string,
    showtime?: string,
    movieId?: string,
    screenSize?: TheatreSize,
    language?: string,
    audioType?: 'Original' | 'Dubbed'
  ) => void;
  onOpenDirections: (theatre: Theatre) => void;
}

const SIZE_FILTERS: { id: 'all' | TheatreSize; label: string }[] = [
  { id: 'all', label: 'All Sizes' },
  { id: 'big', label: 'Big (500+)' },
  { id: 'medium', label: 'Medium (250+)' },
  { id: 'small', label: 'Small (100+)' },
  { id: 'tiny', label: 'Very Small (50+)' },
];

const TIME_FILTERS: { id: ShowTimeBucket; label: string }[] = [
  { id: 'all', label: 'All Times' },
  { id: 'morning', label: 'Morning (<12 PM)' },
  { id: 'afternoon', label: 'Afternoon (12–4)' },
  { id: 'evening', label: 'Evening (4–8)' },
  { id: 'night', label: 'Night (8+ PM)' },
];

type AudioTypeFilter = 'all' | 'Original' | 'Dubbed';
type SortMode = 'distance' | 'screens' | 'shows' | 'time_asc' | 'time_desc';

export const TheatreDiscoveryView: React.FC<TheatreDiscoveryViewProps> = ({
  currentCity,
  movies,
  theatreShowtimesOverrides = {},
  onSelectCity,
  onBookTheatre,
  onOpenDirections,
}) => {
  const cityTheatres = useMemo(() => {
    return getTheatresForCity(currentCity).map((t) =>
      theatreShowtimesOverrides[t.id] && theatreShowtimesOverrides[t.id].length > 0
        ? { ...t, showtimes: theatreShowtimesOverrides[t.id] }
        : t
    );
  }, [currentCity, theatreShowtimesOverrides]);
  const [sizeFilter, setSizeFilter] = useState<'all' | TheatreSize>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [audioTypeFilter, setAudioTypeFilter] = useState<AudioTypeFilter>('all');
  const [timeFilter, setTimeFilter] = useState<ShowTimeBucket>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortMode, setSortMode] = useState<SortMode>('distance');
  const [selectedPinId, setSelectedPinId] = useState<string>(cityTheatres[0].id);
  const [expandedMatrixId, setExpandedMatrixId] = useState<string | null>(cityTheatres[0].id);
  const [mobileTab, setMobileTab] = useState<'list' | 'map'>('list');
  const [gpsFeedback, setGpsFeedback] = useState<string | null>(null);

  const hasActiveShortlist =
    sizeFilter !== 'all' ||
    languageFilter !== 'all' ||
    audioTypeFilter !== 'all' ||
    timeFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const totalScreens = useMemo(
    () => cityTheatres.reduce((sum, t) => sum + (t.screensCount || 0), 0),
    [cityTheatres]
  );
  const totalShows = useMemo(
    () => cityTheatres.reduce((sum, t) => sum + t.showtimes.length, 0),
    [cityTheatres]
  );

  // Build full matrix + shortlist-filtered matrix + language summary per theatre
  const theatreEntries = useMemo(() => {
    return cityTheatres.map((theatre) => {
      const fullMatrix = buildTheatreScreenMatrix(theatre, movies, currentCity);
      const originalLangs = new Set<string>();
      const dubbedLangs = new Set<string>();
      fullMatrix.forEach((slot) => {
        slot.screens.forEach((sc) => {
          if (sc.audioType === 'Dubbed') dubbedLangs.add(sc.language);
          else originalLangs.add(sc.language);
        });
      });

      const filteredMatrix: TimeSlotMatrixRow[] = fullMatrix
        .filter((slot) => timeFilter === 'all' || slot.timeBucket === timeFilter)
        .map((slot) => ({
          ...slot,
          screens: slot.screens.filter((sc) => {
            if (languageFilter !== 'all' && sc.language !== languageFilter) return false;
            if (audioTypeFilter !== 'all' && sc.audioType !== audioTypeFilter) return false;
            return true;
          }),
        }))
        .filter((slot) => slot.screens.length > 0);

      const matchingShowsCount = filteredMatrix.reduce((sum, s) => sum + s.screens.length, 0);
      const earliestMin =
        filteredMatrix.length > 0
          ? Math.min(...filteredMatrix.map((s) => s.minutes))
          : Number.POSITIVE_INFINITY;
      const latestMin =
        filteredMatrix.length > 0 ? Math.max(...filteredMatrix.map((s) => s.minutes)) : -1;

      return {
        theatre,
        fullMatrix,
        filteredMatrix,
        matchingShowsCount,
        earliestMin,
        latestMin,
        originalLangs: Array.from(originalLangs),
        dubbedLangs: Array.from(dubbedLangs),
      };
    });
  }, [cityTheatres, movies, currentCity, languageFilter, audioTypeFilter, timeFilter]);

  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = theatreEntries.filter(({ theatre, filteredMatrix }) => {
      if (sizeFilter !== 'all' && theatre.auditoriumSize !== sizeFilter) return false;
      if (
        (languageFilter !== 'all' || audioTypeFilter !== 'all' || timeFilter !== 'all') &&
        filteredMatrix.length === 0
      ) {
        return false;
      }
      if (q) {
        const hit =
          theatre.name.toLowerCase().includes(q) ||
          theatre.address.toLowerCase().includes(q) ||
          theatre.formats.toLowerCase().includes(q) ||
          theatre.facilities.toLowerCase().includes(q) ||
          filteredMatrix.some((slot) =>
            slot.screens.some(
              (sc) =>
                sc.movie.title.toLowerCase().includes(q) ||
                sc.language.toLowerCase().includes(q)
            )
          );
        if (!hit) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortMode === 'screens') {
      sorted.sort((a, b) => (b.theatre.screensCount || 0) - (a.theatre.screensCount || 0));
    } else if (sortMode === 'shows') {
      sorted.sort((a, b) => b.matchingShowsCount - a.matchingShowsCount);
    } else if (sortMode === 'time_asc') {
      sorted.sort((a, b) => a.earliestMin - b.earliestMin || a.theatre.distanceKm - b.theatre.distanceKm);
    } else if (sortMode === 'time_desc') {
      sorted.sort((a, b) => b.latestMin - a.latestMin || a.theatre.distanceKm - b.theatre.distanceKm);
    } else {
      sorted.sort((a, b) => a.theatre.distanceKm - b.theatre.distanceKm);
    }
    return sorted;
  }, [theatreEntries, sizeFilter, languageFilter, audioTypeFilter, timeFilter, searchQuery, sortMode]);

  const visibleTheatres = useMemo(() => visibleEntries.map((e) => e.theatre), [visibleEntries]);

  const resetAllShortlist = () => {
    setSizeFilter('all');
    setLanguageFilter('all');
    setAudioTypeFilter('all');
    setTimeFilter('all');
    setSearchQuery('');
    setSortMode('distance');
  };

  useEffect(() => {
    setSelectedPinId(cityTheatres[0].id);
    setExpandedMatrixId(cityTheatres[0].id);
    setSizeFilter('all');
    setLanguageFilter('all');
    setAudioTypeFilter('all');
    setTimeFilter('all');
    setSearchQuery('');
    setGpsFeedback(null);
  }, [currentCity, cityTheatres[0].id]);

  const selectedTheatre =
    visibleTheatres.find((t) => t.id === selectedPinId) ||
    visibleTheatres[0] ||
    cityTheatres[0];

  const handleReDetect = () => {
    if (!navigator.geolocation) {
      setGpsFeedback('Geolocation unavailable — using manual city selection.');
      return;
    }
    setGpsFeedback('Re-verifying GPS & Nominatim radius...');
    navigator.geolocation.getCurrentPosition(
      () => {
        setGpsFeedback(`GPS lock confirmed for ${currentCity}. Distances refreshed.`);
      },
      () => {
        setGpsFeedback(`Permission denied — showing theatres in ${currentCity}.`);
      }
    );
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5 animate-view-in">
      {/* Geolocation & Multi-City Control Bar */}
      <section
        aria-label="Location Detection and City Selection"
        className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="w-10 h-10 rounded-full bg-dark-surface-container-high border border-metallic-gold flex items-center justify-center text-metallic-gold shrink-0">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                gps_fixed
              </span>
            </span>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-headline text-title-lg text-dark-on-surface">
                  THEATRES IN {currentCity.toUpperCase()}
                </h1>
                <span className="px-2 py-0.5 rounded-sm bg-success text-on-success font-label text-label-sm tabular-nums">
                  {cityTheatres.length} VENUES · {totalScreens} SCREENS · {totalShows} SHOWS
                </span>
              </div>
              <p className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
                {gpsFeedback ||
                  `Showing real local multiplexes, IMAX halls & iconic single screens in ${currentCity}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReDetect}
            className="self-start md:self-auto shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded bg-dark-surface-container-high border border-dark-outline-variant hover:border-metallic-gold text-dark-on-surface font-label text-label-lg cursor-pointer"
          >
            <span className="material-symbols-outlined text-metallic-gold text-body-md" aria-hidden="true">
              my_location
            </span>
            <span>Re-Detect GPS</span>
          </button>
        </div>

        {/* City Selector Pills */}
        <div className="flex flex-col gap-3 pt-3 border-t border-dark-outline-variant">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-label text-label-sm text-dark-on-surface-variant mr-1">
              LOCATION:
            </span>
            {SUPPORTED_CITIES.map((city) => {
              const active = city === currentCity;
              return (
                <button
                  key={city}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectCity(city)}
                  className={`px-3.5 py-1.5 rounded-full border font-label text-label-sm cursor-pointer transition-colors ${
                    active
                      ? 'bg-cinema-red border-cinema-red text-on-cinema-red'
                      : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                  }`}
                >
                  {city}
                </button>
              );
            })}
          </div>

          {/* Search + Size Filter + Sort Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <span className="material-symbols-outlined text-dark-on-surface-variant text-title-md absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${currentCity} theatre, mall, area or IMAX...`}
                className="w-full rounded bg-dark-surface-container border border-dark-outline-variant pl-10 pr-4 py-2 font-body text-body-sm text-dark-on-surface placeholder-dark-on-surface-variant focus:outline-none focus:border-metallic-gold"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {SIZE_FILTERS.map((sf) => {
                const active = sizeFilter === sf.id;
                return (
                  <button
                    key={sf.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSizeFilter(sf.id)}
                    className={`px-3 py-1.5 rounded border font-label text-[11px] cursor-pointer transition-colors ${
                      active
                        ? 'bg-metallic-gold border-metallic-gold text-on-metallic-gold'
                        : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                    }`}
                  >
                    {sf.label}
                  </button>
                );
              })}

              <div className="inline-flex items-center gap-1 pl-2 border-l border-dark-outline-variant flex-wrap">
                <span className="font-label text-[11px] text-dark-on-surface-variant">SORT:</span>
                {([
                  ['distance', 'Nearest'],
                  ['time_asc', 'Earliest Show'],
                  ['time_desc', 'Latest Show'],
                  ['screens', 'Most Screens'],
                  ['shows', 'Most Shows'],
                ] as [SortMode, string][]).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSortMode(id)}
                    className={`px-2.5 py-1 rounded font-label text-[11px] cursor-pointer transition-colors ${
                      sortMode === id
                        ? 'bg-dark-surface-container-highest text-metallic-gold border border-metallic-gold'
                        : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Shortlist by Language (Original / Dubbed) & Show Time */}
          <div className="flex flex-col gap-2.5 pt-3 border-t border-dark-outline-variant/70">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-label text-[11px] text-dark-on-surface-variant mr-1">
                  LANGUAGE:
                </span>
                <button
                  type="button"
                  aria-pressed={languageFilter === 'all'}
                  onClick={() => setLanguageFilter('all')}
                  className={`px-2.5 py-1 rounded border font-label text-[11px] cursor-pointer transition-colors ${
                    languageFilter === 'all'
                      ? 'bg-cinema-red border-cinema-red text-on-cinema-red'
                      : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                  }`}
                >
                  All
                </button>
                {ALL_SHOW_LANGUAGES.map((lang) => {
                  const active = languageFilter === lang;
                  return (
                    <button
                      key={lang}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setLanguageFilter(lang)}
                      className={`px-2.5 py-1 rounded border font-label text-[11px] cursor-pointer transition-colors ${
                        active
                          ? 'bg-cinema-red border-cinema-red text-on-cinema-red'
                          : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                      }`}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex items-center gap-1 p-0.5 rounded bg-dark-surface-container border border-dark-outline-variant">
                {(['all', 'Original', 'Dubbed'] as AudioTypeFilter[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={audioTypeFilter === mode}
                    onClick={() => setAudioTypeFilter(mode)}
                    className={`px-2.5 py-1 rounded-sm font-label text-[10px] cursor-pointer transition-colors ${
                      audioTypeFilter === mode
                        ? 'bg-metallic-gold text-on-metallic-gold'
                        : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    {mode === 'all' ? 'All Audio' : mode === 'Dubbed' ? 'Dubbed Only' : 'Original'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-label text-[11px] text-dark-on-surface-variant mr-1">
                  TIME:
                </span>
                {TIME_FILTERS.map((tf) => {
                  const active = timeFilter === tf.id;
                  return (
                    <button
                      key={tf.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTimeFilter(tf.id)}
                      className={`px-2.5 py-1 rounded border font-label text-[11px] cursor-pointer transition-colors ${
                        active
                          ? 'bg-success border-success text-on-success'
                          : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface hover:border-success'
                      }`}
                    >
                      {tf.label}
                    </button>
                  );
                })}
              </div>

              {hasActiveShortlist && (
                <div className="flex items-center gap-2">
                  <span className="font-label text-[11px] text-metallic-gold tabular-nums">
                    SHORTLISTED: {visibleEntries.length} / {cityTheatres.length}
                  </span>
                  <button
                    type="button"
                    onClick={resetAllShortlist}
                    className="px-2.5 py-1 rounded border border-dark-outline-variant text-dark-on-surface-variant hover:text-metallic-gold hover:border-metallic-gold font-label text-[10px] cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile List / Map Toggle */}
      <div
        role="tablist"
        aria-label="Theatre view mode"
        className="lg:hidden grid grid-cols-2 p-1 rounded bg-dark-surface-container-low border border-dark-outline-variant gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'list'}
          onClick={() => setMobileTab('list')}
          className={`py-2 rounded-sm font-label text-label-sm cursor-pointer ${
            mobileTab === 'list' ? 'bg-cinema-red text-on-cinema-red' : 'text-dark-on-surface-variant'
          }`}
        >
          Nearby List ({visibleTheatres.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'map'}
          onClick={() => setMobileTab('map')}
          className={`py-2 rounded-sm font-label text-label-sm cursor-pointer ${
            mobileTab === 'map' ? 'bg-cinema-red text-on-cinema-red' : 'text-dark-on-surface-variant'
          }`}
        >
          Map View
        </button>
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: All Local Theatres */}
        <section
          aria-label={`Nearby Theatres in ${currentCity}`}
          className={`lg:col-span-7 flex flex-col gap-4 ${mobileTab === 'map' ? 'hidden lg:flex' : 'flex'}`}
        >
          {visibleEntries.map(({ theatre, filteredMatrix, matchingShowsCount, originalLangs, dubbedLangs }) => {
            const isSelected = theatre.id === selectedTheatre.id;
            const sizeBadgeClass =
              theatre.auditoriumSize === 'big'
                ? 'bg-cinema-red/20 border border-cinema-red/60 text-dark-on-surface'
                : theatre.auditoriumSize === 'tiny'
                  ? 'bg-metallic-gold/15 border border-metallic-gold/60 text-metallic-gold'
                  : theatre.auditoriumSize === 'small'
                    ? 'bg-dark-tertiary/15 border border-dark-tertiary/60 text-dark-tertiary'
                    : 'bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant';
            return (
              <article
                key={theatre.id}
                onClick={() => setSelectedPinId(theatre.id)}
                className={`rounded-md bg-dark-surface-container-low border p-5 flex flex-col gap-4 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-metallic-gold'
                    : 'border-dark-outline-variant hover:border-metallic-gold/70'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-title text-title-lg text-dark-on-surface">
                        {theatre.name}
                      </h2>
                      {theatre.aiBestMatch && (
                        <span className="px-2 py-0.5 rounded-sm bg-metallic-gold text-on-metallic-gold font-label text-[11px]">
                          TOP PICK
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-sm font-label text-[11px] tabular-nums ${sizeBadgeClass}`}>
                        {theatre.sizeLabel} · {theatre.seatCapacity} SEATS · {theatre.screensCount}{' '}
                        {theatre.screensCount === 1 ? 'SCREEN' : 'SCREENS'}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-dark-on-surface-variant">
                      {theatre.formats}
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {originalLangs.map((lang) => (
                        <span
                          key={`orig-${lang}`}
                          className="px-1.5 py-0.5 rounded-sm bg-dark-surface-container-high border border-dark-outline-variant font-label text-[10px] text-dark-on-surface"
                        >
                          {lang}
                        </span>
                      ))}
                      {dubbedLangs.map((lang) => (
                        <span
                          key={`dub-${lang}`}
                          className="px-1.5 py-0.5 rounded-sm bg-metallic-gold/10 border border-metallic-gold/50 font-label text-[10px] text-metallic-gold"
                        >
                          {lang} Dub
                        </span>
                      ))}
                    </div>
                    <p className="font-body text-body-sm text-dark-on-surface-variant/80">
                      {theatre.address}
                    </p>
                  </div>
                  <span className="font-label text-label-lg text-success tabular-nums shrink-0">
                    {theatre.distanceKm} km
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="p-2.5 rounded bg-dark-surface-container border border-dark-outline-variant flex items-center justify-between gap-2">
                    <div className="flex flex-col min-w-0">
                      <span className="font-body text-body-sm text-dark-on-surface truncate">
                        {theatre.parkingLabel}
                      </span>
                      {typeof theatre.parkingCarFree === 'number' && typeof theatre.parkingBikeFree === 'number' && (
                        <span className="font-label text-[10px] text-dark-on-surface-variant tabular-nums">
                          {theatre.parkingStructureLabel ? `${theatre.parkingStructureLabel} · ` : ''}4W: {theatre.parkingCarFree} · 2W: {theatre.parkingBikeFree} free
                        </span>
                      )}
                    </div>
                    <span
                      className={`font-label text-label-sm tabular-nums shrink-0 ${
                        theatre.parkingTone === 'warning' ? 'text-warning' : 'text-success'
                      }`}
                    >
                      {theatre.parkingFree}
                      {theatre.parkingTotal ? ` / ${theatre.parkingTotal}` : ''} {theatre.parkingTone === 'warning' ? 'LEFT' : 'FREE'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded bg-dark-surface-container border border-dark-outline-variant flex items-center justify-between gap-2">
                    <span className="font-body text-body-sm text-dark-on-surface">
                      {theatre.foodLabel}
                    </span>
                    <span className="font-label text-label-sm text-metallic-gold shrink-0">
                      {theatre.foodBadge}
                    </span>
                  </div>
                </div>

                {/* Rotating 2–3 Screen Multi-Show Matrix (Shortlisted by Time & Language) */}
                {(() => {
                  const isMatrixOpen = expandedMatrixId === theatre.id;
                  const screenMatrix = filteredMatrix;
                  const activeScreenCount = (theatre.screensCount || 3) >= 3 ? 3 : 2;
                  return (
                    <div className="flex flex-col gap-3 pt-2 border-t border-dark-outline-variant">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-label text-[11px] text-dark-on-surface-variant tabular-nums">
                          {activeScreenCount} SCREENS ROTATING · {screenMatrix.length} SLOTS · {matchingShowsCount} MATCHING SHOWS
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedMatrixId(isMatrixOpen ? null : theatre.id);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-metallic-gold/60 text-metallic-gold hover:bg-dark-surface-container-high font-label text-[11px] cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                              {isMatrixOpen ? 'expand_less' : 'view_week'}
                            </span>
                            {isMatrixOpen ? 'Hide Screens' : 'Show Screen Schedule'}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenDirections(theatre);
                            }}
                            className="px-3 py-1 rounded border border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold font-label text-[11px] cursor-pointer"
                          >
                            Directions
                          </button>
                        </div>
                      </div>

                      {!isMatrixOpen ? (
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {screenMatrix.map((row) => {
                              const lead = row.screens[0];
                              const langCode = LANGUAGE_SHORT_CODES[lead.language] || lead.language.slice(0, 2).toUpperCase();
                              return (
                                <button
                                  key={row.showtime}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onBookTheatre(
                                      theatre.id,
                                      row.showtime,
                                      lead.movie.id,
                                      lead.size,
                                      lead.language,
                                      lead.audioType
                                    );
                                  }}
                                  className="px-2.5 py-1 rounded-sm bg-dark-surface-container-high border border-success/40 hover:border-metallic-gold font-label text-[11px] tabular-nums text-success hover:text-metallic-gold cursor-pointer transition-colors"
                                >
                                  {row.showtime}
                                  <span className="ml-1 text-[9px] text-dark-on-surface-variant">
                                    {langCode}{lead.audioType === 'Dubbed' ? ' DUB' : ''}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const first = screenMatrix[0]?.screens[0];
                              onBookTheatre(
                                theatre.id,
                                first?.showtime,
                                first?.movie.id,
                                first?.size,
                                first?.language,
                                first?.audioType
                              );
                            }}
                            className="px-3.5 py-1.5 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-sm cursor-pointer shrink-0"
                          >
                            Book ({theatre.seatCapacity})
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex flex-col gap-2"
                        >
                          <p className="font-body text-[11px] text-dark-on-surface-variant">
                            Different movies play simultaneously across Big (528), Medium (262), and Small (118) screens — including regional dubbed shows. Click any screen to book.
                          </p>
                          <div className="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1">
                            {screenMatrix.map((slot) => (
                              <div
                                key={slot.showtime}
                                className="rounded bg-dark-surface-container border border-dark-outline-variant p-2.5 flex flex-col gap-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-label text-[11px] text-metallic-gold tabular-nums">
                                    {slot.showtime} · {slot.slotTag.toUpperCase()}
                                  </span>
                                  {slot.slotIndex > 0 && (
                                    <span className="font-label text-[10px] text-success">
                                      ↻ SCREENS ROTATED
                                    </span>
                                  )}
                                </div>
                                <div
                                  className={`grid gap-2 ${
                                    slot.screens.length === 3
                                      ? 'grid-cols-1 sm:grid-cols-3'
                                      : slot.screens.length === 2
                                        ? 'grid-cols-1 sm:grid-cols-2'
                                        : 'grid-cols-1 sm:grid-cols-2'
                                  }`}
                                >
                                  {slot.screens.map((sc) => {
                                    const badgeStyle =
                                      sc.size === 'big'
                                        ? 'bg-cinema-red/20 border-cinema-red/50 text-cinema-red'
                                        : sc.size === 'medium'
                                          ? 'bg-metallic-gold/15 border-metallic-gold/50 text-metallic-gold'
                                          : 'bg-dark-tertiary/15 border-dark-tertiary/50 text-dark-tertiary';
                                    return (
                                      <button
                                        key={`${slot.showtime}-${sc.screenNumber}`}
                                        type="button"
                                        onClick={() =>
                                          onBookTheatre(
                                            theatre.id,
                                            slot.showtime,
                                            sc.movie.id,
                                            sc.size,
                                            sc.language,
                                            sc.audioType
                                          )
                                        }
                                        className="rounded border border-dark-outline-variant bg-dark-surface-container-high hover:border-metallic-gold p-2 text-left flex flex-col gap-1 transition-colors cursor-pointer"
                                      >
                                        <div className="flex items-center justify-between gap-1">
                                          <span className="font-label text-[10px] text-dark-on-surface-variant">
                                            {sc.screenName}
                                          </span>
                                          <span
                                            className={`px-1.5 py-0.5 rounded border font-label text-[9px] tabular-nums ${badgeStyle}`}
                                          >
                                            {sc.sizeLabel} · {sc.seatsCount}
                                          </span>
                                        </div>
                                        <span className="font-title text-body-sm font-semibold text-dark-on-surface truncate">
                                          {sc.movie.title}
                                        </span>
                                        <div className="flex items-center gap-1 flex-wrap">
                                          <span
                                            className={`px-1.5 py-0.5 rounded font-label text-[9px] ${
                                              sc.audioType === 'Dubbed'
                                                ? 'bg-metallic-gold/20 border border-metallic-gold/50 text-metallic-gold'
                                                : 'bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface'
                                            }`}
                                          >
                                            {sc.language} · {sc.audioType.toUpperCase()}
                                          </span>
                                        </div>
                                        <div className="flex items-center justify-between text-[10px] text-dark-on-surface-variant tabular-nums">
                                          <span>{sc.format}</span>
                                          <span className={sc.soldPct >= 80 ? 'text-warning' : 'text-success'}>
                                            {100 - sc.soldPct}% free
                                          </span>
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </article>
            );
          })}

          {visibleEntries.length === 0 && (
            <div className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-10 text-center flex flex-col items-center gap-3">
              <p className="font-title text-title-md text-dark-on-surface">
                No theatres in {currentCity} match your time or language shortlist.
              </p>
              <button
                type="button"
                onClick={resetAllShortlist}
                className="px-4 py-2 rounded border border-metallic-gold text-metallic-gold font-label text-label-sm cursor-pointer"
              >
                Reset Search &amp; Filters
              </button>
            </div>
          )}
        </section>

        {/* Right: Interactive Map & AI Forecast */}
        <aside
          className={`lg:col-span-5 flex flex-col gap-4 lg:sticky lg:top-24 ${
            mobileTab === 'list' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="rounded-lg bg-midnight-black border border-dark-outline-variant p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-lg text-metallic-gold">
                {currentCity.toUpperCase()} CINEMA MAP
              </span>
              <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
                {visibleTheatres.length} PINS LIVE
              </span>
            </div>

            <svg
              viewBox="0 0 420 280"
              className="w-full rounded bg-dark-surface-container-low border border-dark-outline-variant"
              aria-label={`Nearby theatres map for ${currentCity}`}
            >
              <line x1="0" y1="70" x2="420" y2="70" stroke="#2A2930" strokeWidth="2" />
              <line x1="0" y1="160" x2="420" y2="160" stroke="#2A2930" strokeWidth="3" />
              <line x1="0" y1="230" x2="420" y2="230" stroke="#222128" strokeWidth="1.5" />
              <line x1="120" y1="0" x2="120" y2="280" stroke="#2A2930" strokeWidth="2" />
              <line x1="270" y1="0" x2="270" y2="280" stroke="#2A2930" strokeWidth="3" />
              <circle
                cx="200"
                cy="145"
                r="55"
                fill="none"
                stroke="#D4AF37"
                strokeOpacity="0.25"
                strokeDasharray="4 4"
              />
              <circle
                cx="200"
                cy="145"
                r="110"
                fill="none"
                stroke="#D4AF37"
                strokeOpacity="0.15"
                strokeDasharray="4 4"
              />
              <circle cx="200" cy="145" r="12" fill="#22C55E" fillOpacity="0.22" />
              <circle cx="200" cy="145" r="5" fill="#22C55E" />
              <text x="200" y="168" textAnchor="middle" fill="#22C55E" fontSize="9" fontWeight="600">
                YOU ({currentCity.toUpperCase()})
              </text>

              {visibleTheatres.map((t, idx) => {
                const active = t.id === selectedTheatre.id;
                return (
                  <g
                    key={t.id}
                    onClick={() => setSelectedPinId(t.id)}
                    className="cursor-pointer"
                  >
                    {active && (
                      <circle cx={t.mapX} cy={t.mapY} r="19" fill="#C8102E" fillOpacity="0.25" />
                    )}
                    <circle
                      cx={t.mapX}
                      cy={t.mapY}
                      r={active ? 12 : 10}
                      fill={active ? '#C8102E' : '#1F1F25'}
                      stroke="#D4AF37"
                      strokeWidth="2"
                    />
                    <text
                      x={t.mapX}
                      y={t.mapY + 3.5}
                      textAnchor="middle"
                      fill={active ? '#FFFFFF' : '#D4AF37'}
                      fontSize="9"
                      fontWeight="bold"
                    >
                      {idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="flex items-center justify-between text-body-sm text-dark-on-surface-variant gap-2">
              <span className="truncate">
                {selectedTheatre.shortName} · {selectedTheatre.screensCount}{' '}
                {selectedTheatre.screensCount === 1 ? 'screen' : 'screens'}
              </span>
              <span className="text-success tabular-nums shrink-0">{selectedTheatre.distanceKm} km away</span>
            </div>
          </div>

          <div className="rounded-lg bg-dark-surface-container-low border border-metallic-gold p-4 flex flex-col gap-2">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-metallic-gold text-title-md" aria-hidden="true">
                auto_awesome
              </span>
              <span className="font-title text-title-md text-dark-on-surface">
                {currentCity} AI Forecast
              </span>
            </div>
            <p className="font-body text-body-sm text-dark-on-surface-variant leading-relaxed">
              {selectedTheatre.forecast}
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
};
