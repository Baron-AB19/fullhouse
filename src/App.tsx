import { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import {
  AiConciergeDrawer,
  DemoVideoModal,
  DirectionsModal,
  LocationModal,
  TrailerModal,
} from './components/Modals';
import { DEFAULT_APP_STATE, getTheatresForCity } from './data/mockData';
import {
  buildInitialGateLogsForTheatre,
  buildParkingBaysForTheatre,
  createOverflowBays,
} from './data/parkingData';
import {
  detectStaffRoleFromEmail,
  findTheatreByStaffEmail,
  getTheatreCredentials,
} from './data/theatreAuth';
import type {
  AppState,
  BookingRecord,
  CommunityReview,
  FoodOrder,
  Movie,
  RewardRedemption,
  ShowSchedule,
  Theatre,
  TheatreSize,
  UserRole,
  ViewId,
} from './types';
import { DigitalPassView } from './views/DigitalPassView';
import { FoodCounterView } from './views/FoodCounterView';
import { FoodStaffView } from './views/FoodStaffView';
import { MovieDiscoveryView } from './views/MovieDiscoveryView';
import { OpsLoginView } from './views/OpsLoginView';
import { ParkingStaffView } from './views/ParkingStaffView';
import { ReviewsView } from './views/ReviewsView';
import { RewardsView } from './views/RewardsView';
import { SeatBookingView } from './views/SeatBookingView';
import { SignInView } from './views/SignInView';
import { SuperAdminView } from './views/SuperAdminView';
import { TheatreAdminView } from './views/TheatreAdminView';
import { TheatreDiscoveryView } from './views/TheatreDiscoveryView';

const STORAGE_KEY = 'full_house_ecosystem_state_v2';
const USER_PROFILES_KEY = 'full_house_user_profiles_v1';
const THEME_STORAGE_KEY = 'full_house_theme';

interface UserPersonalData {
  activeBooking: BookingRecord | null;
  history: BookingRecord[];
  loyaltyPoints: number;
  redeemedVouchers: RewardRedemption[];
  watchlistNotifyIds: string[];
  helpfulReviewIds: string[];
}

const EMPTY_PERSONAL_DATA: UserPersonalData = {
  activeBooking: null,
  history: [],
  loyaltyPoints: 0,
  redeemedVouchers: [],
  watchlistNotifyIds: [],
  helpfulReviewIds: [],
};

function loadUserProfiles(): Record<string, UserPersonalData> {
  try {
    const raw = window.localStorage.getItem(USER_PROFILES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, UserPersonalData>) : {};
  } catch {
    return {};
  }
}

function loadPersonalDataForEmail(email: string): UserPersonalData {
  const key = email.trim().toLowerCase();
  if (!key) return { ...EMPTY_PERSONAL_DATA };
  const profiles = loadUserProfiles();
  return profiles[key] ? { ...EMPTY_PERSONAL_DATA, ...profiles[key] } : { ...EMPTY_PERSONAL_DATA };
}

function savePersonalDataForEmail(email: string, data: UserPersonalData) {
  const key = email.trim().toLowerCase();
  if (!key) return;
  try {
    const profiles = loadUserProfiles();
    profiles[key] = data;
    window.localStorage.setItem(USER_PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage quota errors
  }
}

const VALID_VIEWS: ViewId[] = [
  'movies',
  'theatres',
  'food-counter',
  'reviews',
  'booking',
  'pass',
  'rewards',
  'signin',
  'ops',
  'theatre-admin',
  'food-staff',
  'parking-staff',
  'super-admin',
];

const OPS_VIEWS: ViewId[] = ['theatre-admin', 'food-staff', 'parking-staff', 'super-admin'];

function loadInitialState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const hasFullMenu =
      Array.isArray(parsed.menuInventory) &&
      parsed.menuInventory.length >= 10 &&
      parsed.menuInventory.every((i) => Boolean(i.category));
    const defaultIds = new Set(DEFAULT_APP_STATE.movies.map((m) => m.id));
    const customMovies = Array.isArray(parsed.movies)
      ? parsed.movies.filter((m) => !defaultIds.has(m.id))
      : [];
    const hasExpandedParking =
      Array.isArray(parsed.parkingBays) && parsed.parkingBays.length >= 200;
    const hasReviews = Array.isArray(parsed.reviews) && parsed.reviews.length > 0;
    const isSignedInMoviegoer =
      Boolean(parsed.isSignedIn) &&
      parsed.currentRole === 'Moviegoer' &&
      Boolean(parsed.userEmail);
    const personal = isSignedInMoviegoer
      ? loadPersonalDataForEmail(parsed.userEmail!)
      : { ...EMPTY_PERSONAL_DATA };

    return {
      ...DEFAULT_APP_STATE,
      ...parsed,
      ...personal,
      movies: [...DEFAULT_APP_STATE.movies, ...customMovies],
      menuInventory: hasFullMenu ? parsed.menuInventory! : DEFAULT_APP_STATE.menuInventory,
      parkingBays: hasExpandedParking ? parsed.parkingBays! : DEFAULT_APP_STATE.parkingBays,
      reviews: hasReviews ? parsed.reviews : DEFAULT_APP_STATE.reviews,
    };
  } catch {
    return DEFAULT_APP_STATE;
  }
}

