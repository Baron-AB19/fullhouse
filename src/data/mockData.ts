import type { AppState, Movie, SeatConfig, Theatre } from '../types';
import { DEFAULT_FOOD_MENU } from './foodMenuData';
import { buildInitialParkingBays } from './parkingData';
import { INITIAL_COMMUNITY_REVIEWS } from './reviewsData';
import { getCityTheatresList, RAW_THEATRES_BY_CITY } from './theatresData';

// Stitch hotlinked media assets from /design/*.html (permitted by design/prompt.txt)
export const IMAGES = {
  hero: 'https://lh3.googleusercontent.com/aida/ALJJyrD2wweVpQuNeJGIJlZ3vLhARklq31ohTuY0qb6b_g0__NXkZEDULmJ0kKjW_g2kPuwx6643ZWZikUzqB1m4equrZ9lDqXrPMgSV8YL6zvBePgpwaouIwWBm8qsX9QxnJDPZm5-uGuNINdz7eKr71Kuhhx3r_UbbUAoFskM2Bqq23BOsqEp_YWs3xtWQRr0og_nsr3RpgLDTZVl0VwMayY-as_wX9zCXSqtoJ3U572HT-0NqLwdHxIphxQMJb5hIzA',
  hollywood: 'https://lh3.googleusercontent.com/aida/ALJJyrAXlOS3PVaHdMFkZuplYeEdU0vWWNkIw5LruvmJwsWjrFCpvACOTvxJz2Xtt8wO585ZtBfx9W2hSxoyb9NCilxeMM1vTNzMmgkjNK9QaEDyrcWlrbR7NxgLWXzN2BqByqK2TsI3jRVNXQ1rj2h1wHxcvAKaL_n0LVZxcbR0k4fA_x-Wbq2TBax60EVJuBpZ6mlnkj4NN2RZ1pv7Pw3GaywdgutpzNFNJQDNyKRdfHamBAbkY_UWuWftRl8',
  kollywood: 'https://lh3.googleusercontent.com/aida/ALJJyrA33yzN-tIB903u0OFq13ow0rRV6xDJyF1ZNizbV4kqeUWxn9DFPj7uAgTMsmrLaG4J-7w75It5P6vrmUmXMMJvksbgCsYyGSBdkUOGTRLZDfhGDfdwG5aq-esRYoC8EfW4uqZ4HZAeqqtkCZwNiSvDQjr4xLoGtUuGpBCw_CgA_WAJKxZYtfmokCV1_GvSkcpu2sB_IgRwNpeK2V1kahh1p0nspg8bdJ-QPytZjXlGuEWeVvTkxgfPcqpN',
  bollywood: 'https://lh3.googleusercontent.com/aida/ALJJyrCFZDoLTlyklXSwPUFewBI-ihwBtGKVF72s-7V4CdqidN9ZDRuV6bKOk1g4wsE-YLaSBe4nvCA7EIY0YzzDJmC6SVnQLx5Nz5TiqsqwuxyoYbvCdMey8VQYcJgNUlisieHi4zIjM09dH90n3k3Sq1thMK9q2RftwVZkkcADap4LqOsn3PItREoV897bZ_A-NIeTPw9jOGiMXATSuuKJXNjjq3wkT7MBMqMUKB3nGbJjPLX9F8Cya-15gkzE',
  scifi: 'https://lh3.googleusercontent.com/aida/ALJJyrAXSmIGkLWB06aTEosuEdf9MBXphm3wx9osR4Q1SxYNkK_JB4tD2ZcYrTKWgdAP2w5hOo2nmrrVpgOy11uz9iHzeOGtFDWgL8F1Z1hVUmFz6xhtwP7mMn9p4o1yAxSYQEhrE_YAYAmDaMHoDKSQ5vvve1NYGmvy2ayaUhX5LkR9Rh9YDKqCu6-eGboJjLmrTJy5J0kXiMgBkMO1XYfZYZDy4gqBWYX5As3zTqR90w6UpF24wr_ceQ',
};

