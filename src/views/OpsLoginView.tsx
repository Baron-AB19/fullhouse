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
    <div className="min-h-screen flex items-center justify-center p-4 md:p-6 bg-dark-surface animate-view-in">
      <div className="w-full max-w-5xl rounded-lg bg-dark-surface-container-low border border-metallic-gold/60 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left 5 Cols: Restricted Operations Identity */}
        <section className="lg:col-span-5 bg-midnight-black p-6 md:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-dark-outline-variant">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded bg-metallic-gold flex items-center justify-center text-on-metallic-gold shrink-0">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                admin_panel_settings
              </span>
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-title-lg text-dark-on-surface tracking-widest">
                VENUE OPS GATEWAY
              </span>
              <span className="font-label text-[11px] text-metallic-gold tracking-wider">
                RESTRICTED · INTERNAL ACCESS
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <span className="font-label text-label-sm text-metallic-gold">
              ZERO AUDIENCE PII POLICY
            </span>
            <h1 className="font-headline text-headline-md text-dark-on-surface text-balance">
              {isTheatreScopedRole
                ? activeTheatre.shortName.toUpperCase()
                : 'NETWORK ADMINISTRATION'}
            </h1>
            <p className="font-body text-body-sm text-dark-on-surface-variant leading-relaxed">
              This private operations portal is isolated from the public moviegoer app. Staff consoles display only operational schedules, anonymous pickup tokens, and masked parking passes—never personal audience records.
            </p>

            {isTheatreScopedRole && (
              <div className="mt-2 p-3.5 rounded-md bg-dark-surface-container-low border border-metallic-gold/50 flex flex-col gap-2 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-metallic-gold">STAFF BADGE</span>
                  <span className="font-label text-success tabular-nums">
                    {role === 'Theatre Admin'
                      ? creds.adminCode
                      : role === 'Food Staff'
                        ? creds.foodCode
                        : creds.parkingCode}
                  </span>
                </div>
                <p className="font-label text-dark-on-surface break-all">
                  {role === 'Theatre Admin'
                    ? creds.adminEmail
                    : role === 'Food Staff'
                      ? creds.foodEmail
                      : creds.parkingEmail}
                </p>
                <div className="pt-2 border-t border-dark-outline-variant/60 flex flex-col gap-1 text-dark-on-surface-variant">
                  {role === 'Food Staff' ? (
                    <span>
                      Counter: <strong className="text-dark-on-surface">{activeTheatre.foodLabel}</strong>
                    </span>
                  ) : (
                    <>
                      <span>
                        Structure: <strong className="text-dark-on-surface">{parkingStruct.styleName}</strong>
                      </span>
                      <span className="tabular-nums">
                        Capacity: <strong className="text-metallic-gold">{parkingStruct.carTotal} 4W</strong> ·{' '}
                        <strong className="text-success">{parkingStruct.bikeTotal} 2W</strong> · {parkingStruct.evTotal} EV
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <p className="font-label text-[10px] text-dark-on-surface-variant pt-4 border-t border-dark-outline-variant/60">
            ISOLATED MANAGEMENT SESSION · SEPARATE FROM PUBLIC APP
          </p>
        </section>

        {/* Right 7 Cols: Role & Assigned Venue Login */}
        <section className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-4">
            <div>
              <h2 className="font-headline text-headline-md text-dark-on-surface">
                OPERATIONS SIGN IN
              </h2>
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                Select your department role and assigned theatre to launch your console.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {OPS_ROLES.map((r) => {
                const active = r.id === role;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => syncRoleAndTheatre(r.id, activeTheatre.id, staffCity)}
                    className={`px-3 py-1.5 rounded-full font-label text-label-sm cursor-pointer transition-colors ${
                      active
                        ? 'bg-metallic-gold text-on-metallic-gold'
                        : 'bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>

            {isTheatreScopedRole && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3.5 rounded-md bg-dark-surface-container border border-metallic-gold/40">
                <div className="sm:col-span-4 flex flex-col gap-1">
                  <label htmlFor="ops-city" className="font-label text-[10px] text-metallic-gold">
                    CITY
                  </label>
                  <select
                    id="ops-city"
                    value={staffCity}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      const first = getTheatresForCity(nextCity)[0];
                      syncRoleAndTheatre(role, first.id, nextCity);
                    }}
                    className="rounded bg-dark-surface-container-high border border-dark-outline-variant text-body-sm text-dark-on-surface px-3 py-2 focus:outline-none focus:border-metallic-gold"
                  >
                    {SUPPORTED_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-8 flex flex-col gap-1">
                  <label htmlFor="ops-theatre" className="font-label text-[10px] text-metallic-gold">
                    ASSIGNED THEATRE
                  </label>
                  <select
                    id="ops-theatre"
                    value={activeTheatre.id}
                    onChange={(e) => syncRoleAndTheatre(role, e.target.value, staffCity)}
                    className="rounded bg-dark-surface-container-high border border-dark-outline-variant text-body-sm text-dark-on-surface px-3 py-2 focus:outline-none focus:border-metallic-gold"
                  >
                    {cityTheatres.map((t) => {
                      const ps = getTheatreParkingStructure(t);
                      return (
                        <option key={t.id} value={t.id}>
                          {t.shortName} · {ps.totalBays} bays ({ps.shortLabel})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
            )}

            <form className="flex flex-col gap-3.5" onSubmit={handleSubmit} noValidate>
              <div className="flex flex-col gap-1">
                <label htmlFor="ops-email" className="font-label text-label-sm text-dark-on-surface-variant">
                  STAFF LOGIN ID
                </label>
                <input
                  id="ops-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded bg-dark-surface-container-high border border-dark-outline-variant text-body-md text-dark-on-surface px-4 py-2.5 focus:outline-none focus:border-metallic-gold tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="ops-password" className="font-label text-label-sm text-dark-on-surface-variant">
                  PASSWORD
                </label>
                <div className="relative">
                  <input
                    id="ops-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded bg-dark-surface-container-high border border-dark-outline-variant text-body-md text-dark-on-surface pl-4 pr-11 py-2.5 focus:outline-none focus:border-metallic-gold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-dark-on-surface-variant hover:text-metallic-gold cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {errorMsg && <p className="font-body text-body-sm text-error">{errorMsg}</p>}

              <button
                type="submit"
                className="w-full py-3 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-lg transition-colors cursor-pointer"
              >
                Enter {isTheatreScopedRole ? `${activeTheatre.shortName} · ${role}` : role} Console
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
};
