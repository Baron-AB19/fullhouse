export type ViewId =
  | 'movies'
  | 'theatres'
  | 'food-counter'
  | 'reviews'
  | 'booking'
  | 'pass'
  | 'rewards'
  | 'signin'
  | 'ops'
  | 'theatre-admin'
  | 'food-staff'
  | 'parking-staff'
  | 'super-admin';

export type UserRole =
  | 'Moviegoer'
  | 'Theatre Admin'
  | 'Food Staff'
  | 'Parking Staff'
  | 'Super Admin';

export type Industry = 'all' | 'hollywood' | 'kollywood' | 'bollywood';

export interface Movie {
  id: string;
  title: string;
  industry: Exclude<Industry, 'all'>;
  genre: string;
  duration: string;
  format: string;
  rating: string;
  showsCount: number;
  status: 'now_showing' | 'upcoming';
  poster: string;
  badge?: string;
  badgeVariant?: 'gold' | 'dark';
  tagline?: string;
  ageRating?: string;
  reviewsCount?: string;
  matchScore?: number;
  releaseDate?: string;
  originalLanguage?: string;
  dubbedLanguages?: string[];
}

export type TheatreSize = 'big' | 'medium' | 'small' | 'tiny';

export interface Theatre {
  id: string;
  name: string;
  shortName: string;
  city: string;
  distanceKm: number;
  formats: string;
  priceRange: string;
  parkingLabel: string;
  parkingFree: number;
  parkingTotal?: number;
  parkingCarFree?: number;
  parkingCarTotal?: number;
  parkingBikeFree?: number;
  parkingBikeTotal?: number;
  parkingEvTotal?: number;
  parkingStructureLabel?: string;
  parkingTone: 'success' | 'warning';
  foodLabel: string;
  foodBadge: string;
  showtimes: string[];
  aiBestMatch?: boolean;
  mapX: number;
  mapY: number;
  forecast: string;
  address: string;
  facilities: string;
  auditoriumSize?: TheatreSize;
  seatCapacity?: number;
  screensCount?: number;
  sizeLabel?: string;
}

export interface BookingRecord {
  id: string;
  movieTitle: string;
  format: string;
  language?: string;
  audioType?: 'Original' | 'Dubbed';
  theatreName: string;
  audi: string;
  city: string;
  showtime: string;
  dateLabel: string;
  seats: string[];
  seatSubtotal: number;
  foodItems: { name: string; qty: number; price: number }[];
  foodTotal: number;
  parkingType: '4w' | '2w' | 'none';
  parkingBay: string;
  parkingTotal: number;
  convenienceFee: number;
  totalPaid: number;
  pointsEarned: number;
  status: 'upcoming' | 'completed';
  userRating?: number;
  userReview?: string;
  groupSplit: { initials: string; name: string; seat: string; note: string; amount: number; host?: boolean }[];
}

export interface SeatConfig {
  id: string;
  row: string;
  num: number;
  tier: 'royal' | 'prime' | 'executive' | 'classic';
  price: number;
  status: 'available' | 'sold' | 'held' | 'maintenance';
  accessible?: boolean;
}

export interface AuditoriumRowSpec {
  row: string;
  seats: number;
  aislesAfter: number[];
  tier: SeatConfig['tier'];
  price: number;
  accessibleNums?: number[];
}

export interface AuditoriumTierGroup {
  tier: SeatConfig['tier'];
  label: string;
  subtitle: string;
  price: number;
  rows: AuditoriumRowSpec[];
}

export interface AuditoriumLayout {
  size: TheatreSize;
  name: string;
  screenLabel: string;
  totalSeats: number;
  sweetSpotRow: string;
  distanceMetersBase: number;
  tiers: AuditoriumTierGroup[];
  seats: SeatConfig[];
}

export interface ShowSchedule {
  id: string;
  audi: 'audi1' | 'audi2' | 'audi3';
  movieTitle: string;
  format: string;
  time: string;
  reclinerPrice: number;
  sweetSpotPrice: number;
  classicPrice: number;
  soldPct: number;
}

export interface FoodOrder {
  id: string;
  token: string;
  audi: string;
  seats: string;
  pickupTime: string;
  theatreName?: string;
  totalAmount?: number;
  status: 'preparing' | 'ready' | 'handed_over';
  items: { name: string; qty: number; note: string; noteTone: 'gold' | 'muted' }[];
}

export type FoodMenuCategory = 'combos' | 'popcorn' | 'snacks' | 'beverages' | 'desserts';

export interface MenuInventoryItem {
  id: string;
  name: string;
  price: number;
  portionsLeft: number;
  status: 'in_stock' | 'low_stock' | 'sold_out';
  category?: FoodMenuCategory;
  description?: string;
  veg?: boolean;
  sizeLabel?: string;
  prepMins?: number;
  bestseller?: boolean;
}

export interface ParkingBay {
  id: string;
  level: '4w' | '2w';
  status: 'free' | 'occ' | 'qr';
  deck?: string;
  ev?: boolean;
  overflow?: boolean;
}

export interface GateLog {
  id: string;
  plate: string;
  vehicleType: '4W' | '2W';
  detail: string;
  direction: 'IN' | 'OUT';
  time: string;
}

export interface CityMetric {
  id: string;
  cityCountry: string;
  region: 'india' | 'global';
  theatresCount: number;
  screensCount: number;
  occupancyPct: number;
  gmvLabel: string;
  status: 'SYNCED' | 'MAINT 1';
}

export interface OnboardingRequest {
  id: string;
  name: string;
  city: string;
  screens: number;
  note: string;
  approved: boolean;
}

export interface RewardRedemption {
  id: string;
  title: string;
  cost: number;
  code: string;
  redeemedAt: string;
}

export interface AppState {
  currentCity: string;
  currentRole: UserRole;
  userName: string;
  userEmail: string;
  isSignedIn: boolean;
  movies: Movie[];
  selectedMovieId: string;
  selectedTheatreId: string;
  selectedShowtime: string;
  activeBooking: BookingRecord | null;
  history: BookingRecord[];
  loyaltyPoints: number;
  redeemedVouchers: RewardRedemption[];
  watchlistNotifyIds: string[];
  maintenanceSeatIds: string[];
  showSchedules: ShowSchedule[];
  foodOrders: FoodOrder[];
  menuInventory: MenuInventoryItem[];
  parkingBays: ParkingBay[];
  gateLogs: GateLog[];
  cityMetrics: CityMetric[];
  onboardingQueue: OnboardingRequest[];
  removedMovieIds?: string[];
  theatreShowtimesOverrides?: Record<string, string[]>;
  reviews?: CommunityReview[];
  helpfulReviewIds?: string[];
  staffTheatreId?: string;
  staffLoginId?: string;
  theatreParkingMap?: Record<string, ParkingBay[]>;
  theatreGateLogs?: Record<string, GateLog[]>;
  theatreFoodOrders?: Record<string, FoodOrder[]>;
}

export interface CommunityReview {
  id: string;
  targetType: 'movie' | 'theatre';
  targetId: string;
  targetName: string;
  city: string;
  author: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  helpfulCount: number;
  verifiedBooking?: boolean;
  isUserOwned?: boolean;
  spoiler?: boolean;
  tags: string[];
  aspects: { label: string; score: number }[];
}
