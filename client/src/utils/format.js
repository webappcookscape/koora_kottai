import {
  Waves,
  Home,
  Trees,
  Droplets,
  Armchair,
  Lamp,
  Car,
  Sparkles,
  Sun,
  Moon,
  Leaf,
  Coffee,
  Wifi,
  Shield,
  Utensils,
  Flame,
  Music,
  Heart,
} from 'lucide-react';

const ICON_MAP = {
  Waves,
  Home,
  Trees,
  Droplets,
  Armchair,
  Lamp,
  Car,
  Sparkles,
  Sun,
  Moon,
  Leaf,
  Coffee,
  Wifi,
  Shield,
  Utensils,
  Flame,
  Music,
  Heart,
};

export function getFacilityIcon(name) {
  return ICON_MAP[name] || Sparkles;
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatReadableDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime12(time24) {
  if (!time24) return '';
  const [h, m] = String(time24).split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export const SLOT_STATUS_META = {
  AVAILABLE: {
    label: 'Available',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
    calendarCell: 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100',
  },
  BOOKED: {
    label: 'Fully Booked',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    dot: 'bg-rose-500',
    calendarCell: 'bg-rose-50 text-rose-900 border-rose-200',
  },
  TEMPORARILY_RESERVED: {
    label: 'Temp. Reserved',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    calendarCell: 'bg-amber-50 text-amber-900 border-amber-200',
  },
  CLOSED: {
    label: 'Closed',
    badge: 'bg-stone-200 text-stone-700 border-stone-300',
    dot: 'bg-stone-500',
    calendarCell: 'bg-stone-100 text-stone-500 border-stone-200',
  },
  MAINTENANCE: {
    label: 'Maintenance',
    badge: 'bg-sky-100 text-sky-800 border-sky-200',
    dot: 'bg-sky-500',
    calendarCell: 'bg-sky-50 text-sky-900 border-sky-200',
  },
};

export const BOOKING_STATUS_BADGE = {
  PENDING_PAYMENT: 'bg-amber-100 text-amber-800',
  PENDING_CONFIRMATION: 'bg-sky-100 text-sky-800',
  CONFIRMED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-rose-100 text-rose-800',
  CANCELLED: 'bg-stone-200 text-stone-700',
  COMPLETED: 'bg-forest/15 text-forest',
  EXPIRED: 'bg-stone-100 text-stone-500',
};

export const PAYMENT_STATUS_BADGE = {
  PENDING: 'bg-amber-100 text-amber-800',
  SUCCESSFUL: 'bg-emerald-100 text-emerald-800',
  FAILED: 'bg-rose-100 text-rose-800',
  REFUNDED: 'bg-purple-100 text-purple-800',
  CANCELLED: 'bg-stone-200 text-stone-700',
};

export const BOOKING_MODEL_LABEL = {
  TIME_SLOT: 'Morning Photoshoot',
  FULL_DAY: 'Full Day',
  OVERNIGHT: 'Overnight Stay',
};
