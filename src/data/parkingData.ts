import type { GateLog, ParkingBay, Theatre, TheatreSize } from '../types';

export interface ParkingDeckSpec {
  deck: string;
  label: string;
  level: '4w' | '2w';
  count: number;
  evCount?: number;
}

export interface TheatreParkingStructure {
  theatreId: string;
  styleName: string;
  shortLabel: string;
  carTotal: number;
  bikeTotal: number;
  totalBays: number;
  evTotal: number;
  decks: ParkingDeckSpec[];
}

function padBay(num: number): string {
  return String(num).padStart(3, '0');
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function deterministicStatus(index: number, seed: number, freePct: number): ParkingBay['status'] {
  const hash = (index * 37 + seed * 17) % 100;
  const freeThreshold = Math.max(15, Math.min(78, Math.round(freePct * 100)));
  const qrThreshold = Math.min(95, freeThreshold + 16);
  if (hash < freeThreshold) return 'free';
  if (hash < qrThreshold) return 'qr';
  return 'occ';
}

export function getTheatreParkingStructure(theatre: Pick<Theatre, 'id' | 'auditoriumSize' | 'screensCount' | 'parkingLabel'>): TheatreParkingStructure {
  const size: TheatreSize = theatre.auditoriumSize || 'medium';
  const screens = theatre.screensCount || 4;
  const h = hashId(theatre.id);
  const labelLower = (theatre.parkingLabel || '').toLowerCase();

  const isOpenYard =
    labelLower.includes('yard') ||
    labelLower.includes('compound') ||
    labelLower.includes('open') ||
    labelLower.includes('resort');
  const isValet = labelLower.includes('valet') || labelLower.includes('heated');

  // Unique per-theatre car & bike totals influenced by size, screen count, AND theatre hash
  let carTotal: number;
  let bikeTotal: number;
  let evTotal: number;

  if (size === 'big') {
    carTotal = Math.min(540, Math.max(220, screens * 40 + (h % 65)));
    bikeTotal = Math.min(680, Math.max(300, screens * 52 + ((h >> 3) % 85)));
    evTotal = Math.min(36, Math.max(12, Math.round(carTotal * 0.06)));
  } else if (size === 'medium') {
    carTotal = Math.min(290, Math.max(130, screens * 32 + (h % 45)));
    bikeTotal = Math.min(380, Math.max(180, screens * 44 + ((h >> 3) % 55)));
    evTotal = Math.min(18, Math.max(8, Math.round(carTotal * 0.05)));
  } else if (size === 'small') {
    carTotal = Math.min(170, Math.max(75, screens * 26 + (h % 28)));
    bikeTotal = Math.min(230, Math.max(110, screens * 36 + ((h >> 3) % 35)));
    evTotal = Math.min(10, Math.max(4, Math.round(carTotal * 0.05)));
  } else {
    carTotal = Math.min(105, Math.max(45, screens * 18 + (h % 20)));
    bikeTotal = Math.min(140, Math.max(60, screens * 24 + ((h >> 3) % 24)));
    evTotal = Math.min(6, Math.max(2, Math.round(carTotal * 0.04)));
  }

  let styleName: string;
  let shortLabel: string;
  let decks: ParkingDeckSpec[];

  if (isOpenYard) {
    styleName = 'Open Compound Yard';
    shortLabel = 'Y1–Y2 Yard';
    const y1Cars = Math.ceil(carTotal * 0.6);
    const y2Cars = carTotal - y1Cars;
    decks = [
      { deck: 'Y1', label: '4W · Yard Y1 (Main)', level: '4w', count: y1Cars, evCount: evTotal },
      ...(y2Cars > 0 ? [{ deck: 'Y2', label: '4W · Yard Y2 (East)', level: '4w' as const, count: y2Cars }] : []),
      { deck: 'B-Y', label: '2W · Bike Compound', level: '2w', count: bikeTotal },
    ];
  } else if (size === 'big') {
    styleName = isValet ? 'Multi-Level Valet Complex' : 'Multi-Level Basement B1–B3';
    shortLabel = isValet ? 'B1–B3 Valet' : 'B1–B3 Multi-Level';
    const b1Cars = Math.ceil(carTotal * 0.52);
    const b2Cars = carTotal - b1Cars;
    const b2Bikes = Math.ceil(bikeTotal * 0.5);
    const b3Bikes = bikeTotal - b2Bikes;
    decks = [
      { deck: 'B1', label: '4W · Basement B1', level: '4w', count: b1Cars, evCount: evTotal },
      { deck: 'B2', label: '4W · Basement B2', level: '4w', count: b2Cars },
      { deck: 'B2', label: '2W · Basement B2', level: '2w', count: b2Bikes },
      { deck: 'B3', label: '2W · Basement B3', level: '2w', count: b3Bikes },
    ];
  } else if (size === 'medium') {
    styleName = isValet ? 'Twin-Level Valet Deck' : 'Twin-Level Parking B1–B2';
    shortLabel = 'B1–B2 Twin Deck';
    const b1Cars = Math.ceil(carTotal * 0.58);
    const b2Cars = carTotal - b1Cars;
    decks = [
      { deck: 'B1', label: '4W · Deck B1', level: '4w', count: b1Cars, evCount: evTotal },
      ...(b2Cars >= 25 ? [{ deck: 'B2', label: '4W · Deck B2', level: '4w' as const, count: b2Cars }] : []),
      { deck: 'B2', label: '2W · Deck B2', level: '2w', count: bikeTotal },
    ];
  } else {
    styleName = isValet ? 'Compact Valet P1 Lot' : 'Single-Level P1 Garage';
    shortLabel = 'P1 Compact Lot';
    decks = [
      { deck: 'P1', label: '4W · Level P1', level: '4w', count: carTotal, evCount: evTotal },
      { deck: 'P1', label: '2W · Level P1', level: '2w', count: bikeTotal },
    ];
  }

  // Ensure sum of car decks matches carTotal accurately
  const carDeckSum = decks.filter((d) => d.level === '4w').reduce((s, d) => s + d.count, 0);
  if (carDeckSum !== carTotal) {
    const firstCar = decks.find((d) => d.level === '4w');
    if (firstCar) firstCar.count += carTotal - carDeckSum;
  }

  return {
    theatreId: theatre.id,
    styleName,
    shortLabel,
    carTotal,
    bikeTotal,
    totalBays: carTotal + bikeTotal,
    evTotal,
    decks,
  };
}

export function buildParkingBaysForTheatre(
  theatre: Pick<Theatre, 'id' | 'auditoriumSize' | 'screensCount' | 'parkingLabel' | 'parkingTone'>
): ParkingBay[] {
  const structure = getTheatreParkingStructure(theatre);
  const seed = hashId(theatre.id);
  const freePct =
    theatre.parkingTone === 'warning'
      ? 0.18 + (seed % 10) / 100
      : 0.46 + (seed % 22) / 100;

  const bays: ParkingBay[] = [];
  let carCounter = 1;
  let bikeCounter = 1;
  let evRemaining = structure.evTotal;

  for (const deckSpec of structure.decks) {
    for (let i = 0; i < deckSpec.count; i++) {
      if (deckSpec.level === '4w') {
        const isEv = Boolean(deckSpec.evCount && evRemaining > 0);
        if (isEv) evRemaining -= 1;
        bays.push({
          id: `P-${padBay(carCounter)}`,
          level: '4w',
          deck: deckSpec.deck,
          status: deterministicStatus(carCounter, seed % 97, freePct),
          ev: isEv || undefined,
        });
        carCounter += 1;
      } else {
        bays.push({
          id: `T-${padBay(bikeCounter)}`,
          level: '2w',
          deck: deckSpec.deck,
          status: deterministicStatus(bikeCounter, (seed >> 2) % 89, Math.min(0.76, freePct + 0.05)),
        });
        bikeCounter += 1;
      }
    }
  }

  return bays;
}

export function buildInitialGateLogsForTheatre(theatre: Pick<Theatre, 'id' | 'shortName'>, bays: ParkingBay[]): GateLog[] {
  const occCar = bays.find((b) => b.level === '4w' && b.status === 'occ') || bays.find((b) => b.level === '4w');
  const occBike = bays.find((b) => b.level === '2w' && b.status === 'occ') || bays.find((b) => b.level === '2w');
  return [
    {
      id: `gl-${theatre.id}-1`,
      plate: `IN-${theatre.shortName.slice(0, 3).toUpperCase()}-4821`,
      vehicleType: '4W',
      detail: `Bay ${occCar?.id || 'P-001'} (${occCar?.deck || 'B1'}) · QR Verified`,
      direction: 'IN',
      time: '6:52 PM',
    },
    {
      id: `gl-${theatre.id}-2`,
      plate: `IN-${theatre.shortName.slice(0, 3).toUpperCase()}-9012`,
      vehicleType: '2W',
      detail: `Slot ${occBike?.id || 'T-001'} (${occBike?.deck || 'B2'}) · Exited`,
      direction: 'OUT',
      time: '6:48 PM',
    },
  ];
}

// Legacy fallback used only by default AppState seed
export function buildInitialParkingBays(): ParkingBay[] {
  return buildParkingBaysForTheatre({
    id: 'blr-pvr-orion',
    auditoriumSize: 'big',
    screensCount: 11,
    parkingLabel: 'Orion Mall B1–B3',
    parkingTone: 'success',
  });
}

export function createOverflowBays(
  existingBays: ParkingBay[],
  level: '4w' | '2w',
  count: number
): ParkingBay[] {
  const prefix = level === '4w' ? 'P' : 'T';
  const sameLevel = existingBays.filter((b) => b.level === level);
  const maxNum = sameLevel.reduce((max, b) => {
    const num = Number.parseInt(b.id.replace(/\D/g, ''), 10);
    return Number.isFinite(num) && num > max ? num : max;
  }, 0);

  const created: ParkingBay[] = [];
  for (let i = 1; i <= count; i++) {
    created.push({
      id: `${prefix}-${padBay(maxNum + i)}`,
      level,
      deck: 'OVF',
      status: 'free',
      overflow: true,
    });
  }
  return created;
}

export function pickNextFreeBayLabel(
  bays: ParkingBay[],
  level: '4w' | '2w'
): { bayId: string | null; displayLabel: string } {
  const match = bays.find((b) => b.level === level && b.status === 'free' && !b.ev);
  const fallback = match || bays.find((b) => b.level === level && b.status === 'free');
  if (!fallback) {
    return {
      bayId: null,
      displayLabel: level === '4w' ? 'OVF · Express Gate' : 'OVF · 2W Gate',
    };
  }
  const deck = fallback.deck || (level === '4w' ? 'B1' : 'B2');
  return {
    bayId: fallback.id,
    displayLabel: `${deck} · ${fallback.id}`,
  };
}
