import React, { useEffect, useMemo, useState } from 'react';
import { getTheatreParkingStructure } from '../data/parkingData';
import type { GateLog, ParkingBay, Theatre, ViewId } from '../types';

interface ParkingStaffViewProps {
  currentCity: string;
  theatre?: Theatre;
  staffLoginId?: string;
  staffBadgeCode?: string;
  bays: ParkingBay[];
  gateLogs: GateLog[];
  onToggleBay: (bayId: string) => void;
  onCheckInPass: (code: string) => void;
  onExpandParking?: (level: '4w' | '2w', count: number) => void;
  onNavigate: (view: ViewId) => void;
}

type StatusFilter = 'all' | 'free' | 'qr' | 'occ' | 'ev';

export const ParkingStaffView: React.FC<ParkingStaffViewProps> = ({
  currentCity,
  theatre,
  staffLoginId,
  staffBadgeCode,
  bays,
  gateLogs,
  onToggleBay,
  onCheckInPass,
  onExpandParking,
  onNavigate,
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [qrInput, setQrInput] = useState('FH-89421-PARK');
  const [statusMsg, setStatusMsg] = useState(
    `Gate ops active for ${theatre?.shortName || 'assigned theatre'} — ready for QR entry scans.`
  );

  const parkingStructure = useMemo(
    () =>
      theatre
        ? getTheatreParkingStructure(theatre)
        : null,
    [theatre]
  );

  // Dynamically derive deck tabs from THIS theatre's actual parking bay structure
  const deckTabs = useMemo(() => {
    const groups = new Map<
      string,
      { key: string; label: string; level: '4w' | '2w'; deck: string; count: number; hasEv: boolean }
    >();
    bays.forEach((b) => {
      const deckCode = b.deck || (b.level === '4w' ? 'B1' : 'B2');
      const key = `${b.level}-${deckCode}`;
      const existing = groups.get(key);
      if (existing) {
        existing.count += 1;
        if (b.ev) existing.hasEv = true;
      } else {
        const deckLabel =
          deckCode === 'OVF'
            ? `${b.level === '4w' ? '4W' : '2W'} · Overflow`
            : `${b.level === '4w' ? '4W' : '2W'} · Deck ${deckCode}`;
        groups.set(key, {
          key,
          label: deckLabel,
          level: b.level,
          deck: deckCode,
          count: 1,
          hasEv: Boolean(b.ev),
        });
      }
    });
    return [...groups.values()];
  }, [bays]);

  const [deckTab, setDeckTab] = useState<string>(() => deckTabs[0]?.key || '4w-B1');

  // Keep active deck tab valid when switching theatres with different deck structures
  useEffect(() => {
    if (deckTabs.length > 0 && !deckTabs.some((t) => t.key === deckTab)) {
      setDeckTab(deckTabs[0].key);
      setStatusFilter('all');
      setSearchQuery('');
    }
  }, [deckTabs, deckTab]);

  const activeTabInfo = deckTabs.find((t) => t.key === deckTab) || deckTabs[0];

  const stats = useMemo(() => {
    const carBays = bays.filter((b) => b.level === '4w');
    const bikeBays = bays.filter((b) => b.level === '2w');
    const evBays = bays.filter((b) => b.ev);
    const carOverflow = carBays.filter((b) => b.overflow || b.deck === 'OVF').length;
    const bikeOverflow = bikeBays.filter((b) => b.overflow || b.deck === 'OVF').length;

    const free4w = carBays.filter((b) => b.status === 'free').length;
    const qr4w = carBays.filter((b) => b.status === 'qr').length;
    const occ4w = carBays.filter((b) => b.status === 'occ').length;

    const free2w = bikeBays.filter((b) => b.status === 'free').length;
    const qr2w = bikeBays.filter((b) => b.status === 'qr').length;
    const occ2w = bikeBays.filter((b) => b.status === 'occ').length;

    const evFree = evBays.filter((b) => b.status === 'free').length;

    return {
      totalAll: bays.length,
      total4w: carBays.length,
      free4w,
      qr4w,
      occ4w,
      total2w: bikeBays.length,
      free2w,
      qr2w,
      occ2w,
      evTotal: evBays.length,
      evFree,
      totalQr: qr4w + qr2w,
      carOverflow,
      bikeOverflow,
    };
  }, [bays]);

  const filteredBays = useMemo(() => {
    if (!activeTabInfo) return [];
    const q = searchQuery.trim().toUpperCase();
    return bays.filter((b) => {
      const bayDeck = b.deck || (b.level === '4w' ? 'B1' : 'B2');
      if (q) {
        return b.id.toUpperCase().includes(q);
      }
      if (b.level !== activeTabInfo.level || bayDeck !== activeTabInfo.deck) {
        return false;
      }
      if (statusFilter === 'ev') return Boolean(b.ev);
      if (statusFilter !== 'all') return b.status === statusFilter;
      return true;
    });
  }, [bays, activeTabInfo, statusFilter, searchQuery]);

  const deckStats = useMemo(() => {
    if (!activeTabInfo) return { total: 0, free: 0, qr: 0, occ: 0 };
    const inDeck = bays.filter((b) => {
      const bayDeck = b.deck || (b.level === '4w' ? 'B1' : 'B2');
      return b.level === activeTabInfo.level && bayDeck === activeTabInfo.deck;
    });
    return {
      total: inDeck.length,
      free: inDeck.filter((b) => b.status === 'free').length,
      qr: inDeck.filter((b) => b.status === 'qr').length,
      occ: inDeck.filter((b) => b.status === 'occ').length,
    };
  }, [bays, activeTabInfo]);

  const handleCheckIn = () => {
    const code = qrInput.trim() || 'FH-MANUAL';
    onCheckInPass(code);
    setStatusMsg(`Gate Opened at ${theatre?.shortName || 'Theatre'} for ${code} — entry logged.`);
  };

  const handleOpenOverflow = (level: '4w' | '2w', count: number) => {
    if (!onExpandParking) return;
    onExpandParking(level, count);
    setDeckTab(`${level}-OVF`);
    setStatusFilter('all');
    setStatusMsg(
      `Overflow Deck expanded for ${theatre?.shortName || 'Theatre'}: added +${count} ${
        level === '4w' ? '4-Wheeler' : '2-Wheeler'
      } bays.`
    );
  };

  const carDecksSummary = [
    ...new Set(bays.filter((b) => b.level === '4w').map((b) => b.deck || 'B1')),
  ].join(', ');
  const bikeDecksSummary = [
    ...new Set(bays.filter((b) => b.level === '2w').map((b) => b.deck || 'B2')),
  ].join(', ');

  return (
    <div className="min-h-screen flex flex-col animate-view-in">
      <header className="sticky top-0 z-30 bg-midnight-black border-b border-dark-outline-variant">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-9 h-9 rounded bg-cinema-red flex items-center justify-center text-on-cinema-red">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  local_parking
                </span>
              </span>
              <div className="flex flex-col">
                <span className="font-headline text-title-lg text-dark-on-surface tracking-widest leading-none">
                  {(theatre?.shortName || 'SMART PARKING').toUpperCase()} PARKING
                </span>
                <span className="font-label text-[11px] text-metallic-gold mt-0.5 tabular-nums">
                  {currentCity.toUpperCase()} · {parkingStructure?.styleName.toUpperCase() || 'MULTI-LEVEL'} · {stats.totalAll} BAYS · {staffLoginId || 'PARKING OPS'}
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-dark-surface-container-high border border-metallic-gold text-metallic-gold font-label text-label-sm tabular-nums">
              {staffBadgeCode || 'ROLE: PARKING_STAFF'}
            </span>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span className="px-2.5 py-1 rounded bg-dark-surface-container-high border border-success/50 text-success font-label text-[10px]">
              MASKED PASS IDs ONLY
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
              onClick={() => {
                onCheckInPass('MANUAL-OVERRIDE');
                setStatusMsg(`Gate manually opened at ${theatre?.shortName || 'theatre'} for priority vehicle.`);
              }}
              className="px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg hover:bg-light-primary cursor-pointer"
            >
              Manual Gate Release
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
        {/* Live Unique-Theatre KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              4-WHEELER BAYS (DECKS: {carDecksSummary})
            </span>
            <span className="font-headline text-headline-md text-metallic-gold tabular-nums">
              {stats.free4w} Available
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
              {stats.occ4w + stats.qr4w} / {stats.total4w} Occupied or QR Locked
            </span>
          </article>
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              2-WHEELER BAYS (DECKS: {bikeDecksSummary})
            </span>
            <span className="font-headline text-headline-md text-success tabular-nums">
              {stats.free2w} Available
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
              {stats.occ2w + stats.qr2w} / {stats.total2w} Occupied or QR Locked
            </span>
          </article>
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              PRE-BOOKED QR ARRIVALS
            </span>
            <span className="font-headline text-headline-md text-dark-on-surface tabular-nums">
              {stats.totalQr} Reserved
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
              {stats.qr4w} Cars · {stats.qr2w} Bikes at this venue
            </span>
          </article>
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              EV FAST-CHARGING BAYS
            </span>
            <span className="font-headline text-headline-md text-dark-on-surface tabular-nums">
              {stats.evFree} / {stats.evTotal} Free
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              {theatre?.parkingLabel || 'Dedicated EV Zone'}
            </span>
          </article>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Unique Per-Theatre Bay Matrix */}
          <section className="lg:col-span-8 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-5 md:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="font-headline text-title-lg text-dark-on-surface">
                  {(theatre?.shortName || 'THEATRE').toUpperCase()} · LIVE BAY MATRIX
                </h1>
                <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
                  {activeTabInfo?.label}: {deckStats.free} free · {deckStats.qr} QR · {deckStats.occ} occ (isolated to this theatre)
                </span>
              </div>

              {onExpandParking && (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleOpenOverflow('4w', 40)}
                    className="px-3 py-1.5 rounded bg-dark-surface-container-high border border-metallic-gold/60 text-metallic-gold font-label text-[11px] hover:bg-metallic-gold hover:text-on-metallic-gold transition-colors cursor-pointer"
                  >
                    +40 Car Bays
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenOverflow('2w', 60)}
                    className="px-3 py-1.5 rounded bg-dark-surface-container-high border border-success/60 text-success font-label text-[11px] hover:bg-success hover:text-midnight-black transition-colors cursor-pointer"
                  >
                    +60 Bike Bays
                  </button>
                </div>
              )}
            </div>

            {/* Dynamic Deck Tabs matching THIS theatre's structure */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {deckTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setDeckTab(tab.key);
                    setSearchQuery('');
                    if (!tab.hasEv && statusFilter === 'ev') {
                      setStatusFilter('all');
                    }
                  }}
                  className={`px-3 py-1.5 rounded-full font-label text-[11px] tabular-nums cursor-pointer transition-colors ${
                    deckTab === tab.key && !searchQuery
                      ? 'bg-cinema-red text-on-cinema-red'
                      : 'bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>

            {/* Status Filter + Bay Search */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'free', 'qr', 'occ'] as StatusFilter[]).map((sf) => (
                  <button
                    key={sf}
                    type="button"
                    onClick={() => setStatusFilter(sf)}
                    className={`px-2.5 py-1 rounded font-label text-[11px] cursor-pointer ${
                      statusFilter === sf
                        ? 'bg-metallic-gold text-on-metallic-gold'
                        : 'bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    {sf === 'all' ? 'All' : sf === 'free' ? 'Free' : sf === 'qr' ? 'QR Reserved' : 'Occupied'}
                  </button>
                ))}
                {activeTabInfo?.hasEv && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter(statusFilter === 'ev' ? 'all' : 'ev')}
                    className={`px-2.5 py-1 rounded font-label text-[11px] cursor-pointer ${
                      statusFilter === 'ev'
                        ? 'bg-success text-midnight-black'
                        : 'bg-dark-surface-container border border-dark-outline-variant text-success hover:border-success'
                    }`}
                  >
                    EV Only ({stats.evTotal})
                  </button>
                )}
              </div>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find bay (e.g. P-042, T-115)"
                className="w-48 rounded bg-dark-surface-container-high border border-dark-outline-variant text-body-sm text-dark-on-surface px-3 py-1 tabular-nums focus:outline-none focus:border-metallic-gold"
              />
            </div>

            {/* Scrollable High-Density Bay Grid */}
            <div className="max-h-[420px] overflow-y-auto pr-1 rounded bg-midnight-black border border-dark-outline-variant p-3">
              {filteredBays.length === 0 ? (
                <p className="py-10 text-center font-body text-body-sm text-dark-on-surface-variant">
                  No parking bays match your current filter.
                </p>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-8 md:grid-cols-10 gap-1.5">
                  {filteredBays.map((bay) => {
                    const style =
                      bay.status === 'free'
                        ? 'bg-dark-surface-container-high border border-success/80 text-success'
                        : bay.status === 'qr'
                          ? 'bg-metallic-gold text-on-metallic-gold'
                          : 'bg-cinema-red text-on-cinema-red';
                    const suffix = bay.status === 'free' ? 'F' : bay.status === 'qr' ? 'QR' : 'OCC';
                    return (
                      <button
                        key={bay.id}
                        type="button"
                        onClick={() => onToggleBay(bay.id)}
                        title={`${bay.id} · Deck ${bay.deck || 'B1'}${bay.ev ? ' · EV Charger' : ''} · ${bay.status.toUpperCase()}`}
                        className={`px-1 py-2 rounded font-label text-[10px] leading-tight tabular-nums cursor-pointer transition-transform active:scale-95 flex flex-col items-center justify-center ${style}`}
                      >
                        <span className="font-semibold flex items-center gap-0.5">
                          {bay.id}
                          {bay.ev && <span className="text-[8px]">⚡</span>}
                        </span>
                        <span className="opacity-85 text-[9px]">{suffix}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 flex-wrap font-label text-label-sm">
              <div className="flex items-center gap-4 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-dark-on-surface">
                  <span className="w-2.5 h-2.5 rounded-sm bg-success" />
                  Available (F)
                </span>
                <span className="inline-flex items-center gap-1.5 text-dark-on-surface">
                  <span className="w-2.5 h-2.5 rounded-sm bg-metallic-gold" />
                  QR Reserved
                </span>
                <span className="inline-flex items-center gap-1.5 text-dark-on-surface">
                  <span className="w-2.5 h-2.5 rounded-sm bg-cinema-red" />
                  Occupied
                </span>
                <span className="inline-flex items-center gap-1 text-dark-on-surface-variant">
                  ⚡ EV Charger
                </span>
              </div>
              <span className="text-dark-on-surface-variant tabular-nums">
                Showing {filteredBays.length} bays
              </span>
            </div>
          </section>

          {/* Gate Checkpoint & Scoped Logs */}
          <aside className="lg:col-span-4 flex flex-col gap-5">
            <section className="rounded-lg bg-dark-surface-container-low border border-metallic-gold/60 p-5 flex flex-col gap-3">
              <h2 className="font-headline text-title-lg text-dark-on-surface">
                ENTRY / EXIT QR CHECKPOINT
              </h2>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCheckIn()}
                  className="flex-1 min-w-0 rounded bg-dark-surface-container-high border border-dark-outline-variant text-body-sm text-dark-on-surface px-3 py-2 tabular-nums focus:outline-none focus:border-metallic-gold"
                />
                <button
                  type="button"
                  onClick={handleCheckIn}
                  className="shrink-0 px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg cursor-pointer"
                >
                  Check In
                </button>
              </div>
              <p className="font-body text-body-sm text-success">{statusMsg}</p>
            </section>

            <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-5 flex flex-col gap-3">
              <h2 className="font-headline text-title-lg text-dark-on-surface">
                RECENT GATE LOGS
              </h2>
              <div className="flex flex-col gap-2.5">
                {gateLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded bg-dark-surface-container-high flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-dark-on-surface tabular-nums truncate">
                        {log.plate.startsWith('OVF-')
                          ? log.plate
                          : `TOKEN ••••${log.plate.replace(/[^A-Z0-9]/gi, '').slice(-3)}`}{' '}
                        ({log.vehicleType})
                      </p>
                      <p className="font-body text-body-sm text-dark-on-surface-variant truncate">
                        {log.detail}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-label text-label-sm tabular-nums ${
                        log.direction === 'IN' ? 'text-success' : 'text-metallic-gold'
                      }`}
                    >
                      {log.direction} · {log.time}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
};