export const SUPPORTED_CITIES = [
  'Bengaluru',
  'Mumbai',
  'Delhi NCR',
  'Hyderabad',
  'Chennai',
  'London',
  'Dubai',
  'Singapore',
  'New York',
];

export const INITIAL_MOVIES: Movie[] = [
  {
    id: 'eclipse-horizon',
    title: 'Eclipse Horizon',
    industry: 'hollywood',
    genre: 'Sci-Fi Thriller',
    duration: '2h 24m',
    format: 'IMAX Laser · Dolby Atmos',
    rating: '9.2',
    showsCount: 28,
    status: 'now_showing',
    poster: IMAGES.hero,
    badge: 'PREMIERE',
    badgeVariant: 'gold',
    tagline: 'One signal from the abyss. Every seat in the house feels the impact.',
    ageRating: 'UA 13+',
    reviewsCount: '14.8k reviews',
    matchScore: 98,
  },
  {
    id: 'velvet-rain',
    title: 'Velvet Rain',
    industry: 'hollywood',
    genre: 'Neo-Noir Thriller',
    duration: '2h 12m',
    format: '4DX',
    rating: '8.9',
    showsCount: 18,
    status: 'now_showing',
    poster: IMAGES.hollywood,
    badge: 'HOLLYWOOD',
    badgeVariant: 'dark',
    matchScore: 92,
  },
  {
    id: 'vazhiye-veeran',
    title: 'Vazhiye Veeran',
    industry: 'kollywood',
    genre: 'Action Drama',
    duration: '2h 38m',
    format: 'Dolby Atmos',
    rating: '9.4',
    showsCount: 32,
    status: 'now_showing',
    poster: IMAGES.kollywood,
    badge: 'KOLLYWOOD',
    badgeVariant: 'dark',
    matchScore: 94,
  },
  {
    id: 'darbar-e-ishq',
    title: 'Darbar-e-Ishq',
    industry: 'bollywood',
    genre: 'Royal Romance',
    duration: '2h 45m',
    format: 'Luxe 2D',
    rating: '8.7',
    showsCount: 21,
    status: 'now_showing',
    poster: IMAGES.bollywood,
    badge: 'BOLLYWOOD',
    badgeVariant: 'dark',
    matchScore: 91,
  },
  {
    id: 'obsidian-protocol',
    title: 'Obsidian Protocol',
    industry: 'hollywood',
    genre: 'Sci-Fi Mystery',
    duration: '2h 18m',
    format: 'IMAX Laser',
    rating: '9.1',
    showsCount: 14,
    status: 'now_showing',
    poster: IMAGES.scifi,
    badge: 'AI PICK · 98%',
    badgeVariant: 'gold',
    matchScore: 98,
  },
  {
    id: 'midnight-sovereign',
    title: 'Midnight Sovereign',
    industry: 'hollywood',
    genre: 'Espionage Thriller',
    duration: '2h 20m',
    format: 'IMAX Laser',
    rating: '9.0',
    showsCount: 0,
    status: 'upcoming',
    poster: IMAGES.hollywood,
    badge: 'NEXT FRIDAY',
    badgeVariant: 'gold',
    releaseDate: 'Releasing Next Friday',
  },
  {
    id: 'kaveri-chronicles',
    title: 'Kaveri Chronicles',
    industry: 'kollywood',
    genre: 'Historical Epic',
    duration: '2h 52m',
    format: 'Dolby Atmos',
    rating: '9.3',
    showsCount: 0,
    status: 'upcoming',
    poster: IMAGES.kollywood,
    badge: 'KOLLYWOOD',
    badgeVariant: 'dark',
    releaseDate: 'Releasing Jan 8',
  },
  {
    id: 'royal-mirage',
    title: 'Royal Mirage',
    industry: 'bollywood',
    genre: 'Period Drama',
    duration: '2h 35m',
    format: '4K Laser',
    rating: '8.8',
    showsCount: 0,
    status: 'upcoming',
    poster: IMAGES.bollywood,
    badge: 'BOLLYWOOD',
    badgeVariant: 'dark',
    releaseDate: 'Releasing Jan 15',
  },
];

