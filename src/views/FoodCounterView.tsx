import React, { useMemo, useState } from 'react';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { FOOD_CATEGORIES } from '../data/foodMenuData';
import { formatMoney, getTheatresForCity } from '../data/mockData';
import type { FoodMenuCategory, FoodOrder, MenuInventoryItem, Theatre, ViewId } from '../types';

interface FoodCounterViewProps {
  currentCity: string;
  selectedTheatre: Theatre;
  inventory: MenuInventoryItem[];
  recentOrders: FoodOrder[];
  onSelectTheatre: (theatreId: string) => void;
  onPlaceOrder: (order: {
    theatreName: string;
    audi: string;
    seats: string;
    pickupMode: 'counter' | 'interval' | 'seat';
    pickupTime: string;
    note: string;
    items: { id: string; name: string; qty: number; price: number }[];
    totalAmount: number;
  }) => FoodOrder;
  onNavigate: (view: ViewId) => void;
}

type DietFilter = 'all' | 'veg' | 'nonveg' | 'bestseller';
type PickupMode = 'counter' | 'interval' | 'seat';

const SEAT_DELIVERY_FEE = 20;

export const FoodCounterView: React.FC<FoodCounterViewProps> = ({
  currentCity,
  selectedTheatre,
  inventory,
  recentOrders,
  onSelectTheatre,
  onPlaceOrder,
  onNavigate,
}) => {
  const cityTheatres = useMemo(() => getTheatresForCity(currentCity), [currentCity]);

  const [category, setCategory] = useState<'all' | FoodMenuCategory>('all');
  const [dietFilter, setDietFilter] = useState<DietFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [pickupMode, setPickupMode] = useState<PickupMode>('counter');
  const [audiInput, setAudiInput] = useState('Audi 1');
  const [seatInput, setSeatInput] = useState('');
  const [kitchenNote, setKitchenNote] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<FoodOrder | null>(null);
  const [mobileTrayOpen, setMobileTrayOpen] = useState(false);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inventory.filter((item) => {
      const cat = item.category || 'snacks';
      if (category !== 'all' && cat !== category) return false;
      if (dietFilter === 'veg' && item.veg === false) return false;
      if (dietFilter === 'nonveg' && item.veg !== false) return false;
      if (dietFilter === 'bestseller' && !item.bestseller) return false;
      if (q) {
        const hay = `${item.name} ${item.description || ''} ${item.sizeLabel || ''} ${cat}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [inventory, category, dietFilter, searchQuery]);

  const cartEntries = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = inventory.find((m) => m.id === id);
        return item ? { item, qty } : null;
      })
      .filter((x): x is { item: MenuInventoryItem; qty: number } => Boolean(x));
  }, [cart, inventory]);

  const totalItems = cartEntries.reduce((sum, entry) => sum + entry.qty, 0);
  const subtotal = cartEntries.reduce((sum, entry) => sum + entry.item.price * entry.qty, 0);
  const deliveryFee = pickupMode === 'seat' && totalItems > 0 ? SEAT_DELIVERY_FEE : 0;
  const gst = totalItems > 0 ? Math.round((subtotal + deliveryFee) * 0.05) : 0;
  const grandTotal = subtotal + deliveryFee + gst;

  const updateQty = (itemId: string, delta: number) => {
    setConfirmedOrder(null);
    setCart((prev) => {
      const next = Math.max(0, Math.min(12, (prev[itemId] || 0) + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: next };
    });
  };

  const handleCheckout = () => {
    if (cartEntries.length === 0) return;
    const pickupLabel =
      pickupMode === 'counter'
        ? 'Express Pickup · Now'
        : pickupMode === 'interval'
          ? 'Interval Pickup'
          : 'In-Seat Delivery';
    const order = onPlaceOrder({
      theatreName: selectedTheatre.shortName,
      audi: audiInput.trim() || 'Audi 1',
      seats: seatInput.trim() ? `Seats ${seatInput.trim().toUpperCase()}` : 'Walk-in Counter',
      pickupMode,
      pickupTime: pickupLabel,
      note: kitchenNote.trim(),
      items: cartEntries.map(({ item, qty }) => ({
        id: item.id,
        name: item.name,
        qty,
        price: item.price,
      })),
      totalAmount: grandTotal,
    });
    setConfirmedOrder(order);
    setCart({});
    setKitchenNote('');
    setMobileTrayOpen(false);
  };

  const activeQueueCount = recentOrders.filter((o) => o.status !== 'handed_over').length;

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5 animate-view-in">
      {/* Top Counter Hero Strip */}
      <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex flex-col gap-2 max-w-2xl">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-dark-surface-container-high border border-metallic-gold text-metallic-gold font-label text-label-sm">
              <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                fastfood
              </span>
              FOOD COUNTER &amp; MENU
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-success/15 border border-success/50 text-success font-label text-label-sm">
              ZERO CONVENIENCE FEE
            </span>
          </div>
          <h1 className="font-headline text-display-sm md:text-headline-lg text-dark-on-surface tracking-wide">
            {selectedTheatre.name} — Gourmet Counter
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            Skip the interval rush in {currentCity}. Pre-order fresh popcorn, hot snacks, and chilled drinks at realistic everyday cinema prices. Pick up via QR token or request seat drop.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
          <div className="flex items-center gap-2 bg-dark-surface-container-high border border-dark-outline-variant rounded px-3 py-2">
            <span className="material-symbols-outlined text-metallic-gold text-title-md" aria-hidden="true">
              location_on
            </span>
            <label htmlFor="counter-theatre-select" className="sr-only">
              Select theatre food counter
            </label>
            <select
              id="counter-theatre-select"
              value={selectedTheatre.id}
              onChange={(e) => onSelectTheatre(e.target.value)}
              className="bg-transparent text-dark-on-surface font-label text-label-lg focus:outline-none cursor-pointer pr-1"
            >
              {cityTheatres.map((t) => (
                <option key={t.id} value={t.id} className="bg-midnight-black text-dark-on-surface">
                  {t.shortName} ({t.distanceKm} km)
                </option>
              ))}
            </select>
          </div>
          <div className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded border border-success/50 bg-success/10 text-success font-label text-label-sm whitespace-nowrap tabular-nums">
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              qr_code_2
            </span>
            {activeQueueCount} Live Pickup Tokens
          </div>
        </div>
      </section>

      {/* Pickup Mode & Quick Stats Bar */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {(
          [
            {
              id: 'counter',
              icon: 'bolt',
              title: 'Counter Express Pickup',
              desc: 'Collect right away at Counter B with QR token',
              badge: 'FREE · 3–5 min',
            },
            {
              id: 'interval',
              icon: 'schedule',
              title: 'Interval Pre-Order',
              desc: 'Freshly prepared right before the break starts',
              badge: 'FREE · No Queue',
            },
            {
              id: 'seat',
              icon: 'event_seat',
              title: 'In-Seat Delivery',
              desc: 'Delivered directly to your auditorium seat row',
              badge: `+${formatMoney(SEAT_DELIVERY_FEE, currentCity)}`,
            },
          ] as const
        ).map((mode) => {
          const active = pickupMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => setPickupMode(mode.id)}
              className={`rounded-md border p-4 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                active
                  ? 'bg-dark-surface-container-high border-metallic-gold'
                  : 'bg-dark-surface-container-low border-dark-outline-variant hover:border-metallic-gold/50'
              }`}
            >
              <span
                className={`w-9 h-9 rounded flex items-center justify-center shrink-0 ${
                  active ? 'bg-cinema-red text-on-cinema-red' : 'bg-dark-surface-container-highest text-metallic-gold'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {mode.icon}
                </span>
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-title text-title-sm text-dark-on-surface">{mode.title}</span>
                  <span className="font-label text-[11px] text-metallic-gold whitespace-nowrap">
                    {mode.badge}
                  </span>
                </div>
                <p className="font-body text-body-sm text-dark-on-surface-variant mt-0.5">
                  {mode.desc}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Main Content Grid: Menu + Sticky Tray */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Search, Filters & Menu Cards */}
        <section className="lg:col-span-8 flex flex-col gap-5">
          {/* Search & Dietary Controls */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <span
                className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-dark-on-surface-variant text-title-md"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search popcorn, samosa, nachos, combos, chai..."
                className="w-full rounded bg-dark-surface-container-high border border-dark-outline-variant pl-10 pr-9 py-2.5 text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant focus:outline-none focus:border-metallic-gold"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-dark-on-surface-variant hover:text-dark-on-surface cursor-pointer"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    close
                  </span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  ['all', 'All'],
                  ['veg', 'Veg'],
                  ['nonveg', 'Non-Veg'],
                  ['bestseller', 'Bestsellers'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDietFilter(id)}
                  className={`px-3 py-1.5 rounded-full font-label text-label-sm cursor-pointer transition-colors ${
                    dietFilter === id
                      ? 'bg-cinema-red text-on-cinema-red'
                      : 'bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {FOOD_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              const count =
                cat.id === 'all'
                  ? inventory.length
                  : inventory.filter((i) => (i.category || 'snacks') === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded font-label text-label-sm border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-dark-surface-container-high border-metallic-gold text-metallic-gold'
                      : 'bg-dark-surface-container-low border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    {cat.icon}
                  </span>
                  {cat.label}
                  <span className="opacity-70 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Menu Grid */}
          {filteredMenu.length === 0 ? (
            <div className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-10 text-center flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-headline-lg text-dark-on-surface-variant" aria-hidden="true">
                no_meals
              </span>
              <p className="font-body text-body-md text-dark-on-surface-variant">
                No menu items match your current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory('all');
                  setDietFilter('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded bg-cinema-red text-on-cinema-red font-label text-label-sm cursor-pointer"
              >
                Reset Menu Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredMenu.map((item) => {
                const qty = cart[item.id] || 0;
                const soldOut = item.status === 'sold_out';
                const lowStock = item.status === 'low_stock';
                const isVeg = item.veg !== false;

                return (
                  <article
                    key={item.id}
                    className={`rounded-lg border p-4 flex flex-col justify-between gap-3 transition-colors ${
                      soldOut
                        ? 'bg-dark-surface-container-low/60 border-dark-outline-variant/60 opacity-65'
                        : qty > 0
                          ? 'bg-dark-surface-container-high border-metallic-gold'
                          : 'bg-dark-surface-container-low border-dark-outline-variant hover:border-metallic-gold/60'
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Veg / Non-Veg Symbol */}
                          <span
                            title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                            className={`w-4 h-4 rounded-[3px] border flex items-center justify-center shrink-0 ${
                              isVeg ? 'border-success' : 'border-cinema-red'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${isVeg ? 'bg-success' : 'bg-cinema-red'}`}
                            />
                          </span>
                          {item.bestseller && (
                            <span className="px-2 py-0.5 rounded bg-metallic-gold/15 border border-metallic-gold/50 text-metallic-gold font-label text-[10px] tracking-wide">
                              BESTSELLER
                            </span>
                          )}
                          {lowStock && (
                            <span className="px-2 py-0.5 rounded bg-warning/15 border border-warning/50 text-warning font-label text-[10px]">
                              FEW LEFT
                            </span>
                          )}
                          {soldOut && (
                            <span className="px-2 py-0.5 rounded bg-cinema-red/20 border border-cinema-red/60 text-cinema-red font-label text-[10px]">
                              SOLD OUT
                            </span>
                          )}
                        </div>
                        {item.prepMins && (
                          <span className="font-label text-[11px] text-dark-on-surface-variant whitespace-nowrap tabular-nums">
                            ~{item.prepMins} min
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="font-title text-title-md text-dark-on-surface leading-snug">
                          {item.name}
                        </h3>
                        {item.sizeLabel && (
                          <p className="font-label text-[11px] text-metallic-gold/90 mt-0.5">
                            {item.sizeLabel}
                          </p>
                        )}
                        {item.description && (
                          <p className="font-body text-body-sm text-dark-on-surface-variant mt-1">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-dark-outline-variant/60">
                      <div className="flex flex-col">
                        <span className="font-headline text-title-lg text-dark-on-surface tabular-nums leading-none">
                          {formatMoney(item.price, currentCity)}
                        </span>
                        <span className="font-body text-[11px] text-dark-on-surface-variant tabular-nums mt-0.5">
                          {soldOut ? 'Out of stock' : `${item.portionsLeft} left`}
                        </span>
                      </div>

                      {soldOut ? (
                        <span className="px-3 py-1.5 rounded bg-dark-surface-container-highest text-dark-on-surface-variant font-label text-label-sm">
                          Unavailable
                        </span>
                      ) : qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, 1)}
                          className="inline-flex items-center gap-1 px-4 py-1.5 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-sm cursor-pointer transition-colors"
                        >
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            add
                          </span>
                          Add
                        </button>
                      ) : (
                        <div className="inline-flex items-center rounded bg-midnight-black border border-metallic-gold overflow-hidden">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, -1)}
                            aria-label={`Remove one ${item.name}`}
                            className="w-8 h-8 flex items-center justify-center text-metallic-gold hover:bg-dark-surface-container-high cursor-pointer"
                          >
                            −
                          </button>
                          <span className="w-8 text-center font-label text-label-lg text-dark-on-surface tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, 1)}
                            aria-label={`Add one more ${item.name}`}
                            className="w-8 h-8 flex items-center justify-center text-metallic-gold hover:bg-dark-surface-container-high cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Sticky Order Tray / Instant Confirmation */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 flex flex-col gap-4">
          {confirmedOrder ? (
            <section className="rounded-lg bg-dark-surface-container-low border border-success p-6 flex flex-col items-center text-center gap-4">
              <span className="w-12 h-12 rounded-full bg-success/20 text-success flex items-center justify-center">
                <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                  check_circle
                </span>
              </span>
              <div>
                <h2 className="font-headline text-title-lg text-dark-on-surface">
                  ORDER SENT TO KITCHEN
                </h2>
                <p className="font-body text-body-sm text-dark-on-surface-variant mt-1">
                  Show this token at Counter B · {selectedTheatre.shortName}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-white inline-block">
                <QrCodeSvg value={confirmedOrder.token} className="w-36 h-36" ariaLabel={`Pickup QR for ${confirmedOrder.token}`} />
              </div>

              <div className="w-full rounded bg-dark-surface-container-high border border-metallic-gold/50 p-3 flex flex-col gap-1 text-left">
                <div className="flex justify-between items-center">
                  <span className="font-label text-label-sm text-dark-on-surface-variant">TOKEN</span>
                  <span className="font-headline text-title-md text-metallic-gold tabular-nums">
                    {confirmedOrder.token}
                  </span>
                </div>
                <div className="flex justify-between items-center text-body-sm text-dark-on-surface-variant">
                  <span>{confirmedOrder.pickupTime}</span>
                  <span>
                    {confirmedOrder.audi} · {confirmedOrder.seats}
                  </span>
                </div>
                <div className="border-t border-dark-outline-variant my-1.5" />
                {confirmedOrder.items.map((it) => (
                  <div key={it.name} className="flex justify-between text-body-sm text-dark-on-surface">
                    <span>{it.name}</span>
                    <span className="text-metallic-gold font-label text-[11px]">{it.note}</span>
                  </div>
                ))}
                {confirmedOrder.totalAmount !== undefined && (
                  <div className="flex justify-between font-title text-title-sm text-dark-on-surface border-t border-dark-outline-variant pt-1.5 mt-1">
                    <span>Total Payable</span>
                    <span className="tabular-nums">
                      {formatMoney(confirmedOrder.totalAmount, currentCity)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col w-full gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('pass')}
                  className="w-full py-2.5 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg cursor-pointer hover:bg-light-primary"
                >
                  Open My Digital Pass
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmedOrder(null)}
                  className="w-full py-2 rounded border border-dark-outline-variant text-dark-on-surface font-label text-label-sm cursor-pointer hover:border-metallic-gold"
                >
                  Place Another Food Order
                </button>
              </div>
            </section>
          ) : (
            <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-dark-outline-variant pb-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-metallic-gold text-title-md" aria-hidden="true">
                    shopping_bag
                  </span>
                  <h2 className="font-headline text-title-lg text-dark-on-surface">YOUR TRAY</h2>
                </div>
                {totalItems > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart({})}
                    className="font-label text-label-sm text-dark-on-surface-variant hover:text-cinema-red cursor-pointer"
                  >
                    Clear ({totalItems})
                  </button>
                )}
              </div>

              {cartEntries.length === 0 ? (
                <div className="py-8 text-center flex flex-col items-center gap-2 text-dark-on-surface-variant">
                  <span className="material-symbols-outlined text-headline-md opacity-60" aria-hidden="true">
                    fastfood
                  </span>
                  <p className="font-body text-body-sm">
                    Your food tray is empty. Tap <strong>Add</strong> on any snack, combo, or drink from the menu.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-2.5 max-h-[280px] overflow-y-auto pr-1">
                    {cartEntries.map(({ item, qty }) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded bg-dark-surface-container-high"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-title text-body-md text-dark-on-surface truncate">
                            {item.name}
                          </p>
                          <p className="font-body text-[11px] text-dark-on-surface-variant tabular-nums">
                            {formatMoney(item.price, currentCity)} × {qty}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="inline-flex items-center rounded bg-midnight-black border border-dark-outline-variant">
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, -1)}
                              className="w-6 h-6 text-metallic-gold hover:bg-dark-surface-container-highest cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-5 text-center font-label text-[11px] text-dark-on-surface tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, 1)}
                              className="w-6 h-6 text-metallic-gold hover:bg-dark-surface-container-highest cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                          <span className="font-title text-body-sm text-dark-on-surface tabular-nums w-12 text-right">
                            {formatMoney(item.price * qty, currentCity)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Optional Audi / Seat & Kitchen Note */}
                  <div className="flex flex-col gap-2 pt-2 border-t border-dark-outline-variant/60">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="fc-audi" className="font-label text-[11px] text-dark-on-surface-variant">
                          AUDI
                        </label>
                        <select
                          id="fc-audi"
                          value={audiInput}
                          onChange={(e) => setAudiInput(e.target.value)}
                          className="w-full mt-1 rounded bg-dark-surface-container-high border border-dark-outline-variant px-2.5 py-1.5 text-body-sm text-dark-on-surface focus:outline-none focus:border-metallic-gold"
                        >
                          <option value="Audi 1">Audi 1</option>
                          <option value="Audi 2">Audi 2</option>
                          <option value="Audi 3">Audi 3</option>
                          <option value="Audi 4">Audi 4</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="fc-seat" className="font-label text-[11px] text-dark-on-surface-variant">
                          SEAT {pickupMode === 'seat' ? '(REQ)' : '(OPT)'}
                        </label>
                        <input
                          id="fc-seat"
                          type="text"
                          value={seatInput}
                          onChange={(e) => setSeatInput(e.target.value)}
                          placeholder="e.g. G8, G9"
                          className="w-full mt-1 rounded bg-dark-surface-container-high border border-dark-outline-variant px-2.5 py-1.5 text-body-sm text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-metallic-gold"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="fc-note" className="font-label text-[11px] text-dark-on-surface-variant">
                        KITCHEN NOTE
                      </label>
                      <input
                        id="fc-note"
                        type="text"
                        value={kitchenNote}
                        onChange={(e) => setKitchenNote(e.target.value)}
                        placeholder="Extra butter, less ice, no onions..."
                        className="w-full mt-1 rounded bg-dark-surface-container-high border border-dark-outline-variant px-2.5 py-1.5 text-body-sm text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-metallic-gold"
                      />
                    </div>
                  </div>

                  {/* Bill Breakdown */}
                  <div className="flex flex-col gap-1.5 pt-2 border-t border-dark-outline-variant text-body-sm">
                    <div className="flex justify-between text-dark-on-surface-variant">
                      <span>Item Subtotal</span>
                      <span className="tabular-nums">{formatMoney(subtotal, currentCity)}</span>
                    </div>
                    {deliveryFee > 0 && (
                      <div className="flex justify-between text-dark-on-surface-variant">
                        <span>In-Seat Delivery</span>
                        <span className="tabular-nums">{formatMoney(deliveryFee, currentCity)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-dark-on-surface-variant">
                      <span>Taxes (GST 5%)</span>
                      <span className="tabular-nums">{formatMoney(gst, currentCity)}</span>
                    </div>
                    <div className="flex justify-between text-dark-on-surface font-headline text-title-md pt-2 border-t border-dark-outline-variant/60">
                      <span>TOTAL PAYABLE</span>
                      <span className="text-metallic-gold tabular-nums">
                        {formatMoney(grandTotal, currentCity)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckout}
                    className="w-full py-3 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-lg transition-colors cursor-pointer"
                  >
                    Place Food Order · {formatMoney(grandTotal, currentCity)}
                  </button>
                </>
              )}
            </section>
          )}

          {/* Counter Hours & Info */}
          <section className="rounded-lg bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-2 text-body-sm text-dark-on-surface-variant">
            <div className="flex items-center gap-2 text-dark-on-surface font-title text-title-sm">
              <span className="material-symbols-outlined text-metallic-gold text-body-md" aria-hidden="true">
                verified
              </span>
              {selectedTheatre.foodLabel}
            </div>
            <p>
              Freshly prepared concessions open 9:30 AM – 11:45 PM daily. Stock updates live with the counter kitchen.
            </p>
          </section>
        </aside>
      </div>

      {/* Compact Mobile Bottom Tray Trigger */}
      {totalItems > 0 && !confirmedOrder && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 p-3 bg-midnight-black/95 border-t border-metallic-gold backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-label text-label-sm text-metallic-gold tabular-nums">
                {totalItems} {totalItems === 1 ? 'ITEM' : 'ITEMS'} IN TRAY
              </p>
              <p className="font-headline text-title-lg text-dark-on-surface tabular-nums leading-none">
                {formatMoney(grandTotal, currentCity)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileTrayOpen(!mobileTrayOpen);
                window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
              }}
              className="px-5 py-2.5 rounded bg-cinema-red text-on-cinema-red font-label text-label-lg cursor-pointer"
            >
              Review &amp; Order
            </button>
          </div>
        </div>
      )}
    </main>
  );
};
