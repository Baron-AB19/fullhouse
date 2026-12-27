import { getTheatresForCity, SUPPORTED_CITIES } from './mockData';
import type { Theatre, UserRole } from '../types';

export interface TheatreStaffCredentials {
  theatreId: string;
  theatreName: string;
  city: string;
  adminEmail: string;
  adminCode: string;
  foodEmail: string;
  foodCode: string;
  parkingEmail: string;
  parkingCode: string;
}

function makeSlug(theatreId: string): string {
  // Strip leading 3-letter city prefix like "chn-", "blr-", "hyd-"
  return theatreId.replace(/^[a-z]{3}-/, '').toLowerCase();
}

function makeBadgeSuffix(theatreId: string): string {
  return makeSlug(theatreId)
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 6)
    .toUpperCase();
}

export function getTheatreCredentials(theatre: Theatre): TheatreStaffCredentials {
  const slug = makeSlug(theatre.id);
  const badge = makeBadgeSuffix(theatre.id);
  return {
    theatreId: theatre.id,
    theatreName: theatre.shortName,
    city: theatre.city,
    adminEmail: `admin.${slug}@fullhouse.cinema`,
    adminCode: `ADM-${badge}`,
    foodEmail: `food.${slug}@fullhouse.cinema`,
    foodCode: `FNB-${badge}`,
    parkingEmail: `parking.${slug}@fullhouse.cinema`,
    parkingCode: `PRK-${badge}`,
  };
}

export function getEmailForRoleAndTheatre(role: UserRole, theatre: Theatre): string {
  const creds = getTheatreCredentials(theatre);
  if (role === 'Theatre Admin') return creds.adminEmail;
  if (role === 'Food Staff') return creds.foodEmail;
  if (role === 'Parking Staff') return creds.parkingEmail;
  if (role === 'Super Admin') return 'admin@fullhouse.cinema';
  return 'aarav@fullhouse.cinema';
}

export function findTheatreByStaffEmail(email: string): { theatre: Theatre; city: string } | null {
  const normalized = email.trim().toLowerCase();
  if (!normalized.includes('@')) return null;

  for (const city of SUPPORTED_CITIES) {
    const theatres = getTheatresForCity(city);
    for (const t of theatres) {
      const creds = getTheatreCredentials(t);
      if (
        normalized === creds.adminEmail ||
        normalized === creds.foodEmail ||
        normalized === creds.parkingEmail
      ) {
        return { theatre: t, city };
      }
    }
  }
  return null;
}

export function getDefaultStaffName(role: UserRole, theatre: Theatre): string {
  if (role === 'Theatre Admin') return `${theatre.shortName} Manager`;
  if (role === 'Food Staff') return `${theatre.shortName} Kitchen`;
  if (role === 'Parking Staff') return `${theatre.shortName} Gate Ops`;
  if (role === 'Super Admin') return 'Ananya Verma';
  return 'Aarav Sharma';
}

export function detectStaffRoleFromEmail(
  email: string
): { role: Exclude<UserRole, 'Moviegoer'>; theatre?: Theatre; city?: string } | null {
  const normalized = email.trim().toLowerCase();
  if (normalized === 'admin@fullhouse.cinema' || normalized === 'superadmin@fullhouse.cinema') {
    return { role: 'Super Admin' };
  }
  const match = findTheatreByStaffEmail(normalized);
  if (match) {
    const creds = getTheatreCredentials(match.theatre);
    if (normalized === creds.adminEmail) {
      return { role: 'Theatre Admin', theatre: match.theatre, city: match.city };
    }
    if (normalized === creds.foodEmail) {
      return { role: 'Food Staff', theatre: match.theatre, city: match.city };
    }
    if (normalized === creds.parkingEmail) {
      return { role: 'Parking Staff', theatre: match.theatre, city: match.city };
    }
  }
  return null;
}