export const THEATRES_BY_CITY: Record<string, Theatre[]> = RAW_THEATRES_BY_CITY;

export function getTheatresForCity(city: string): Theatre[] {
  return getCityTheatresList(city);
}

export function getCurrencyForCity(city: string): { symbol: string; rate: number } {
  switch (city) {
    case 'London':
      return { symbol: '£', rate: 0.055 };
    case 'Dubai':
      return { symbol: 'AED ', rate: 0.22 };
    case 'Singapore':
      return { symbol: 'S$', rate: 0.068 };
    case 'New York':
      return { symbol: '$', rate: 0.065 };
    default:
      return { symbol: '₹', rate: 1 };
  }
}

export function formatMoney(amountInr: number, city: string): string {
  const { symbol, rate } = getCurrencyForCity(city);
  const converted = Math.round(amountInr * rate);
  return rate === 1
    ? `${symbol}${converted.toLocaleString('en-IN')}`
    : `${symbol}${Math.max(1, converted).toLocaleString('en-US')}`;
}

function getCityTierPrices(city: string): { classic: number; executive: number; prime: number; royal: number } {
  switch (city) {
    case 'Chennai':
      // Real Tamil Nadu regulated cinema rates
      return { classic: 60, executive: 120, prime: 150, royal: 190 };
    case 'Hyderabad':
      // Real Telangana cinema rates
      return { classic: 80, executive: 140, prime: 180, royal: 250 };
    case 'Mumbai':
      return { classic: 130, executive: 190, prime: 250, royal: 350 };
    case 'Delhi NCR':
      return { classic: 120, executive: 180, prime: 230, royal: 330 };
    case 'London':
      return { classic: 165, executive: 220, prime: 270, royal: 330 }; // ~£9–£18
    case 'Dubai':
      return { classic: 160, executive: 210, prime: 275, royal: 340 }; // ~AED 35–75
    case 'Singapore':
      return { classic: 150, executive: 205, prime: 250, royal: 310 }; // ~S$10–S$21
    case 'New York':
      return { classic: 185, executive: 230, prime: 275, royal: 340 }; // ~$12–$22
    default:
      // Bengaluru realistic multiplex rates
      return { classic: 110, executive: 170, prime: 220, royal: 310 };
  }
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function buildAuditoriumLayout(
  size: import('../types').TheatreSize,
  seedKey: string,
  maintenanceSeatIds: string[] = [],
  city: string = 'Bengaluru'
): import('../types').AuditoriumLayout {
  const baseSeed = hashSeed(`${seedKey}-${size}`);
  const p = getCityTierPrices(city);

  const tierSpecs: Record<
    import('../types').TheatreSize,
    {
      name: string;
      screenLabel: string;
      sweetSpotRow: string;
      distanceMetersBase: number;
      tiers: import('../types').AuditoriumTierGroup[];
    }
  > = {
    big: {
      name: 'Audi 1 · Grand Mega Hall',
      screenLabel: 'GIANT 70MM / IMAX LASER SCREEN · THIS WAY',
      sweetSpotRow: 'N',
      distanceMetersBase: 32,
      // Total: 18 + (5*26=130) + (8*28=224) + (6*26=156) = 528 seats
      tiers: [
        {
          tier: 'royal',
          label: 'ROYAL RECLINER',
          subtitle: 'Top Row Recliner · Row T',
          price: p.royal,
          rows: [{ row: 'T', seats: 18, aislesAfter: [5, 13], tier: 'royal', price: p.royal }],
        },
        {
          tier: 'prime',
          label: 'BALCONY / PRIME',
          subtitle: 'Best Acoustic Zone · Rows O – S',
          price: p.prime,
          rows: ['S', 'R', 'Q', 'P', 'O'].map((row) => ({
            row,
            seats: 26,
            aislesAfter: [6, 20],
            tier: 'prime' as const,
            price: p.prime,
          })),
        },
        {
          tier: 'executive',
          label: 'FIRST CLASS / EXECUTIVE',
          subtitle: 'Panoramic Stadium Rows · Rows G – N',
          price: p.executive,
          rows: ['N', 'M', 'L', 'K', 'J', 'I', 'H', 'G'].map((row) => ({
            row,
            seats: 28,
            aislesAfter: [7, 21],
            tier: 'executive' as const,
            price: p.executive,
            accessibleNums: row === 'G' ? [27, 28] : undefined,
          })),
        },
        {
          tier: 'classic',
          label: 'SECOND CLASS / CLASSIC',
          subtitle: 'Budget Front Rows · Rows A – F',
          price: p.classic,
          rows: ['F', 'E', 'D', 'C', 'B', 'A'].map((row) => ({
            row,
            seats: 26,
            aislesAfter: [6, 20],
            tier: 'classic' as const,
            price: p.classic,
          })),
        },
      ],
    },
    medium: {
      name: 'Audi 2 · Standard Multiplex',
      screenLabel: '4K LASER DOLBY ATMOS SCREEN · THIS WAY',
      sweetSpotRow: 'H',
      distanceMetersBase: 22,
      // Total: 12 + (4*22=88) + (4*24=96) + (3*22=66) = 262 seats
      tiers: [
        {
          tier: 'royal',
          label: 'RECLINER',
          subtitle: 'Wide Lounge Row · Row L',
          price: p.royal,
          rows: [{ row: 'L', seats: 12, aislesAfter: [3, 9], tier: 'royal', price: p.royal }],
        },
        {
          tier: 'prime',
          label: 'PRIME',
          subtitle: 'Center Sweet Spot · Rows H – K',
          price: p.prime,
          rows: ['K', 'J', 'I', 'H'].map((row) => ({
            row,
            seats: 22,
            aislesAfter: [5, 17],
            tier: 'prime' as const,
            price: p.prime,
          })),
        },
        {
          tier: 'executive',
          label: 'EXECUTIVE',
          subtitle: 'Mid-Hall Stadium Rows · Rows D – G',
          price: p.executive,
          rows: ['G', 'F', 'E', 'D'].map((row) => ({
            row,
            seats: 24,
            aislesAfter: [6, 18],
            tier: 'executive' as const,
            price: p.executive,
            accessibleNums: row === 'D' ? [23, 24] : undefined,
          })),
        },
        {
          tier: 'classic',
          label: 'CLASSIC',
          subtitle: 'Value Front Rows · Rows A – C',
          price: p.classic,
          rows: ['C', 'B', 'A'].map((row) => ({
            row,
            seats: 22,
            aislesAfter: [5, 17],
            tier: 'classic' as const,
            price: p.classic,
          })),
        },
      ],
    },
    small: {
      name: 'Audi 3 · Compact Screen',
      screenLabel: '4K LASER SCREEN · THIS WAY',
      sweetSpotRow: 'F',
      distanceMetersBase: 15,
      // Total: 10 + (5*16=80) + (2*14=28) = 118 seats
      tiers: [
        {
          tier: 'royal',
          label: 'RECLINER',
          subtitle: 'Rear Comfort Row · Row H',
          price: p.royal,
          rows: [{ row: 'H', seats: 10, aislesAfter: [2, 8], tier: 'royal', price: p.royal }],
        },
        {
          tier: 'executive',
          label: 'EXECUTIVE',
          subtitle: 'Balanced Sightline · Rows C – G',
          price: p.executive,
          rows: ['G', 'F', 'E', 'D', 'C'].map((row) => ({
            row,
            seats: 16,
            aislesAfter: [4, 12],
            tier: 'executive' as const,
            price: p.executive,
            accessibleNums: row === 'C' ? [15, 16] : undefined,
          })),
        },
        {
          tier: 'classic',
          label: 'CLASSIC',
          subtitle: 'Front Value Rows · Rows A – B',
          price: p.classic,
          rows: ['B', 'A'].map((row) => ({
            row,
            seats: 14,
            aislesAfter: [3, 11],
            tier: 'classic' as const,
            price: p.classic,
          })),
        },
      ],
    },
    tiny: {
      name: 'Audi 4 · Boutique Mini Lounge',
      screenLabel: 'INTIMATE 4K LASER SCREEN · THIS WAY',
      sweetSpotRow: 'E',
      distanceMetersBase: 10,
      // Total: (2*8=16) + (4*10=40) = 56 seats
      tiers: [
        {
          tier: 'royal',
          label: 'LUXE PODS',
          subtitle: 'Private Table Seating · Rows E – F',
          price: p.royal,
          rows: ['F', 'E'].map((row) => ({
            row,
            seats: 8,
            aislesAfter: [4],
            tier: 'royal' as const,
            price: p.royal,
          })),
        },
        {
          tier: 'prime',
          label: 'BOUTIQUE CLUB',
          subtitle: 'Intimate Plush Rows · Rows A – D',
          price: p.executive,
          rows: ['D', 'C', 'B', 'A'].map((row) => ({
            row,
            seats: 10,
            aislesAfter: [2, 8],
            tier: 'prime' as const,
            price: p.executive,
            accessibleNums: row === 'D' ? [9, 10] : undefined,
          })),
        },
      ],
    },
  };

  const spec = tierSpecs[size];
  const seats: SeatConfig[] = [];
  let totalSeats = 0;

  spec.tiers.forEach((tierGroup, tIdx) => {
    tierGroup.rows.forEach((rowSpec, rIdx) => {
      totalSeats += rowSpec.seats;
      for (let num = 1; num <= rowSpec.seats; num++) {
        const id = `${rowSpec.row}${num}`;
        const cellHash = (baseSeed + tIdx * 97 + rIdx * 53 + num * 31) % 100;
        const isSweetCenter =
          rowSpec.row === spec.sweetSpotRow &&
          num >= Math.floor(rowSpec.seats / 2) - 1 &&
          num <= Math.floor(rowSpec.seats / 2) + 2;

        const soldThreshold = isSweetCenter
          ? 0
          : rowSpec.tier === 'classic'
            ? 14
            : rowSpec.tier === 'royal'
              ? 36
              : 32;

        let status: SeatConfig['status'] = 'available';
        if (maintenanceSeatIds.includes(id)) {
          status = 'maintenance';
        } else if (!isSweetCenter && cellHash < soldThreshold) {
          status = 'sold';
        } else if (!isSweetCenter && cellHash >= soldThreshold && cellHash < soldThreshold + 4) {
          status = 'held';
        }

        seats.push({
          id,
          row: rowSpec.row,
          num,
          tier: rowSpec.tier,
          price: rowSpec.price,
          status,
          accessible: rowSpec.accessibleNums?.includes(num),
        });
      }
    });
  });

  return {
    size,
    name: spec.name,
    screenLabel: spec.screenLabel,
    totalSeats,
    sweetSpotRow: spec.sweetSpotRow,
    distanceMetersBase: spec.distanceMetersBase,
    tiers: spec.tiers,
    seats,
  };
}

export const INITIAL_THEATRES: Theatre[] = getTheatresForCity('Bengaluru');

export const FEATURED_PARTNER_THEATRES = INITIAL_THEATRES.map((t) => ({
  id: t.id,
  name: t.shortName,
  distance: `${t.distanceKm} km`,
  facilities: t.facilities,
  showtimes: t.showtimes,
}));

export const INITIAL_SEAT_LAYOUT: SeatConfig[] = [
  // Row G: Royal Recliner
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => ({
    id: `G${num}`,
    row: 'G',
    num,
    tier: 'royal' as const,
    price: 620,
    status: (num === 3 || num === 4 ? 'sold' : 'available') as SeatConfig['status'],
  })),
  // Row F: Executive
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => ({
    id: `F${num}`,
    row: 'F',
    num,
    tier: 'executive' as const,
    price: 380,
    status: (num === 5 || num === 6 ? 'held' : 'available') as SeatConfig['status'],
  })),
  // Row E: Executive + Accessible
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => ({
    id: `E${num}`,
    row: 'E',
    num,
    tier: 'executive' as const,
    price: 380,
    status: (num === 3 || num === 4 ? 'sold' : 'available') as SeatConfig['status'],
    accessible: num === 9 || num === 10,
  })),
];

