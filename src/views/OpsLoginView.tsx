import React, { useMemo, useState } from 'react';
import { getTheatresForCity, SUPPORTED_CITIES } from '../data/mockData';
import { getTheatreParkingStructure } from '../data/parkingData';
import {
  getDefaultStaffName,
  getEmailForRoleAndTheatre,
  getTheatreCredentials,
} from '../data/theatreAuth';
import type { UserRole } from '../types';

interface OpsLoginViewProps {
  currentCity: string;
  selectedTheatreId?: string;
  onOpsSignIn: (role: UserRole, email: string, name: string, theatreId?: string, city?: string) => void;
}

const OPS_ROLES: { id: Exclude<UserRole, 'Moviegoer'>; label: string }[] = [
  { id: 'Theatre Admin', label: 'Theatre Owner' },
  { id: 'Food Staff', label: 'Food Staff' },
  { id: 'Parking Staff', label: 'Parking Staff' },
  { id: 'Super Admin', label: 'Super Admin' },
];

export const OpsLoginView: React.FC<OpsLoginViewProps> = ({
  currentCity,
  selectedTheatreId,
  onOpsSignIn,
}) => {
  const [role, setRole] = useState<Exclude<UserRole, 'Moviegoer'>>('Theatre Admin');
  const [staffCity, setStaffCity] = useState<string>(currentCity);

  const cityTheatres = useMemo(() => getTheatresForCity(staffCity), [staffCity]);
  const initialTheatre =
    cityTheatres.find((t) => t.id === selectedTheatreId) || cityTheatres[0];

  const [theatreId, setTheatreId] = useState<string>(initialTheatre.id);
  const activeTheatre =
    cityTheatres.find((t) => t.id === theatreId) || cityTheatres[0];

  const [email, setEmail] = useState(() =>
    getEmailForRoleAndTheatre('Theatre Admin', initialTheatre)
  );
  const [password, setPassword] = useState('cinema2026');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isTheatreScopedRole =
    role === 'Theatre Admin' || role === 'Food Staff' || role === 'Parking Staff';

  const creds = getTheatreCredentials(activeTheatre);
  const parkingStruct = getTheatreParkingStructure(activeTheatre);

  const syncRoleAndTheatre = (
    nextRole: Exclude<UserRole, 'Moviegoer'>,
    nextTheatreId: string,
    nextCity: string
  ) => {
    const list = getTheatresForCity(nextCity);
    const target = list.find((t) => t.id === nextTheatreId) || list[0];
    setRole(nextRole);
    setStaffCity(nextCity);
    setTheatreId(target.id);
    setEmail(getEmailForRoleAndTheatre(nextRole, target));
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Please enter your assigned staff login ID.');
      return;
    }
    if (!password || password.length < 4) {
      setErrorMsg('Please enter your operations password.');
      return;
    }
    setErrorMsg(null);
    onOpsSignIn(
      role,
      cleanEmail,
      getDefaultStaffName(role, activeTheatre),
      isTheatreScopedRole ? activeTheatre.id : undefined,
      isTheatreScopedRole ? staffCity : staffCity
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 pb-24 lg:pb-10 bg-dark-surface animate-view-in">
      <div className="w-full max-w-[440px] rounded-xl bg-dark-surface-container-low border border-metallic-gold/45 p-7 sm:p-8 shadow-xl flex flex-col gap-6">
        {/* Centered Header */}
        <div className="flex flex-col items-center text-center gap-2.5">
          <span className="w-11 h-11 rounded-lg bg-metallic-gold flex items-center justify-center text-on-metallic-gold">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              admin_panel_settings
            </span>
          </span>
          <div className="flex flex-col gap-0.5">
            <h1 className="font-headline text-headline-md text-dark-on-surface tracking-widest">
              OPS LOGIN
            </h1>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              Internal venue access
            </p>
          </div>
        </div>

        {/* Role Selector */}
        <div
          className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-dark-surface-container border border-dark-outline-variant/60"
          role="tablist"
          aria-label="Operations role"
        >
          {OPS_ROLES.map((r) => {
            const active = r.id === role;
            const shortLabel =
              r.id === 'Theatre Admin'
                ? 'Owner'
                : r.id === 'Food Staff'
                  ? 'Food'
                  : r.id === 'Parking Staff'
                    ? 'Parking'
                    : 'Admin';
            return (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => syncRoleAndTheatre(r.id, activeTheatre.id, staffCity)}
                className={`h-9 px-1 rounded-md font-label text-[11px] whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-metallic-gold text-on-metallic-gold shadow-sm'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                {shortLabel}
              </button>
            );
          })}
        </div>

        {/* Form */}
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          {isTheatreScopedRole && (
            <div className="grid grid-cols-12 gap-3">
              <div className="col-span-5 flex flex-col gap-1.5">
                <label htmlFor="ops-city" className="font-label text-label-sm text-dark-on-surface-variant">
                  City
                </label>
                <select
                  id="ops-city"
                  value={staffCity}
                  onChange={(e) => {
                    const nextCity = e.target.value;
                    const first = getTheatresForCity(nextCity)[0];
                    syncRoleAndTheatre(role, first.id, nextCity);
                  }}
                  className="h-11 rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-body-sm text-dark-on-surface px-2.5 focus:outline-none focus:border-metallic-gold transition-colors"
                >
                  {SUPPORTED_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-7 flex flex-col gap-1.5">
                <label htmlFor="ops-theatre" className="font-label text-label-sm text-dark-on-surface-variant">
                  Theatre
                </label>
                <select
                  id="ops-theatre"
                  value={activeTheatre.id}
                  onChange={(e) => syncRoleAndTheatre(role, e.target.value, staffCity)}
                  className="h-11 rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-body-sm text-dark-on-surface px-2.5 focus:outline-none focus:border-metallic-gold transition-colors"
                >
                  {cityTheatres.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.shortName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ops-email" className="font-label text-label-sm text-dark-on-surface-variant">
              Staff ID
            </label>
            <input
              id="ops-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-body-md text-dark-on-surface px-3.5 focus:outline-none focus:border-metallic-gold tabular-nums transition-colors"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ops-password" className="font-label text-label-sm text-dark-on-surface-variant">
              Password
            </label>
            <div className="relative">
              <input
                id="ops-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-body-md text-dark-on-surface pl-3.5 pr-11 focus:outline-none focus:border-metallic-gold transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-dark-on-surface-variant hover:text-metallic-gold cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {errorMsg && <p className="font-body text-body-sm text-dark-error text-center">{errorMsg}</p>}

          <button
            type="submit"
            className="mt-1 w-full h-11 px-4 rounded-md bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-lg whitespace-nowrap transition-colors cursor-pointer"
          >
            Enter Console
          </button>
        </form>

        {/* Minimal Badge Meta */}
        {isTheatreScopedRole && (
          <p className="text-center font-label text-[11px] text-dark-on-surface-variant tabular-nums">
            {role === 'Theatre Admin'
              ? creds.adminCode
              : role === 'Food Staff'
                ? creds.foodCode
                : creds.parkingCode}{' '}
            ·{' '}
            {role === 'Food Staff'
              ? activeTheatre.foodLabel
              : `${parkingStruct.totalBays} bays`}
          </p>
        )}
      </div>
    </div>
  );
};
