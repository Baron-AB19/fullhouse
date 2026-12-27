import type { Movie, Theatre, TheatreSize } from '../types';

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
}

export interface TimeSlotMatrixRow {
  slotIndex: number;
  showtime: string;
  slotTag: string;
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

function getSlotTag(idx: number, total: number): string {
  if (idx === 0) return 'Morning Show';
  if (idx === total - 1 && total >= 4) return 'Night Show';
  if (idx === 1) return 'Matinee';
  if (idx === 2) return 'Afternoon';
  if (idx === 3) return 'Evening';
  return 'Prime Show';
}

/**
 * Organizes 2 or 3 simultaneous screens (Big 528, Medium 262, Small 118)
 * playing different movies at the same showtime — rotating screen sizes
 * between movies for every consecutive show slot (vice versa).
 */
export function buildTheatreScreenMatrix(
  theatre: Theatre,
  allMovies: Movie[]
): TimeSlotMatrixRow[] {
  const activeMovies = allMovies.filter((m) => m.status === 'now_showing');
  const pool = activeMovies.length >= 3 ? activeMovies : allMovies;

  // Use 3 simultaneous screens for multiplexes, 2 screens for smaller twin venues
  const screenCount = (theatre.screensCount || 3) >= 3 ? 3 : 2;
  const activeScreens = SCREEN_PROFILES.slice(0, screenCount);

  // Pick a distinct 3-movie (or 2-movie) rotation per theatre so different theatres feature varied lineups
  const theatreOffset = hashStr(theatre.id) % pool.length;
  const featuredMovies: Movie[] = [];
  for (let i = 0; i < screenCount; i++) {
    featuredMovies.push(pool[(theatreOffset + i) % pool.length]);
  }

  return theatre.showtimes.map((showtime, slotIdx) => {
    // Rotate assignment backward/forward on every next show so each movie cycles Big -> Small -> Medium -> Big
    const shift = slotIdx % screenCount;
    const screens: ScreenSlotAssignment[] = activeScreens.map((profile, sIdx) => {
      const movieIdx = (sIdx + screenCount - shift) % screenCount;
      const movie = featuredMovies[movieIdx];
      const seed = hashStr(`${theatre.id}-${showtime}-${profile.screenNumber}`);
      const soldPct = 42 + (seed % 50); // 42% – 91% realistic occupancy
      return {
        ...profile,
        movie,
        showtime,
        soldPct,
      };
    });

    return {
      slotIndex: slotIdx,
      showtime,
      slotTag: getSlotTag(slotIdx, theatre.showtimes.length),
      screens,
    };
  });
}

export function getScreensAtShowtime(
  theatre: Theatre,
  allMovies: Movie[],
  showtime: string
): { current: TimeSlotMatrixRow; next: TimeSlotMatrixRow } {
  const matrix = buildTheatreScreenMatrix(theatre, allMovies);
  const idx = matrix.findIndex((r) => r.showtime === showtime);
  const safeIdx = idx >= 0 ? idx : 0;
  const nextIdx = (safeIdx + 1) % matrix.length;
  return {
    current: matrix[safeIdx],
    next: matrix[nextIdx],
  };
}
