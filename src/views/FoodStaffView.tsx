import React, { useRef, useState } from 'react';
import { formatMoney } from '../data/mockData';
import type { FoodOrder, MenuInventoryItem, ViewId } from '../types';

interface FoodStaffViewProps {
  currentCity: string;
  theatreName?: string;
  counterName?: string;
  staffLoginId?: string;
  staffBadgeCode?: string;
  orders: FoodOrder[];
  inventory: MenuInventoryItem[];
  onAdvanceOrder: (orderId: string) => void;
  onToggleStock: (itemId: string) => void;
  onNavigate: (view: ViewId) => void;
}

export const FoodStaffView: React.FC<FoodStaffViewProps> = ({
  currentCity,
  theatreName,
  counterName,
  staffLoginId,
  staffBadgeCode,
  orders,
  inventory,
  onAdvanceOrder,
  onToggleStock,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<'all' | 'preparing' | 'ready'>('all');
  const [tokenInput, setTokenInput] = useState('FH-89418-FOOD-B');
  const [verifyMsg, setVerifyMsg] = useState('Ready to verify Counter B express pickup tokens.');
  const inputRef = useRef<HTMLInputElement>(null);

  const visibleOrders = orders.filter((o) => {
    if (filter === 'all') return o.status !== 'handed_over';
    return o.status === filter;
  });

  const preparingCount = orders.filter((o) => o.status === 'preparing').length;
  const readyCount = orders.filter((o) => o.status === 'ready').length;
  const lowStockCount = inventory.filter((i) => i.status !== 'in_stock').length;

  const handleVerifyToken = () => {
    const clean = tokenInput.trim() || 'Token';
    const match = orders.find((o) => o.token.replace('#', '').toLowerCase() === clean.replace('#', '').toLowerCase());
    if (match && match.status !== 'handed_over') {
      onAdvanceOrder(match.id);
      setVerifyMsg(`Verified ${clean} — Order updated at Counter B.`);
    } else {
      setVerifyMsg(`Verified ${clean} — Released at Counter B.`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col animate-view-in">
      <header className="sticky top-0 z-30 bg-midnight-black border-b border-dark-outline-variant">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-9 h-9 rounded bg-cinema-red flex items-center justify-center text-on-cinema-red">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  fastfood
                </span>
              </span>
              <div className="flex flex-col">
                <span className="font-headline text-title-lg text-dark-on-surface tracking-widest leading-none">
                  {(theatreName || 'FULL HOUSE').toUpperCase()} KITCHEN
                </span>
                <span className="font-label text-[11px] text-metallic-gold mt-0.5">
                  {currentCity.toUpperCase()} · {(counterName || 'EXPRESS COUNTER').toUpperCase()} · {staffLoginId || 'FOOD STAFF'}
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-dark-surface-container-high border border-metallic-gold text-metallic-gold font-label text-label-sm tabular-nums">
              {staffBadgeCode || 'ROLE: FOOD_STAFF'}
            </span>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span className="px-2.5 py-1 rounded bg-dark-surface-container-high border border-success/50 text-success font-label text-[10px]">
              ANONYMOUS TOKENS ONLY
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
              onClick={() => inputRef.current?.focus()}
              className="px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg hover:bg-light-primary cursor-pointer"
            >
              Scan Pickup QR
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              ORDERS IN PREP
            </span>
            <span className="font-headline text-headline-md text-warning tabular-nums">
              {preparingCount} Active
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
              Avg Prep Time: 4m 10s
            </span>
          </article>
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              READY AT COUNTER B
            </span>
            <span className="font-headline text-headline-md text-success tabular-nums">
              {readyCount} Orders
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Awaiting QR Handover
            </span>
          </article>
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              AUTO-FIRE QUEUE (7:30 SHOW)
            </span>
            <span className="font-headline text-headline-md text-metallic-gold tabular-nums">
              28 Scheduled
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Fires 25 mins pre-showtime
            </span>
          </article>
          <article className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              MENU INVENTORY ALERTS
            </span>
            <span className="font-headline text-headline-md text-dark-on-surface tabular-nums">
              {lowStockCount} Low Stock
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              {(() => {
                const alertItem = inventory.find((i) => i.status === 'sold_out') || inventory.find((i) => i.status === 'low_stock');
                if (!alertItem) return 'All menu items stocked';
                return alertItem.status === 'sold_out'
                  ? `${alertItem.name} (Sold out)`
                  : `${alertItem.name} (${alertItem.portionsLeft} left)`;
              })()}
            </span>
          </article>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h1 className="font-headline text-title-lg text-dark-on-surface">
                LIVE ORDER &amp; PICKUP QUEUE
              </h1>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    ['all', `All (${orders.filter((o) => o.status !== 'handed_over').length})`],
                    ['preparing', `Preparing (${preparingCount})`],
                    ['ready', `Ready (${readyCount})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`px-3 py-1 rounded-full font-label text-label-sm cursor-pointer ${
                      filter === key
                        ? 'bg-cinema-red text-on-cinema-red'
                        : 'bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {visibleOrders.map((order) => (
                <article
                  key={order.id}
                  className={`rounded-lg bg-dark-surface-container-low border p-4 flex flex-col gap-3 ${
                    order.status === 'preparing' ? 'border-metallic-gold' : 'border-dark-outline-variant'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-title text-title-md text-dark-on-surface tabular-nums">
                          {order.token}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                            order.status === 'ready'
                              ? 'bg-success text-on-success'
                              : 'bg-warning text-on-warning'
                          }`}
                        >
                          {order.status === 'ready' ? 'READY FOR QR' : 'PREPARING'}
                        </span>
                      </div>
                      <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
                        {order.audi} · Anonymous Pickup · {order.pickupTime}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAdvanceOrder(order.id)}
                      className={`px-4 py-1.5 rounded font-label text-label-sm cursor-pointer ${
                        order.status === 'preparing'
                          ? 'bg-cinema-red text-on-cinema-red'
                          : 'border border-metallic-gold text-metallic-gold hover:bg-dark-surface-container-high'
                      }`}
                    >
                      {order.status === 'preparing' ? 'Mark Ready' : 'Verify & Handover'}
                    </button>
                  </div>
                  <ul className="flex flex-col gap-1 text-body-md text-dark-on-surface border-t border-dark-outline-variant pt-2.5">
                    {order.items.map((it) => (
                      <li key={it.name} className="flex justify-between gap-2">
                        <span>{it.name}</span>
                        <span
                          className={`font-label text-label-sm ${
                            it.noteTone === 'gold' ? 'text-metallic-gold' : 'text-dark-on-surface-variant'
                          }`}
                        >
                          {it.note}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
              {visibleOrders.length === 0 && (
                <div className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-8 text-center text-body-md text-dark-on-surface-variant">
                  All orders in this queue have been handed over.
                </div>
              )}
            </div>
          </section>

          <aside className="lg:col-span-5 flex flex-col gap-6">
            <section className="rounded-lg bg-dark-surface-container-low border border-metallic-gold/60 p-6 flex flex-col gap-4">
              <h2 className="font-headline text-title-lg text-dark-on-surface">
                QR PICKUP VERIFICATION
              </h2>
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                Scan customer pass or enter Food Token ID to release order at Counter B.
              </p>
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleVerifyToken()}
                  className="flex-1 rounded bg-dark-surface-container-high border border-dark-outline-variant text-body-md text-dark-on-surface px-4 py-2 tabular-nums focus:outline-none focus:border-metallic-gold"
                />
                <button
                  type="button"
                  onClick={handleVerifyToken}
                  className="px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg cursor-pointer"
                >
                  Verify
                </button>
              </div>
              <p className="font-body text-body-sm text-success">{verifyMsg}</p>
            </section>

            <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-title-lg text-dark-on-surface">
                  THEATRE MENU INVENTORY
                </h2>
                <span className="font-label text-label-sm text-metallic-gold tabular-nums">
                  {inventory.length} ITEMS
                </span>
              </div>
              <div className="flex flex-col gap-2.5 max-h-[460px] overflow-y-auto pr-1">
                {inventory.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded bg-dark-surface-container-high flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-dark-on-surface truncate">{item.name}</p>
                      <p className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
                        {formatMoney(item.price, currentCity)} · {item.portionsLeft} portions left
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleStock(item.id)}
                      className={`shrink-0 px-3 py-1 rounded font-label text-label-sm cursor-pointer ${
                        item.status === 'in_stock'
                          ? 'bg-success text-on-success'
                          : item.status === 'low_stock'
                            ? 'bg-warning text-on-warning'
                            : 'bg-cinema-red text-on-cinema-red'
                      }`}
                    >
                      {item.status === 'in_stock'
                        ? 'IN STOCK'
                        : item.status === 'low_stock'
                          ? 'LOW STOCK'
                          : 'SOLD OUT'}
                    </button>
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