export const REVENUE_CHART_DATA = [
  { day: 'MON', tickets: 80, food: 22, parking: 10, label: '₹32.4L' },
  { day: 'TUE', tickets: 74, food: 22, parking: 10, label: '₹29.8L' },
  { day: 'WED', tickets: 88, food: 24, parking: 10, label: '₹36.1L' },
  { day: 'THU', tickets: 96, food: 26, parking: 10, label: '₹41.5L' },
  { day: 'FRI', tickets: 112, food: 28, parking: 12, label: '₹52.8L' },
  { day: 'SAT', tickets: 122, food: 28, parking: 12, label: '₹58.9L' },
  { day: 'SUN', tickets: 116, food: 28, parking: 12, label: '₹54.2L' },
];

export const DEFAULT_APP_STATE: AppState = {
  currentCity: 'Bengaluru',
  currentRole: 'Moviegoer',
  userName: 'Aarav Sharma',
  userEmail: 'aarav@fullhouse.cinema',
  isSignedIn: false,
  movies: INITIAL_MOVIES,
  selectedMovieId: 'eclipse-horizon',
  selectedTheatreId: 'blr-pvr-orion',
  selectedShowtime: '7:30 PM',
  activeBooking: {
    id: 'FH-89421',
    movieTitle: 'Eclipse Horizon',
    format: 'IMAX Laser 2D',
    theatreName: 'Orion Grand IMAX',
    audi: 'Audi 1',
    city: 'Bengaluru',
    showtime: '7:30 PM',
    dateLabel: 'Tonight',
    seats: ['G8', 'G9', 'G10'],
    seatSubtotal: 1350,
    foodItems: [
      { name: 'Truffle Butter Popcorn (L)', qty: 1, price: 420 },
      { name: 'Cold Brew Espresso', qty: 2, price: 360 },
    ],
    foodTotal: 780,
    parkingType: '4w',
    parkingBay: 'B1 · P-014',
    parkingTotal: 40,
    convenienceFee: 145,
    totalPaid: 2395,
    pointsEarned: 240,
    status: 'upcoming',
    groupSplit: [
      { initials: 'YO', name: 'You (Host)', seat: 'G8', note: 'Paid via Razorpay UPI', amount: 799, host: true },
      { initials: 'PR', name: 'Priya M.', seat: 'G9', note: 'Shared Pass Sent', amount: 798 },
      { initials: 'AR', name: 'Arjun K.', seat: 'G10', note: 'Shared Pass Sent', amount: 798 },
    ],
  },
  history: [
    {
      id: 'FH-89421',
      movieTitle: 'Eclipse Horizon',
      format: 'IMAX Laser 2D',
      theatreName: 'Orion Grand IMAX',
      audi: 'Audi 1',
      city: 'Bengaluru',
      showtime: '7:30 PM',
      dateLabel: 'TONIGHT',
      seats: ['G8', 'G9', 'G10'],
      seatSubtotal: 1350,
      foodItems: [
        { name: 'Truffle Butter Popcorn (L)', qty: 1, price: 420 },
        { name: 'Cold Brew Espresso', qty: 2, price: 360 },
      ],
      foodTotal: 780,
      parkingType: '4w',
      parkingBay: 'B1 · P-014',
      parkingTotal: 40,
      convenienceFee: 145,
      totalPaid: 2395,
      pointsEarned: 240,
      status: 'upcoming',
      groupSplit: [
        { initials: 'YO', name: 'You (Host)', seat: 'G8', note: 'Paid via Razorpay UPI', amount: 799, host: true },
        { initials: 'PR', name: 'Priya M.', seat: 'G9', note: 'Shared Pass Sent', amount: 798 },
        { initials: 'AR', name: 'Arjun K.', seat: 'G10', note: 'Shared Pass Sent', amount: 798 },
      ],
    },
    {
      id: 'FH-88104',
      movieTitle: 'Velvet Horizon',
      format: 'Dolby Atmos',
      theatreName: 'Palazzo Luxe IMAX',
      audi: 'Audi 2',
      city: 'Mumbai',
      showtime: '9:15 PM',
      dateLabel: '18 DEC',
      seats: ['F6', 'F7'],
      seatSubtotal: 1120,
      foodItems: [{ name: 'Classic Salted Combo', qty: 1, price: 380 }],
      foodTotal: 380,
      parkingType: '4w',
      parkingBay: 'B2 · P-08',
      parkingTotal: 100,
      convenienceFee: 95,
      totalPaid: 1695,
      pointsEarned: 180,
      status: 'completed',
      userRating: 5,
      userReview: 'Razor-sharp projection and zero-queue snack pickup.',
      groupSplit: [
        { initials: 'YO', name: 'You (Host)', seat: 'F6–F7', note: 'Paid via Razorpay UPI', amount: 1695, host: true },
      ],
    },
  ],
  loyaltyPoints: 2480,
  redeemedVouchers: [],
  watchlistNotifyIds: [],
  maintenanceSeatIds: ['G11'],
  showSchedules: [
    {
      id: 's1',
      audi: 'audi1',
      movieTitle: 'Eclipse Horizon (Big · 528)',
      format: 'IMAX Laser',
      time: '10:30 AM',
      reclinerPrice: 280,
      sweetSpotPrice: 200,
      classicPrice: 110,
      soldPct: 74,
    },
    {
      id: 's2',
      audi: 'audi1',
      movieTitle: 'Vazhiye Veeran (Big · 528)',
      format: 'IMAX Laser',
      time: '1:45 PM',
      reclinerPrice: 310,
      sweetSpotPrice: 220,
      classicPrice: 110,
      soldPct: 86,
    },
    {
      id: 's3',
      audi: 'audi1',
      movieTitle: 'Darbar-e-Ishq (Big · 528)',
      format: 'IMAX Laser',
      time: '5:00 PM',
      reclinerPrice: 310,
      sweetSpotPrice: 220,
      classicPrice: 110,
      soldPct: 79,
    },
    {
      id: 's4',
      audi: 'audi2',
      movieTitle: 'Vazhiye Veeran (Med · 262)',
      format: 'Dolby Atmos',
      time: '10:30 AM',
      reclinerPrice: 280,
      sweetSpotPrice: 190,
      classicPrice: 110,
      soldPct: 71,
    },
    {
      id: 's5',
      audi: 'audi2',
      movieTitle: 'Darbar-e-Ishq (Med · 262)',
      format: 'Dolby Atmos',
      time: '1:45 PM',
      reclinerPrice: 290,
      sweetSpotPrice: 210,
      classicPrice: 110,
      soldPct: 82,
    },
    {
      id: 's6',
      audi: 'audi3',
      movieTitle: 'Darbar-e-Ishq (Small · 118)',
      format: '4K Laser',
      time: '10:30 AM',
      reclinerPrice: 250,
      sweetSpotPrice: 170,
      classicPrice: 110,
      soldPct: 68,
    },
  ],
  foodOrders: [
    {
      id: 'fo-1',
      token: '#FH-89421-FOOD-B',
      audi: 'Audi 1',
      seats: 'Seats G8–G10',
      pickupTime: 'Pickup 7:15 PM',
      status: 'preparing',
      items: [
        { name: '1× Truffle Butter Popcorn (Large)', qty: 1, note: 'EXTRA BUTTER', noteTone: 'gold' },
        { name: '2× Cold Brew Espresso', qty: 2, note: 'NO SUGAR', noteTone: 'muted' },
      ],
    },
    {
      id: 'fo-2',
      token: '#FH-89418-FOOD-B',
      audi: 'Audi 2',
      seats: 'Seats E4–E5',
      pickupTime: 'Pickup Now',
      status: 'ready',
      items: [
        { name: '2× Peri-Peri Nachos Platter', qty: 2, note: 'JALAPENO DIP', noteTone: 'gold' },
        { name: '1× Classic Salted Combo', qty: 1, note: 'REGULAR', noteTone: 'muted' },
      ],
    },
    {
      id: 'fo-3',
      token: '#FH-89425-FOOD-A',
      audi: 'Audi 1',
      seats: 'Seats H1–H4',
      pickupTime: 'Pickup 7:20 PM',
      status: 'preparing',
      items: [{ name: '2× Caramelized Gourmet Popcorn', qty: 2, note: 'TUB', noteTone: 'muted' }],
    },
  ],
  menuInventory: DEFAULT_FOOD_MENU,
  parkingBays: buildInitialParkingBays(),
  gateLogs: [
    { id: 'gl-1', plate: 'KA-01-MJ-4821', vehicleType: '4W', detail: 'Bay P-012 (B1) · QR Entry Verified', direction: 'IN', time: '6:52 PM' },
    { id: 'gl-2', plate: 'KA-05-HN-9012', vehicleType: '2W', detail: 'Level B2 · Slot T-008', direction: 'OUT', time: '6:48 PM' },
  ],
  cityMetrics: [
    { id: 'cm-1', cityCountry: 'Bengaluru, IN', region: 'india', theatresCount: 48, screensCount: 210, occupancyPct: 84, gmvLabel: '₹3.12 Cr', status: 'SYNCED' },
    { id: 'cm-2', cityCountry: 'Mumbai, IN', region: 'india', theatresCount: 64, screensCount: 290, occupancyPct: 81, gmvLabel: '₹4.05 Cr', status: 'SYNCED' },
    { id: 'cm-3', cityCountry: 'Chennai, IN', region: 'india', theatresCount: 39, screensCount: 168, occupancyPct: 88, gmvLabel: '₹2.48 Cr', status: 'SYNCED' },
    { id: 'cm-4', cityCountry: 'Dubai, AE', region: 'global', theatresCount: 14, screensCount: 92, occupancyPct: 76, gmvLabel: '₹1.85 Cr', status: 'SYNCED' },
    { id: 'cm-5', cityCountry: 'London, UK', region: 'global', theatresCount: 19, screensCount: 114, occupancyPct: 72, gmvLabel: '₹1.64 Cr', status: 'MAINT 1' },
  ],
  onboardingQueue: [
    { id: 'oq-1', name: 'Luxe Heritage Cinema', city: 'Hyderabad', screens: 6, note: 'PostGIS Pin OK', approved: false },
    { id: 'oq-2', name: 'Marina Bay IMAX', city: 'Singapore', screens: 8, note: 'Razorpay KYC OK', approved: false },
  ],
  reviews: INITIAL_COMMUNITY_REVIEWS,
  helpfulReviewIds: [],
};
