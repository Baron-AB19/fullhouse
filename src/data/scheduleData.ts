import type { Movie, Theatre, TheatreSize } from '../types';
import { getMovieLanguages } from './mockData';

export type ShowTimeBucket = 'all' | 'morning' | 'afternoon' | 'evening' | 'night';

export interface ScreenSlotAssignment {
  screenNumber: 1 | 2 | 3;
  screenName: string;
  size: Extract<TheatreSize, 'big' | 'medium' | 'small'>;
  sizeLabel: string;
  seatsCount: number;
  format: string;
  movie: Movie;
  showtime: string;
  soldPct: number;
  language: string;
  audioType: 'Original' | 'Dubbed';
  originalLanguage: string;
  dubbedOptions: string[];
}

export interface TimeSlotMatrixRow {
  slotIndex: number;
  showtime: string;
  slotTag: string;
  minutes: number;
  timeBucket: Exclude<ShowTimeBucket, 'all'>;
  screens: ScreenSlotAssignment[];
}

const SCREEN_PROFILES: {
  screenNumber: 1 | 2 | 3;
  screenName: string;
  size: Extract<TheatreSize, 'big' | 'medium' | 'small'>;
  sizeLabel: string;
  seatsCount: number;
  format: string;
}[] = [
  {
    screenNumber: 1,
    screenName: 'Screen 1',
    size: 'big',
    sizeLabel: 'BIG',
    seatsCount: 528,
    format: 'IMAX Laser',
  },
  {
    screenNumber: 2,
    screenName: 'Screen 2',
    size: 'medium',
    sizeLabel: 'MEDIUM',
    seatsCount: 262,
    format: 'Dolby Atmos',
  },
  {
    screenNumber: 3,
    screenName: 'Screen 3',
    size: 'small',
    sizeLabel: 'SMALL',
    seatsCount: 118,
    format: '4K Laser',
  },
];

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Parses showtimes like "10:30 AM", "1:45 PM", "9:50 PM" into minutes from midnight.
 */
export function parseShowtimeMinutes(showtime: string): number {
  const m = showtime.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return 12 * 60;
  let hours = parseInt(m[1], 10);
  const mins = parseInt(m[2], 10);
  const period = m[3].toUpperCase();
  if (period === 'AM' && hours === 12) hours = 0;
  if (period === 'PM' && hours !== 12) hours += 12;
  return hours * 60 + mins;
}

export function getTimeBucket(showtime: string): Exclude<ShowTimeBucket, 'all'> {
  const mins = parseShowtimeMinutes(showtime);
  if (mins < 12 * 60) return 'morning';
  if (mins < 16 * 60) return 'afternoon';
  if (mins < 20 * 60) return 'evening';
  return 'night';
}

function getSlotTag(idx: number, total: number): string {
  if (idx === 0) return 'Morning Show';
  if (idx === total - 1 && total >= 4) return 'Night Show';
  if (idx === 1) return 'Matinee';
  if (idx === 2) return 'Afternoon';
  if (idx === 3) return 'Evening';
  return 'Prime Show';
}

function getCityPreferredLanguages(city: string): string[] {
  switch (city) {
    case 'Chennai':
      return ['Tamil', 'English', 'Telugu', 'Hindi', 'Malayalam'];
    case 'Hyderabad':
      return ['Telugu', 'Hindi', 'English', 'Tamil', 'Kannada'];
    case 'Mumbai':
    case 'Delhi NCR':
      return ['Hindi', 'English', 'Tamil', 'Telugu'];
    case 'Bengaluru':
      return ['English', 'Kannada', 'Tamil', 'Hindi', 'Telugu', 'Malayalam'];
    default:
      return ['English', 'Hindi', 'Tamil', 'Telugu'];
  }
}