function getViewFromHash(isSignedIn: boolean): ViewId {
  const hash = window.location.hash.replace('#', '').trim() as ViewId;
  if (VALID_VIEWS.includes(hash)) return hash;
  return isSignedIn ? 'movies' : 'signin';
}

export default function App() {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [activeView, setActiveView] = useState<ViewId>(() => getViewFromHash(loadInitialState().isSignedIn));
  const [locationOpen, setLocationOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);
  const [directionsTheatre, setDirectionsTheatre] = useState<Theatre | null>(null);
  const [demoVideoOpen, setDemoVideoOpen] = useState(false);
  const [selectedScreenSize, setSelectedScreenSize] = useState<TheatreSize | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null);
  const [selectedAudioType, setSelectedAudioType] = useState<'Original' | 'Dubbed' | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (state.isSignedIn && state.currentRole === 'Moviegoer' && state.userEmail) {
        savePersonalDataForEmail(state.userEmail, {
          activeBooking: state.activeBooking,
          history: state.history,
          loyaltyPoints: state.loyaltyPoints,
          redeemedVouchers: state.redeemedVouchers,
          watchlistNotifyIds: state.watchlistNotifyIds,
          helpfulReviewIds: state.helpfulReviewIds || [],
        });
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const copyrightTapRef = useRef<{ count: number; last: number }>({ count: 0, last: 0 });

  useEffect(() => {
    const onHashChange = () => {
      const target = getViewFromHash(state.isSignedIn);
      const isOpsUser = state.isSignedIn && state.currentRole !== 'Moviegoer';
      if (OPS_VIEWS.includes(target) && !isOpsUser) {
        setActiveView('movies');
        window.location.hash = 'movies';
        return;
      }
      setActiveView(target);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        setActiveView('ops');
        window.location.hash = 'ops';
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [state.isSignedIn, state.currentRole]);

  const navigate = (view: ViewId, allowOpsBypass = false) => {
    const isOpsUser = state.isSignedIn && state.currentRole !== 'Moviegoer';
    if (!allowOpsBypass && OPS_VIEWS.includes(view) && !isOpsUser) {
      setActiveView('movies');
      window.location.hash = 'movies';
      return;
    }
    setActiveView(view);
    if (window.location.hash !== `#${view}`) {
      window.location.hash = view;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCity = (city: string) => {
    const cityTheatres = getTheatresForCity(city);
    setState((prev) => ({
      ...prev,
      currentCity: city,
      selectedTheatreId: cityTheatres[0].id,
    }));
  };

  const handleBookMovie = (movieId: string, showtime?: string, theatreId?: string) => {
    setSelectedScreenSize(null);
    setSelectedLanguage(null);
    setSelectedAudioType(null);
    setState((prev) => ({
      ...prev,
      selectedMovieId: movieId,
      selectedTheatreId: theatreId || prev.selectedTheatreId,
      selectedShowtime: showtime || prev.selectedShowtime || '7:30 PM',
    }));
    navigate('booking');
  };

  const handleBookTheatre = (
    theatreId: string,
    showtime?: string,
    movieId?: string,
    screenSize?: TheatreSize,
    language?: string,
    audioType?: 'Original' | 'Dubbed'
  ) => {
    setSelectedScreenSize(screenSize || null);
    setSelectedLanguage(language || null);
    setSelectedAudioType(audioType || null);
    setState((prev) => ({
      ...prev,
      selectedTheatreId: theatreId,
      selectedShowtime: showtime || prev.selectedShowtime || '7:30 PM',
      selectedMovieId: movieId || prev.selectedMovieId,
    }));
    navigate('booking');
  };

  const handleSwitchBookingSlot = (
    movieId: string,
    showtime: string,
    screenSize: TheatreSize,
    language?: string,
    audioType?: 'Original' | 'Dubbed'
  ) => {
    setSelectedScreenSize(screenSize);
    setSelectedLanguage(language || null);
    setSelectedAudioType(audioType || null);
    setState((prev) => ({
      ...prev,
      selectedMovieId: movieId,
      selectedShowtime: showtime,
    }));
  };

  const handleConfirmBooking = (booking: BookingRecord) => {
    setState((prev) => {
      const bayIdMatch = booking.parkingBay.match(/[PT]-\d+/);
      const reservedBayId = bayIdMatch ? bayIdMatch[0] : null;
      const targetTheatreId = prev.selectedTheatreId;
      const cityList = getTheatresForCity(prev.currentCity);
      const targetTheatre = cityList.find((t) => t.id === targetTheatreId) || cityList[0];
      const existingMap = prev.theatreParkingMap || {};
      const currentBays =
        existingMap[targetTheatre.id] || buildParkingBaysForTheatre(targetTheatre);
      const updatedTheatreBays =
        booking.parkingType !== 'none' && reservedBayId
          ? currentBays.map((b) =>
              b.id === reservedBayId ? { ...b, status: 'qr' as const } : b
            )
          : currentBays;

      return {
        ...prev,
        activeBooking: booking,
        history: [booking, ...prev.history],
        loyaltyPoints: prev.loyaltyPoints + booking.pointsEarned,
        parkingBays: updatedTheatreBays,
        theatreParkingMap: {
          ...existingMap,
          [targetTheatre.id]: updatedTheatreBays,
        },
        foodOrders:
          booking.foodItems.length > 0
            ? [
                {
                  id: `fo-${booking.id}`,
                  token: `#${booking.id}-FOOD-B`,
                  audi: booking.audi,
                  seats: `Seats ${booking.seats.join(', ')}`,
                  pickupTime: `Pickup ${booking.showtime}`,
                  theatreName: booking.theatreName,
                  status: 'preparing',
                  items: booking.foodItems.map((it) => ({
                    name: `${it.qty}× ${it.name}`,
                    qty: it.qty,
                    note: 'PRE-ORDER',
                    noteTone: 'gold' as const,
                  })),
                },
                ...prev.foodOrders,
              ]
            : prev.foodOrders,
      };
    });
    navigate('pass');
  };

  const handleRedeem = (title: string, cost: number) => {
    const code = `FH-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    setState((prev) => ({
      ...prev,
      loyaltyPoints: Math.max(0, prev.loyaltyPoints - cost),
      redeemedVouchers: [
        {
          id: `v-${Date.now()}`,
          title,
          cost,
          code,
          redeemedAt: 'Just now',
        },
        ...prev.redeemedVouchers,
      ],
    }));
  };

  const handleToggleNotify = (movieId: string) => {
    setState((prev) => {
      const exists = prev.watchlistNotifyIds.includes(movieId);
      return {
        ...prev,
        watchlistNotifyIds: exists
          ? prev.watchlistNotifyIds.filter((id) => id !== movieId)
          : [...prev.watchlistNotifyIds, movieId],
      };
    });
  };

  const handleUpdateReview = (bookingId: string, rating: number, review: string) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.map((b) =>
        b.id === bookingId ? { ...b, userRating: rating, userReview: review } : b
      ),
    }));
  };

  const handleSignIn = (
    role: UserRole,
    email: string,
    name: string,
    theatreId?: string,
    city?: string
  ) => {
    const emailMatch = role !== 'Moviegoer' && role !== 'Super Admin' ? findTheatreByStaffEmail(email) : null;
    const resolvedCity = emailMatch?.city || city || state.currentCity;
    const cityList = getTheatresForCity(resolvedCity);
    const resolvedTheatre =
      emailMatch?.theatre ||
      (theatreId ? cityList.find((t) => t.id === theatreId) : undefined) ||
      cityList.find((t) => t.id === state.selectedTheatreId) ||
      cityList[0];

    setState((prev) => {
      const existingMap = prev.theatreParkingMap || {};
      const existingLogs = prev.theatreGateLogs || {};
      const nextBays =
        existingMap[resolvedTheatre.id] || buildParkingBaysForTheatre(resolvedTheatre);
      const nextLogs =
        existingLogs[resolvedTheatre.id] ||
        buildInitialGateLogsForTheatre(resolvedTheatre, nextBays);

      return {
        ...prev,
        currentCity: resolvedCity,
        currentRole: role,
        userEmail: email,
        userName: name,
        isSignedIn: true,
        selectedTheatreId:
          role === 'Moviegoer' || role === 'Super Admin'
            ? prev.selectedTheatreId
            : resolvedTheatre.id,
        staffTheatreId:
          role === 'Theatre Admin' || role === 'Food Staff' || role === 'Parking Staff'
            ? resolvedTheatre.id
            : prev.staffTheatreId,
        staffLoginId: email,
        theatreParkingMap: {
          ...existingMap,
          [resolvedTheatre.id]: nextBays,
        },
        theatreGateLogs: {
          ...existingLogs,
          [resolvedTheatre.id]: nextLogs,
        },
      };
    });
    const roleTarget: Record<UserRole, ViewId> = {
      Moviegoer: 'movies',
      'Theatre Admin': 'theatre-admin',
      'Food Staff': 'food-staff',
      'Parking Staff': 'parking-staff',
      'Super Admin': 'super-admin',
    };
    navigate(roleTarget[role], true);
  };

  const handleAudienceSignIn = (email: string, name: string) => {
    const staffMatch = detectStaffRoleFromEmail(email);
    if (staffMatch) {
      handleSignIn(
        staffMatch.role,
        email.trim().toLowerCase(),
        staffMatch.theatre ? `${staffMatch.theatre.shortName} ${staffMatch.role}` : 'Ananya Verma',
        staffMatch.theatre?.id,
        staffMatch.city
      );
      return;
    }
    const personal = loadPersonalDataForEmail(email);
    setState((prev) => ({
      ...prev,
      ...personal,
      currentRole: 'Moviegoer',
      userEmail: email,
      userName: name,
      isSignedIn: true,
    }));
    navigate('movies');
  };

  const handleSignOut = () => {
    const wasOps = state.currentRole !== 'Moviegoer';
    setState((prev) => ({
      ...prev,
      ...EMPTY_PERSONAL_DATA,
      userName: 'Guest',
      userEmail: '',
      isSignedIn: false,
    }));
    navigate(wasOps ? 'ops' : 'signin');
  };

  const handleToggleMaintenanceSeat = (seatId: string) => {
    setState((prev) => {
      const blocked = prev.maintenanceSeatIds.includes(seatId);
      return {
        ...prev,
        maintenanceSeatIds: blocked
          ? prev.maintenanceSeatIds.filter((s) => s !== seatId)
          : [...prev.maintenanceSeatIds, seatId],
      };
    });
  };

  const handleAddShowtime = (schedule: ShowSchedule) => {
    setState((prev) => ({
      ...prev,
      showSchedules: [schedule, ...prev.showSchedules],
    }));
  };

  const handleUpdateShowSchedule = (updated: ShowSchedule) => {
    setState((prev) => ({
      ...prev,
      showSchedules: prev.showSchedules.map((s) => (s.id === updated.id ? updated : s)),
    }));
  };

  const handleDeleteShowSchedule = (id: string) => {
    setState((prev) => ({
      ...prev,
      showSchedules: prev.showSchedules.filter((s) => s.id !== id),
    }));
  };

  const handleUpdateShowPrice = (
    id: string,
    recliner: number,
    sweetSpot: number,
    classic: number
  ) => {
    setState((prev) => ({
      ...prev,
      showSchedules: prev.showSchedules.map((s) =>
        s.id === id
          ? { ...s, reclinerPrice: recliner, sweetSpotPrice: sweetSpot, classicPrice: classic }
          : s
      ),
    }));
  };

  const handleRemoveMovie = (movieId: string) => {
    setState((prev) => {
      const removed = prev.removedMovieIds || [];
      if (removed.includes(movieId)) return prev;
      const nextRemoved = [...removed, movieId];
      const nextSelected =
        prev.selectedMovieId === movieId
          ? prev.movies.find((m) => !nextRemoved.includes(m.id))?.id || prev.selectedMovieId
          : prev.selectedMovieId;
      return {
        ...prev,
        removedMovieIds: nextRemoved,
        selectedMovieId: nextSelected,
      };
    });
  };

  const handleRestoreMovie = (movieId: string) => {
    setState((prev) => ({
      ...prev,
      removedMovieIds: (prev.removedMovieIds || []).filter((id) => id !== movieId),
    }));
  };

  const handleAddMovie = (movie: Movie) => {
    setState((prev) => ({
      ...prev,
      movies: [movie, ...prev.movies],
    }));
  };

  const handleUpdateTheatreShowtimes = (theatreId: string, showtimes: string[]) => {
    setState((prev) => ({
      ...prev,
      theatreShowtimesOverrides: {
        ...(prev.theatreShowtimesOverrides || {}),
        [theatreId]: showtimes,
      },
      selectedShowtime:
        prev.selectedTheatreId === theatreId && showtimes.length > 0 && !showtimes.includes(prev.selectedShowtime)
          ? showtimes[0]
          : prev.selectedShowtime,
    }));
  };

  const handlePlaceFoodOrder = (payload: {
    theatreName: string;
    audi: string;
    seats: string;
    pickupMode: 'counter' | 'interval' | 'seat';
    pickupTime: string;
    note: string;
    items: { id: string; name: string; qty: number; price: number }[];
    totalAmount: number;
  }): FoodOrder => {
    const orderNum = Math.floor(1000 + Math.random() * 9000);
    const noteBadge = payload.note
      ? payload.note.toUpperCase().slice(0, 18)
      : payload.pickupMode === 'seat'
        ? 'SEAT DROP'
        : payload.pickupMode === 'interval'
          ? 'INTERVAL'
          : 'EXPRESS';
    const newOrder: FoodOrder = {
      id: `fo-fc-${Date.now()}`,
      token: `#FH-FOOD-${orderNum}`,
      audi: payload.audi,
      seats: payload.seats,
      pickupTime: payload.pickupTime,
      theatreName: payload.theatreName,
      totalAmount: payload.totalAmount,
      status: 'preparing',
      items: payload.items.map((it) => ({
        name: `${it.qty}× ${it.name}`,
        qty: it.qty,
        note: noteBadge,
        noteTone: payload.pickupMode === 'seat' || Boolean(payload.note) ? 'gold' : 'muted',
      })),
    };
    const qtyById = new Map(payload.items.map((i) => [i.id, i.qty]));
    setState((prev) => ({
      ...prev,
      foodOrders: [newOrder, ...prev.foodOrders],
      loyaltyPoints: prev.loyaltyPoints + Math.max(5, Math.round(payload.totalAmount / 15)),
      menuInventory: prev.menuInventory.map((inv) => {
        const bought = qtyById.get(inv.id);
        if (!bought) return inv;
        const left = Math.max(0, inv.portionsLeft - bought);
        const status = left === 0 ? 'sold_out' : left <= 15 ? 'low_stock' : 'in_stock';
        return { ...inv, portionsLeft: left, status };
      }),
    }));
    return newOrder;
  };

  const handleAdvanceFoodOrder = (orderId: string) => {
    setState((prev) => ({
      ...prev,
      foodOrders: prev.foodOrders.map((o) => {
        if (o.id !== orderId) return o;
        if (o.status === 'preparing') return { ...o, status: 'ready' };
        return { ...o, status: 'handed_over' };
      }),
    }));
  };

  const handleToggleStock = (itemId: string) => {
    setState((prev) => ({
      ...prev,
      menuInventory: prev.menuInventory.map((item) => {
        if (item.id !== itemId) return item;
        const nextStatus =
          item.status === 'in_stock'
            ? 'low_stock'
            : item.status === 'low_stock'
              ? 'sold_out'
              : 'in_stock';
        return { ...item, status: nextStatus };
      }),
    }));
  };

  const handleToggleBay = (bayId: string) => {
    setState((prev) => {
      const cityList = getTheatresForCity(prev.currentCity);
      const targetId = prev.staffTheatreId || prev.selectedTheatreId;
      const targetTheatre = cityList.find((t) => t.id === targetId) || cityList[0];
      const existingMap = prev.theatreParkingMap || {};
      const currentBays =
        existingMap[targetTheatre.id] || buildParkingBaysForTheatre(targetTheatre);
      const updated = currentBays.map((b) => {
        if (b.id !== bayId) return b;
        const next: 'free' | 'qr' | 'occ' =
          b.status === 'free' ? 'qr' : b.status === 'qr' ? 'occ' : 'free';
        return { ...b, status: next };
      });
      return {
        ...prev,
        theatreParkingMap: { ...existingMap, [targetTheatre.id]: updated },
      };
    });
  };

  const handleCheckInParkingPass = (code: string) => {
    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    setState((prev) => {
      const cityList = getTheatresForCity(prev.currentCity);
      const targetId = prev.staffTheatreId || prev.selectedTheatreId;
      const targetTheatre = cityList.find((t) => t.id === targetId) || cityList[0];
      const existingLogs = prev.theatreGateLogs || {};
      const existingMap = prev.theatreParkingMap || {};
      const currentBays =
        existingMap[targetTheatre.id] || buildParkingBaysForTheatre(targetTheatre);
      const currentLogs =
        existingLogs[targetTheatre.id] ||
        buildInitialGateLogsForTheatre(targetTheatre, currentBays);
      const nextLogs = [
        {
          id: `gl-${Date.now()}`,
          plate: code,
          vehicleType: (code.includes('2W') ? '2W' : '4W') as '4W' | '2W',
          detail: `${targetTheatre.shortName} · Gate QR Verified`,
          direction: 'IN' as const,
          time: timeLabel,
        },
        ...currentLogs.slice(0, 7),
      ];
      return {
        ...prev,
        theatreGateLogs: { ...existingLogs, [targetTheatre.id]: nextLogs },
      };
    });
  };

  const handleExpandParking = (level: '4w' | '2w', count: number) => {
    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    setState((prev) => {
      const cityList = getTheatresForCity(prev.currentCity);
      const targetId = prev.staffTheatreId || prev.selectedTheatreId;
      const targetTheatre = cityList.find((t) => t.id === targetId) || cityList[0];
      const existingMap = prev.theatreParkingMap || {};
      const existingLogs = prev.theatreGateLogs || {};
      const currentBays =
        existingMap[targetTheatre.id] || buildParkingBaysForTheatre(targetTheatre);
      const currentLogs =
        existingLogs[targetTheatre.id] ||
        buildInitialGateLogsForTheatre(targetTheatre, currentBays);
      const added = createOverflowBays(currentBays, level, count);
      const nextBays = [...currentBays, ...added];
      const nextLogs = [
        {
          id: `gl-${Date.now()}`,
          plate: `OVF-${level.toUpperCase()}`,
          vehicleType: (level === '4w' ? '4W' : '2W') as '4W' | '2W',
          detail: `${targetTheatre.shortName} · +${count} Overflow Bays (${added[0]?.id}–${added[added.length - 1]?.id})`,
          direction: 'IN' as const,
          time: timeLabel,
        },
        ...currentLogs.slice(0, 7),
      ];
      return {
        ...prev,
        theatreParkingMap: { ...existingMap, [targetTheatre.id]: nextBays },
        theatreGateLogs: { ...existingLogs, [targetTheatre.id]: nextLogs },
      };
    });
  };

  const handleApproveTheatre = (id: string) => {
    setState((prev) => ({
      ...prev,
      onboardingQueue: prev.onboardingQueue.map((req) =>
        req.id === id ? { ...req, approved: true } : req
      ),
    }));
  };

  const handleAddOnboardingTheatre = (name: string, city: string, screens: number) => {
    setState((prev) => ({
      ...prev,
      onboardingQueue: [
        {
          id: `oq-${Date.now()}`,
          name,
          city,
          screens,
          note: 'KYC Pending Review',
          approved: false,
        },
        ...prev.onboardingQueue,
      ],
    }));
  };

  const handleAddReview = (
    draft: Omit<CommunityReview, 'id' | 'createdAt' | 'helpfulCount'>
  ) => {
    const newReview: CommunityReview = {
      ...draft,
      id: `rev-${Date.now()}`,
      createdAt: 'Just now',
      helpfulCount: 0,
    };
    setState((prev) => ({
      ...prev,
      reviews: [newReview, ...(prev.reviews || DEFAULT_APP_STATE.reviews || [])],
      loyaltyPoints: prev.loyaltyPoints + 25,
    }));
  };

  const handleToggleHelpfulReview = (reviewId: string) => {
    setState((prev) => {
      const ids = prev.helpfulReviewIds || [];
      const already = ids.includes(reviewId);
      const nextIds = already ? ids.filter((id) => id !== reviewId) : [...ids, reviewId];
      const baseReviews = prev.reviews || DEFAULT_APP_STATE.reviews || [];
      return {
        ...prev,
        helpfulReviewIds: nextIds,
        reviews: baseReviews.map((r) =>
          r.id === reviewId
            ? { ...r, helpfulCount: Math.max(0, r.helpfulCount + (already ? -1 : 1)) }
            : r
        ),
      };
    });
  };

  const handleDeleteReview = (reviewId: string) => {
    setState((prev) => ({
      ...prev,
      reviews: (prev.reviews || []).filter((r) => r.id !== reviewId),
      helpfulReviewIds: (prev.helpfulReviewIds || []).filter((id) => id !== reviewId),
    }));
  };

  const rawCityTheatres = getTheatresForCity(state.currentCity);
  const overrides = state.theatreShowtimesOverrides || {};
  const cityTheatres = rawCityTheatres.map((t) =>
    overrides[t.id] && overrides[t.id].length > 0 ? { ...t, showtimes: overrides[t.id] } : t
  );
  const removedMovieIds = state.removedMovieIds || [];
  const activeMovies = state.movies.filter((m) => !removedMovieIds.includes(m.id));
  const displayMovies = activeMovies.length > 0 ? activeMovies : state.movies;
  const allReviews = state.reviews || DEFAULT_APP_STATE.reviews || [];
  const helpfulReviewIds = state.helpfulReviewIds || [];

  const selectedMovie =
    displayMovies.find((m) => m.id === state.selectedMovieId) || displayMovies[0];
  const rawSelectedTheatre =
    cityTheatres.find((t) => t.id === state.selectedTheatreId) || cityTheatres[0];
  const staffTheatre =
    (state.staffTheatreId && cityTheatres.find((t) => t.id === state.staffTheatreId)) ||
    rawSelectedTheatre;

  // Live per-theatre parking bays & gate logs (unique structure per theatre!)
  const activeBookingBays =
    state.theatreParkingMap?.[rawSelectedTheatre.id] ||
    buildParkingBaysForTheatre(rawSelectedTheatre);
  const selectedTheatre = {
    ...rawSelectedTheatre,
    parkingCarTotal: activeBookingBays.filter((b) => b.level === '4w').length,
    parkingBikeTotal: activeBookingBays.filter((b) => b.level === '2w').length,
    parkingTotal: activeBookingBays.length,
    parkingCarFree: activeBookingBays.filter((b) => b.level === '4w' && b.status === 'free').length,
    parkingBikeFree: activeBookingBays.filter((b) => b.level === '2w' && b.status === 'free').length,
    parkingFree: activeBookingBays.filter((b) => b.status === 'free').length,
  };

  const staffParkingBays =
    state.theatreParkingMap?.[staffTheatre.id] || buildParkingBaysForTheatre(staffTheatre);
  const staffGateLogs =
    state.theatreGateLogs?.[staffTheatre.id] ||
    buildInitialGateLogsForTheatre(staffTheatre, staffParkingBays);
  const staffCreds = getTheatreCredentials(staffTheatre);

  const showPrimaryHeader =
    activeView === 'movies' ||
    activeView === 'theatres' ||
    activeView === 'food-counter' ||
    activeView === 'reviews' ||
    activeView === 'rewards';

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface text-dark-on-surface font-body">
      {showPrimaryHeader && (
        <Header
          activeView={activeView}
          currentCity={state.currentCity}
          isSignedIn={state.isSignedIn}
          userName={state.userName}
          theme={theme}
          onToggleTheme={toggleTheme}
          onNavigate={navigate}
          onOpenLocation={() => setLocationOpen(true)}
          onOpenAi={() => setAiOpen(true)}
          onSignOut={handleSignOut}
        />
      )}

      {activeView === 'movies' && (
        <MovieDiscoveryView
          currentCity={state.currentCity}
          movies={displayMovies}
          reviews={allReviews}
          onBookMovie={handleBookMovie}
          onOpenTheatres={() => navigate('theatres')}
          onOpenReviews={() => navigate('reviews')}
          onOpenTrailer={(m) => setTrailerMovie(m)}
        />
      )}

      {activeView === 'theatres' && (
        <TheatreDiscoveryView
          currentCity={state.currentCity}
          movies={displayMovies}
          theatreShowtimesOverrides={overrides}
          onSelectCity={handleSelectCity}
          onBookTheatre={handleBookTheatre}
          onOpenDirections={(t) => setDirectionsTheatre(t)}
        />
      )}

      {activeView === 'food-counter' && (
        <FoodCounterView
          currentCity={state.currentCity}
          selectedTheatre={selectedTheatre}
          inventory={state.menuInventory}
          recentOrders={state.foodOrders}
          onSelectTheatre={(theatreId) =>
            setState((prev) => ({ ...prev, selectedTheatreId: theatreId }))
          }
          onPlaceOrder={handlePlaceFoodOrder}
          onNavigate={navigate}
        />
      )}

      {activeView === 'reviews' && (
        <ReviewsView
          currentCity={state.currentCity}
          userName={state.userName}
          movies={displayMovies}
          cityTheatres={cityTheatres}
          reviews={allReviews}
          helpfulReviewIds={helpfulReviewIds}
          onAddReview={handleAddReview}
          onToggleHelpful={handleToggleHelpfulReview}
          onDeleteReview={handleDeleteReview}
          onBookMovie={handleBookMovie}
          onOpenTheatres={() => navigate('theatres')}
        />
      )}

      {activeView === 'booking' && (
        <SeatBookingView
          movie={selectedMovie}
          movies={displayMovies}
          theatre={selectedTheatre}
          showtime={state.selectedShowtime}
          initialScreenSize={selectedScreenSize}
          initialLanguage={selectedLanguage}
          initialAudioType={selectedAudioType}
          currentCity={state.currentCity}
          maintenanceSeatIds={state.maintenanceSeatIds}
          parkingBays={activeBookingBays}
          onBack={() => navigate('movies')}
          onSwitchSlot={handleSwitchBookingSlot}
          onConfirmBooking={handleConfirmBooking}
        />
      )}

      {activeView === 'pass' && (
        <DigitalPassView
          booking={state.activeBooking}
          onBack={() => navigate('movies')}
          onOpenRewards={() => navigate('rewards')}
          onOpenReviews={() => navigate('reviews')}
        />
      )}

      {activeView === 'rewards' && (
        <RewardsView
          currentCity={state.currentCity}
          loyaltyPoints={state.loyaltyPoints}
          redeemedVouchers={state.redeemedVouchers}
          watchlistNotifyIds={state.watchlistNotifyIds}
          history={state.history}
          onRedeem={handleRedeem}
          onToggleNotify={handleToggleNotify}
          onBookMovie={handleBookMovie}
          onOpenReviews={() => navigate('reviews')}
          onOpenPass={(b) => {
            setState((prev) => ({ ...prev, activeBooking: b }));
            navigate('pass');
          }}
          onUpdateReview={handleUpdateReview}
        />
      )}

      {activeView === 'signin' && (
        <SignInView
          currentCity={state.currentCity}
          onSignIn={handleAudienceSignIn}
          onBackToApp={() => navigate('movies')}
        />
      )}

      {activeView === 'ops' && (
        <OpsLoginView
          currentCity={state.currentCity}
          selectedTheatreId={state.staffTheatreId || selectedTheatre.id}
          onOpsSignIn={handleSignIn}
        />
      )}

      {activeView === 'theatre-admin' && (
        <TheatreAdminView
          currentCity={state.currentCity}
          theatre={selectedTheatre}
          cityTheatres={cityTheatres}
          movies={displayMovies}
          removedMovies={state.movies.filter((m) => removedMovieIds.includes(m.id))}
          showSchedules={state.showSchedules}
          maintenanceSeatIds={state.maintenanceSeatIds}
          onSelectTheatre={(id) =>
            setState((prev) => ({ ...prev, selectedTheatreId: id, staffTheatreId: id }))
          }
          onToggleMaintenanceSeat={handleToggleMaintenanceSeat}
          onAddShowtime={handleAddShowtime}
          onUpdateShowSchedule={handleUpdateShowSchedule}
          onDeleteShowSchedule={handleDeleteShowSchedule}
          onUpdateShowPrice={handleUpdateShowPrice}
          onRemoveMovie={handleRemoveMovie}
          onRestoreMovie={handleRestoreMovie}
          onAddMovie={handleAddMovie}
          onUpdateTheatreShowtimes={handleUpdateTheatreShowtimes}
          onNavigate={navigate}
        />
      )}

      {activeView === 'food-staff' && (
        <FoodStaffView
          currentCity={state.currentCity}
          theatreName={staffTheatre.shortName}
          counterName={staffTheatre.foodLabel}
          staffLoginId={staffCreds.foodEmail}
          staffBadgeCode={staffCreds.foodCode}
          orders={state.foodOrders}
          inventory={state.menuInventory}
          onAdvanceOrder={handleAdvanceFoodOrder}
          onToggleStock={handleToggleStock}
          onNavigate={navigate}
        />
      )}

      {activeView === 'parking-staff' && (
        <ParkingStaffView
          currentCity={state.currentCity}
          theatre={staffTheatre}
          staffLoginId={staffCreds.parkingEmail}
          staffBadgeCode={staffCreds.parkingCode}
          bays={staffParkingBays}
          gateLogs={staffGateLogs}
          onToggleBay={handleToggleBay}
          onCheckInPass={handleCheckInParkingPass}
          onExpandParking={handleExpandParking}
          onNavigate={navigate}
        />
      )}

      {activeView === 'super-admin' && (
        <SuperAdminView
          cityMetrics={state.cityMetrics}
          onboardingQueue={state.onboardingQueue}
          onApproveTheatre={handleApproveTheatre}
          onAddOnboardingTheatre={handleAddOnboardingTheatre}
          onNavigate={navigate}
        />
      )}

      {/* Quiet Footer on Primary Customer Views */}
      {showPrimaryHeader && (
        <footer className="border-t border-dark-outline-variant/60 bg-midnight-black/60 mt-8">
          <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-body-sm text-dark-on-surface-variant">
            <span className="font-headline tracking-widest text-dark-on-surface">
              FULL HOUSE
            </span>
            <div className="flex items-center gap-5 flex-wrap justify-center">
              <button
                type="button"
                onClick={() => navigate('movies')}
                className="hover:text-metallic-gold cursor-pointer"
              >
                Movies
              </button>
              <button
                type="button"
                onClick={() => navigate('theatres')}
                className="hover:text-metallic-gold cursor-pointer"
              >
                Theatres
              </button>
              <button
                type="button"
                onClick={() => navigate('food-counter')}
                className="hover:text-metallic-gold cursor-pointer"
              >
                Food Counter
              </button>
              <button
                type="button"
                onClick={() => navigate('reviews')}
                className="hover:text-metallic-gold cursor-pointer"
              >
                Reviews
              </button>
              <button
                type="button"
                onClick={() => navigate('pass')}
                className="hover:text-metallic-gold cursor-pointer"
              >
                My Passes
              </button>
              <button
                type="button"
                onClick={() => navigate('rewards')}
                className="hover:text-metallic-gold cursor-pointer"
              >
                Rewards
              </button>
              <button
                type="button"
                onClick={() => setDemoVideoOpen(true)}
                className="hover:text-metallic-gold cursor-pointer"
              >
                Demo Video
              </button>
            </div>
            <span
              onClick={() => {
                const now = Date.now();
                const cur = copyrightTapRef.current;
                const nextCount = now - cur.last < 1200 ? cur.count + 1 : 1;
                copyrightTapRef.current = { count: nextCount, last: now };
                if (nextCount >= 3) {
                  copyrightTapRef.current = { count: 0, last: 0 };
                  navigate('ops');
                }
              }}
              className="select-none cursor-default"
            >
              © 2026 Full House Cinema
            </span>
          </div>
        </footer>
      )}

      {/* Global Overlays */}
      <LocationModal
        open={locationOpen}
        currentCity={state.currentCity}
        onClose={() => setLocationOpen(false)}
        onSelectCity={handleSelectCity}
      />
      <AiConciergeDrawer
        open={aiOpen}
        currentCity={state.currentCity}
        onClose={() => setAiOpen(false)}
        onBookMovie={(id) => handleBookMovie(id)}
      />
      <TrailerModal
        movie={trailerMovie}
        onClose={() => setTrailerMovie(null)}
        onBook={(id) => handleBookMovie(id)}
      />
      <DirectionsModal
        theatre={directionsTheatre}
        city={state.currentCity}
        onClose={() => setDirectionsTheatre(null)}
      />
      <DemoVideoModal
        open={demoVideoOpen}
        onClose={() => setDemoVideoOpen(false)}
      />
      {/* Floating Dark/Light toggle on standalone pages without the primary header */}
      {!showPrimaryHeader && (
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="fixed bottom-20 lg:bottom-4 right-4 z-40 inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-dark-surface-container-low border border-metallic-gold text-dark-on-surface shadow-lg hover:bg-dark-surface-container-high transition-colors cursor-pointer font-label text-label-sm"
        >
          <span className="material-symbols-outlined text-metallic-gold text-title-md" aria-hidden="true">
            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      )}
    </div>
  );
}
