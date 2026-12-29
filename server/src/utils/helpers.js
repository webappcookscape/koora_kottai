const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
const config = require('../config/env');

dayjs.extend(utc);
dayjs.extend(timezone);

const TZ = config.timezone || 'Asia/Kolkata';

function parseDateOnly(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr).trim())) {
    return null;
  }
  const [y, m, d] = String(dateStr).trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

function formatDateOnly(dateObj) {
  if (!dateObj) return null;
  const d = new Date(dateObj);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getTodayIST() {
  return dayjs().tz(TZ).format('YYYY-MM-DD');
}

function getDayOfWeekFromDateOnly(dateStr) {
  const dt = parseDateOnly(dateStr);
  return dt ? dt.getUTCDay() : 0; // 0=Sun..6=Sat
}

function isWeekend(dateStr) {
  const dow = getDayOfWeekFromDateOnly(dateStr);
  return dow === 0 || dow === 6;
}

function addDays(dateStr, days) {
  const dt = parseDateOnly(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatDateOnly(dt);
}

function enumerateDates(startDateStr, endDateStr) {
  const dates = [];
  const start = parseDateOnly(startDateStr);
  const end = parseDateOnly(endDateStr);
  if (!start || !end || start > end) return dates;
  const cursor = new Date(start.getTime());
  let guard = 0;
  while (cursor <= end && guard < 366) {
    dates.push(formatDateOnly(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard++;
  }
  return dates;
}

function generateBookingReference() {
  const datePart = dayjs().tz(TZ).format('YYYYMMDD');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `KK-${datePart}-${rand}`;
}

function generatePaymentReference(mode = 'DEMO') {
  const datePart = dayjs().tz(TZ).format('YYYYMMDD');
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `PAY-${mode}-${datePart}-${rand}`;
}

function toNumber(val, fallback = 0) {
  if (val === null || val === undefined) return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function roundMoney(val) {
  return Math.round((toNumber(val) + Number.EPSILON) * 100) / 100;
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(headers, rows) {
  const headLine = headers.map((h) => escapeCsvCell(h.label)).join(',');
  const bodyLines = rows.map((row) =>
    headers.map((h) => escapeCsvCell(row[h.key])).join(',')
  );
  return [headLine, ...bodyLines].join('\r\n');
}

module.exports = {
  TZ,
  parseDateOnly,
  formatDateOnly,
  getTodayIST,
  getDayOfWeekFromDateOnly,
  isWeekend,
  addDays,
  enumerateDates,
  generateBookingReference,
  generatePaymentReference,
  toNumber,
  roundMoney,
  buildCsv,
};
