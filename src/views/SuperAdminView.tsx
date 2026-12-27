import React, { useState } from 'react';
import { REVENUE_CHART_DATA } from '../data/mockData';
import type { CityMetric, OnboardingRequest, ViewId } from '../types';

interface SuperAdminViewProps {
  cityMetrics: CityMetric[];
  onboardingQueue: OnboardingRequest[];
  onApproveTheatre: (id: string) => void;
  onAddOnboardingTheatre: (name: string, city: string, screens: number) => void;
  onNavigate: (view: ViewId) => void;
}

export const SuperAdminView: React.FC<SuperAdminViewProps> = ({
  cityMetrics,
  onboardingQueue,
  onApproveTheatre,
  onAddOnboardingTheatre,
  onNavigate,
}) => {
  const [regionFilter, setRegionFilter] = useState<'all' | 'india' | 'global'>('all');
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCity, setNewCity] = useState('Pune');
  const [newScreens, setNewScreens] = useState(6);

  const visibleCities = cityMetrics.filter(
    (c) => regionFilter === 'all' || c.region === regionFilter
  );
  const pendingCount = onboardingQueue.filter((q) => !q.approved).length;
  const approvedBonus = onboardingQueue.filter((q) => q.approved).length;

  return (
    <div className="min-h-screen flex flex-col animate-view-in">
      <header className="sticky top-0 z-30 bg-midnight-black border-b border-dark-outline-variant">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-9 h-9 rounded bg-cinema-red flex items-center justify-center text-on-cinema-red">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  admin_panel_settings
                </span>
              </span>
              <div className="flex flex-col">
                <span className="font-headline text-title-lg text-dark-on-surface tracking-widest leading-none">
                  FULL HOUSE
                </span>
                <span className="font-label text-[11px] text-metallic-gold mt-0.5">
                  SUPER ADMIN ECOSYSTEM
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-dark-surface-container-high border border-metallic-gold text-metallic-gold font-label text-label-sm">
              ROLE: SUPER_ADMIN
            </span>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span className="px-2.5 py-1 rounded bg-dark-surface-container-high border border-success/50 text-success font-label text-[10px]">
              AGGREGATE METRICS · NO USER PII
            </span>
            <button
              type="button"
              onClick={() => onNavigate('ops')}
              className="font-label text-label-lg text-dark-on-surface-variant hover:text-metallic-gold cursor-pointer"
            >
              Switch Ops Account
            </button>
            <button
              type="button"
              onClick={() => setShowOnboardModal(true)}
              className="px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg hover:bg-light-primary cursor-pointer"
            >
              + Onboard Theatre
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
        {/* Top KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              GROSS ECOSYSTEM GMV (30D)
            </span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-headline-md text-metallic-gold tabular-nums">
                ₹14.82 Cr
              </span>
              <span className="font-label text-label-sm text-success tabular-nums">+18.4%</span>
            </div>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Tickets 72% · F&amp;B 21% · Parking 7%
            </span>
          </article>
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              ACTIVE CITIES &amp; THEATRES
            </span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-headline-md text-dark-on-surface tabular-nums">
                42 · {318 + approvedBonus}
              </span>
              <span className="font-label text-label-sm text-success tabular-nums">1,490 Screens</span>
            </div>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              India (34) + Global Hubs (8)
            </span>
          </article>
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              QR PASSES ISSUED TODAY
            </span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-headline-md text-dark-on-surface tabular-nums">
                84,920
              </span>
              <span className="font-label text-label-sm text-metallic-gold tabular-nums">
                99.94% OK
              </span>
            </div>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              3D Preview Conversion: 41.2%
            </span>
          </article>
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              CORE SERVICES HEALTH
            </span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-headline-md text-success tabular-nums">
                99.98%
              </span>
              <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
                42 ms avg
              </span>
            </div>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              TMDB · Nominatim · Auth
            </span>
          </article>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols */}
          <section className="lg:col-span-7 flex flex-col gap-6">
            <article className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h1 className="font-headline text-title-lg text-dark-on-surface">
                    MULTI-REVENUE STREAM ANALYTICS
                  </h1>
                  <span className="font-body text-body-sm text-dark-on-surface-variant">
                    {hoveredDay
                      ? `${hoveredDay} Total Revenue: ${
                          REVENUE_CHART_DATA.find((d) => d.day === hoveredDay)?.label
                        }`
                      : 'Tickets vs. Pre-Ordered F&B vs. Smart Parking (Last 7 Days)'}
                  </span>
                </div>
                <div className="flex items-center gap-4 font-label text-label-sm">
                  <span className="inline-flex items-center gap-1.5 text-dark-on-surface">
                    <span className="w-2.5 h-2.5 rounded-sm bg-cinema-red" />
                    Tickets
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-dark-on-surface">
                    <span className="w-2.5 h-2.5 rounded-sm bg-metallic-gold" />
                    F&amp;B
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-dark-on-surface">
                    <span className="w-2.5 h-2.5 rounded-sm bg-success" />
                    Parking
                  </span>
                </div>
              </div>

              <svg
                viewBox="0 0 640 205"
                className="w-full h-52"
                role="img"
                aria-label="7-Day Multi-Revenue Bar Chart"
              >
                {[20, 70, 120].map((y) => (
                  <line
                    key={y}
                    x1="44"
                    y1={y}
                    x2="620"
                    y2={y}
                    stroke="#5C403F"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                ))}
                <line x1="44" y1="170" x2="620" y2="170" stroke="#5C403F" strokeWidth="1" />
                <text x="6" y="24" fill="#E5BDBB" fontSize="10">₹60L</text>
                <text x="6" y="74" fill="#E5BDBB" fontSize="10">₹40L</text>
                <text x="6" y="124" fill="#E5BDBB" fontSize="10">₹20L</text>
                <text x="16" y="174" fill="#E5BDBB" fontSize="10">₹0</text>

                {REVENUE_CHART_DATA.map((d, i) => {
                  const x = 68 + i * 80;
                  const tY = 170 - d.tickets;
                  const fY = tY - d.food - 2;
                  const pY = fY - d.parking - 2;
                  const isWeekend = i >= 4;
                  const isHover = hoveredDay === d.day;
                  return (
                    <g
                      key={d.day}
                      onMouseEnter={() => setHoveredDay(d.day)}
                      onMouseLeave={() => setHoveredDay(null)}
                      className="cursor-pointer"
                      opacity={hoveredDay && !isHover ? 0.55 : 1}
                    >
                      <rect x={x} y={tY} width="36" height={d.tickets} rx="2" fill="#C8102E" />
                      <rect x={x} y={fY} width="36" height={d.food} rx="2" fill="#D4AF37" />
                      <rect x={x} y={pY} width="36" height={d.parking} rx="2" fill="#22C55E" />
                      <text
                        x={x + 18}
                        y="192"
                        textAnchor="middle"
                        fill={isWeekend || isHover ? '#D4AF37' : '#E4E1EA'}
                        fontSize="11"
                        fontWeight={isHover ? '700' : '400'}
                      >
                        {d.day}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </article>

            {/* Multi-City Table */}
            <article className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="font-headline text-title-lg text-dark-on-surface">
                  CITY &amp; CHAIN PERFORMANCE
                </h2>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      ['all', 'All Regions'],
                      ['india', 'India'],
                      ['global', 'Global'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setRegionFilter(key)}
                      className={`px-3 py-1 rounded-full font-label text-label-sm cursor-pointer ${
                        regionFilter === key
                          ? 'bg-cinema-red text-on-cinema-red'
                          : 'bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-dark-outline-variant text-dark-on-surface-variant font-label text-label-sm">
                      <th className="py-2 pr-3">CITY / COUNTRY</th>
                      <th className="py-2 pr-3">THEATRES</th>
                      <th className="py-2 pr-3">OCCUPANCY</th>
                      <th className="py-2 pr-3">GMV (7D)</th>
                      <th className="py-2">STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-outline-variant/50 font-body text-body-md">
                    {visibleCities.map((row) => (
                      <tr key={row.id}>
                        <td className="py-3 pr-3">{row.cityCountry}</td>
                        <td className="py-3 pr-3 tabular-nums">
                          {row.theatresCount} ({row.screensCount} screens)
                        </td>
                        <td className="py-3 pr-3 tabular-nums text-metallic-gold">
                          {row.occupancyPct}%
                        </td>
                        <td className="py-3 pr-3 tabular-nums">{row.gmvLabel}</td>
                        <td className="py-3">
                          <span
                            className={`font-label text-label-sm ${
                              row.status === 'SYNCED' ? 'text-success' : 'text-warning'
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          </section>

          {/* Right 5 Cols */}
          <aside className="lg:col-span-5 flex flex-col gap-6">
            <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-title-lg text-dark-on-surface">
                  ECOSYSTEM RBAC ROLES
                </h2>
                <span className="font-label text-label-sm text-metallic-gold">ACTIVE PORTALS</span>
              </div>
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('theatre-admin')}
                  className="p-4 rounded bg-dark-surface-container-high border border-transparent hover:border-metallic-gold flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                >
                  <div>
                    <p className="font-title text-title-md text-dark-on-surface">Theatre Admins</p>
                    <p className="font-body text-body-sm text-dark-on-surface-variant">
                      Screens, seat maps, schedules &amp; pricing
                    </p>
                  </div>
                  <span className="font-label text-label-lg text-metallic-gold tabular-nums">
                    {318 + approvedBonus} Active
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('food-staff')}
                  className="p-4 rounded bg-dark-surface-container-high border border-transparent hover:border-metallic-gold flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                >
                  <div>
                    <p className="font-title text-title-md text-dark-on-surface">
                      Food Counter Staff
                    </p>
                    <p className="font-body text-body-sm text-dark-on-surface-variant">
                      Menu inventory, prep queue &amp; QR pickup
                    </p>
                  </div>
                  <span className="font-label text-label-lg text-dark-on-surface tabular-nums">
                    1,140 Active
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('parking-staff')}
                  className="p-4 rounded bg-dark-surface-container-high border border-transparent hover:border-metallic-gold flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                >
                  <div>
                    <p className="font-title text-title-md text-dark-on-surface">Parking Staff</p>
                    <p className="font-body text-body-sm text-dark-on-surface-variant">
                      2W/4W slots, entry/exit QR verification
                    </p>
                  </div>
                  <span className="font-label text-label-lg text-dark-on-surface tabular-nums">
                    624 Active
                  </span>
                </button>
              </div>
            </section>

            <section className="rounded-lg bg-dark-surface-container-low border border-metallic-gold/50 p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-title-lg text-dark-on-surface">
                  THEATRE ONBOARDING QUEUE
                </h2>
                <span className="font-label text-label-sm text-warning tabular-nums">
                  {pendingCount} PENDING
                </span>
              </div>
              <div className="flex flex-col gap-3">
                {onboardingQueue.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded bg-dark-surface-container-high flex items-center justify-between gap-2 flex-wrap"
                  >
                    <div>
                      <p className="font-title text-title-md text-dark-on-surface">{req.name}</p>
                      <p className="font-body text-body-sm text-dark-on-surface-variant">
                        {req.city} · {req.screens} Screens · {req.note}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={req.approved}
                      onClick={() => onApproveTheatre(req.id)}
                      className={`px-3 py-1.5 rounded font-label text-label-sm transition-colors ${
                        req.approved
                          ? 'bg-success text-on-success cursor-default'
                          : 'bg-cinema-red text-on-cinema-red hover:bg-light-primary cursor-pointer'
                      }`}
                    >
                      {req.approved ? 'Approved' : 'Approve'}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </main>

      {showOnboardModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-midnight-black/80 flex items-center justify-center p-4"
          onClick={() => setShowOnboardModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-dark-surface-container-lowest border border-metallic-gold p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-headline text-title-lg text-dark-on-surface">
              ONBOARD NEW THEATRE
            </h3>
            <input
              type="text"
              placeholder="Theatre Name (e.g., Regal Sapphire IMAX)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-4 py-2.5 text-body-md text-dark-on-surface"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="City"
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-4 py-2.5 text-body-md text-dark-on-surface"
              />
              <input
                type="number"
                min={1}
                max={24}
                value={newScreens}
                onChange={(e) => setNewScreens(Number(e.target.value))}
                className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-4 py-2.5 text-body-md text-dark-on-surface tabular-nums"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowOnboardModal(false)}
                className="px-4 py-2 rounded border border-dark-outline-variant text-dark-on-surface font-label text-label-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!newName.trim()) return;
                  onAddOnboardingTheatre(newName.trim(), newCity.trim() || 'Pune', newScreens);
                  setNewName('');
                  setShowOnboardModal(false);
                }}
                className="px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg cursor-pointer"
              >
                Add to Queue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