function pickShowLanguage(
  movie: Movie,
  city: string,
  slotIdx: number,
  screenNumber: number,
  theatreId: string
): { language: string; audioType: 'Original' | 'Dubbed'; originalLanguage: string; dubbedOptions: string[] } {
  const { original, dubbed } = getMovieLanguages(movie);
  const preferred = getCityPreferredLanguages(city);
  const localDubs = preferred.filter((l) => dubbed.includes(l));
  const candidateDubs = localDubs.length > 0 ? localDubs : dubbed;

  // Mix Original and regional Dubbed screenings deterministically so every theatre has authentic choices
  const seed = hashStr(`${theatreId}-${movie.id}-${slotIdx}-${screenNumber}`);
  const preferDubbed =
    candidateDubs.length > 0 &&
    ((slotIdx === 1 && screenNumber >= 2) ||
      (slotIdx >= 2 && screenNumber === 3) ||
      seed % 5 === 1 ||
      (city === 'Chennai' && original !== 'Tamil' && slotIdx % 2 === 1) ||
      (city === 'Hyderabad' && original !== 'Telugu' && slotIdx % 2 === 1) ||
      (city === 'Bengaluru' && original !== 'Kannada' && slotIdx === 2 && screenNumber === 2));

  if (preferDubbed) {
    const picked = candidateDubs[seed % candidateDubs.length];
    return {
      language: picked,
      audioType: 'Dubbed',
      originalLanguage: original,
      dubbedOptions: dubbed,
    };
  }

  return {
    language: original,
    audioType: 'Original',
    originalLanguage: original,
    dubbedOptions: dubbed,
  };
}

/**
 * Organizes 2 or 3 simultaneous screens (Big 528, Medium 262, Small 118)
 * playing different movies at the same showtime — rotating screen sizes
 * between movies for every consecutive show slot (vice versa),
 * with original and regional dubbed language assignments.
 */
export function buildTheatreScreenMatrix(
  theatre: Theatre,
  allMovies: Movie[],
  city?: string
): TimeSlotMatrixRow[] {
  const activeMovies = allMovies.filter((m) => m.status === 'now_showing');
  const pool = activeMovies.length >= 3 ? activeMovies : allMovies;
  const resolvedCity = city || theatre.city;

  const screenCount = (theatre.screensCount || 3) >= 3 ? 3 : 2;
  const activeScreens = SCREEN_PROFILES.slice(0, screenCount);

  const theatreOffset = hashStr(theatre.id) % pool.length;
  const featuredMovies: Movie[] = [];
  for (let i = 0; i < screenCount; i++) {
    featuredMovies.push(pool[(theatreOffset + i) % pool.length]);
  }

  return theatre.showtimes.map((showtime, slotIdx) => {
    const shift = slotIdx % screenCount;
    const screens: ScreenSlotAssignment[] = activeScreens.map((profile, sIdx) => {
      const movieIdx = (sIdx + screenCount - shift) % screenCount;
      const movie = featuredMovies[movieIdx];
      const seed = hashStr(`${theatre.id}-${showtime}-${profile.screenNumber}`);
      const soldPct = 42 + (seed % 50);
      const langInfo = pickShowLanguage(movie, resolvedCity, slotIdx, profile.screenNumber, theatre.id);
      return {
        ...profile,
        movie,
        showtime,
        soldPct,
        ...langInfo,
      };
    });

    return {
      slotIndex: slotIdx,
      showtime,
      slotTag: getSlotTag(slotIdx, theatre.showtimes.length),
      minutes: parseShowtimeMinutes(showtime),
      timeBucket: getTimeBucket(showtime),
      screens,
    };
  });
}

export function getScreensAtShowtime(
  theatre: Theatre,
  allMovies: Movie[],
  showtime: string,
  city?: string
): { current: TimeSlotMatrixRow; next: TimeSlotMatrixRow } {
  const matrix = buildTheatreScreenMatrix(theatre, allMovies, city);
  const idx = matrix.findIndex((r) => r.showtime === showtime);
  const safeIdx = idx >= 0 ? idx : 0;
  const nextIdx = (safeIdx + 1) % matrix.length;
  return {
    current: matrix[safeIdx],
    next: matrix[nextIdx],
  };
}
