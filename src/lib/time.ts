import { SCHOOL_TIME_ZONE } from './env';

// Nilai untuk <input type="date"> dan database: YYYY-MM-DD menurut zona sekolah.
const dateInputFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: SCHOOL_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

// Tampilan tanggal Indonesia: dd/mm/yyyy (Asia/Jakarta).
const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: SCHOOL_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

const timeFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: SCHOOL_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
});

/** Tanggal hari ini menurut zona waktu sekolah (Asia/Jakarta), format YYYY-MM-DD. */
export function todayInJakarta(now: Date = new Date()): string {
  return dateInputFormatter.format(now);
}

/** Tampilan tanggal dd/mm/yyyy dari timestamp ISO, memakai zona Asia/Jakarta. */
export function formatDateJakarta(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '-' : dateFormatter.format(date);
}

/** Tampilan dd/mm/yyyy · HH.MM dari timestamp ISO, memakai zona Asia/Jakarta. */
export function formatDateTimeJakarta(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return `${dateFormatter.format(date)} · ${timeFormatter.format(date)}`;
}

export function formatTimeJakarta(iso: string | null | undefined): string {
  if (!iso) return '-';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '-' : timeFormatter.format(date);
}

/** Tampilan dd/mm/yyyy dari tanggal YYYY-MM-DD (nilai database/input). */
export function formatDisplayDate(date: string): string {
  const parsed = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? date : dateFormatter.format(parsed);
}

export function formatDateInput(date: Date = new Date()): string {
  return todayInJakarta(date);
}

export function timeWithZone(time: string | null): string {
  return time ? `${time} WIB` : '-';
}
