import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Users, Clock, Search, ChevronDown } from 'lucide-react';
import { useResort } from '../context/ResortContext';
import { getTodayISO, BOOKING_MODEL_LABEL } from '../utils/format';

export default function BookingSearchWidget({ className = '' }) {
  const navigate = useNavigate();
  const { settings, slots } = useResort();
  const [date, setDate] = useState(getTodayISO());
  const [checkOutDate, setCheckOutDate] = useState('');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [selectedModel, setSelectedModel] = useState('');
  const [showGuests, setShowGuests] = useState(false);

  const models = [];
  if (settings?.enableTimeSlotBooking !== false) models.push('TIME_SLOT');
  if (settings?.enableFullDayBooking !== false) models.push('FULL_DAY');
  if (settings?.enableOvernightBooking !== false) models.push('OVERNIGHT');

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams({
      date,
      adults: String(adults),
      children: String(children),
    });
    if (selectedModel) params.set('model', selectedModel);
    if (selectedModel === 'OVERNIGHT' && checkOutDate) params.set('checkOut', checkOutDate);
    navigate(`/availability?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSearch}
      className={`bg-white rounded-2xl shadow-soft border border-beige p-4 sm:p-5 ${className}`}
    >
      {/* Model tabs inspired by travel booking portals */}
      {models.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-4 pb-3 border-b border-beige/70">
          <button
            type="button"
            onClick={() => setSelectedModel('')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              selectedModel === ''
                ? 'bg-forest text-cream'
                : 'bg-cream text-ink/75 hover:bg-beige/70'
            }`}
          >
            All Experiences
          </button>
          {models.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setSelectedModel(m)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                selectedModel === m
                  ? 'bg-forest text-cream'
                  : 'bg-cream text-ink/75 hover:bg-beige/70'
              }`}
            >
              {BOOKING_MODEL_LABEL[m]}
            </button>
          ))}
          {settings?.isDemoPricing && (
            <span className="ml-auto text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-gold/20 text-earth-dark">
              Sample Demo Rates
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        {/* Check-in / Booking Date */}
        <div className={selectedModel === 'OVERNIGHT' ? 'md:col-span-3' : 'md:col-span-4'}>
          <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-earth mb-1.5">
            <Calendar className="w-3.5 h-3.5 text-gold-dark" />
            {selectedModel === 'OVERNIGHT' ? 'Check-in Date' : 'Booking Date'}
          </label>
          <input
            type="date"
            min={getTodayISO()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full h-12 px-3.5 rounded-xl bg-cream border border-beige-dark text-sm font-medium text-ink focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/15"
          />
        </div>

        {/* Optional Check-out Date for overnight */}
        {selectedModel === 'OVERNIGHT' && (
          <div className="md:col-span-3">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-earth mb-1.5">
              <Calendar className="w-3.5 h-3.5 text-gold-dark" />
              Check-out Date
            </label>
            <input
              type="date"
              min={date || getTodayISO()}
              value={checkOutDate}
              onChange={(e) => setCheckOutDate(e.target.value)}
              className="w-full h-12 px-3.5 rounded-xl bg-cream border border-beige-dark text-sm font-medium text-ink focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/15"
            />
          </div>
        )}

        {/* Guest Selector */}
        <div className={`relative ${selectedModel === 'OVERNIGHT' ? 'md:col-span-3' : 'md:col-span-4'}`}>
          <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-earth mb-1.5">
            <Users className="w-3.5 h-3.5 text-gold-dark" />
            Guests
          </label>
          <button
            type="button"
            onClick={() => setShowGuests((v) => !v)}
            className="w-full h-12 px-3.5 rounded-xl bg-cream border border-beige-dark text-sm font-medium text-ink flex items-center justify-between hover:border-forest transition-colors"
          >
            <span>
              {adults} Adult{adults !== 1 ? 's' : ''}
              {children > 0 ? `, ${children} Child${children !== 1 ? 'ren' : ''}` : ''}
            </span>
            <ChevronDown className="w-4 h-4 text-earth/70" />
          </button>

          {showGuests && (
            <div className="absolute left-0 right-0 mt-2 p-4 rounded-xl bg-white border border-beige shadow-xl z-30 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-ink">Adults</p>
                  <p className="text-[11px] text-ink/60">Ages 13+</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.max(1, a - 1))}
                    className="w-8 h-8 rounded-full border border-beige-dark text-forest font-bold hover:bg-cream"
                  >
                    −
                  </button>
                  <span className="w-5 text-center text-sm font-semibold">{adults}</span>
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.min(10 - children, a + 1))}
                    className="w-8 h-8 rounded-full border border-beige-dark text-forest font-bold hover:bg-cream"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-beige/60">
                <div>
                  <p className="text-sm font-semibold text-ink">Children</p>
                  <p className="text-[11px] text-ink/60">Ages 0–12</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.max(0, c - 1))}
                    className="w-8 h-8 rounded-full border border-beige-dark text-forest font-bold hover:bg-cream"
                  >
                    −
                  </button>
                  <span className="w-5 text-center text-sm font-semibold">{children}</span>
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.min(Math.max(0, 10 - adults), c + 1))}
                    className="w-8 h-8 rounded-full border border-beige-dark text-forest font-bold hover:bg-cream"
                  >
                    +
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuests(false)}
                className="w-full py-2 rounded-lg bg-forest text-cream text-xs font-semibold"
              >
                Done
              </button>
            </div>
          )}
        </div>

        {/* Slot Info Hint (when not overnight) */}
        {selectedModel !== 'OVERNIGHT' && (
          <div className="md:col-span-2">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-earth mb-1.5">
              <Clock className="w-3.5 h-3.5 text-gold-dark" />
              Slots
            </label>
            <div className="h-12 px-3 rounded-xl bg-cream/60 border border-beige flex items-center text-xs font-medium text-ink/75">
              {slots.length > 0 ? `${slots.length} Active Slots` : 'Live Check'}
            </div>
          </div>
        )}

        {/* Submit Button */}
        <div className={selectedModel === 'OVERNIGHT' ? 'md:col-span-3' : 'md:col-span-2'}>
          <button
            type="submit"
            className="w-full h-12 px-5 rounded-xl bg-forest hover:bg-forest-light text-cream font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <Search className="w-4 h-4 text-gold-light" />
            Search Availability
          </button>
        </div>
      </div>
    </form>
  );
}
