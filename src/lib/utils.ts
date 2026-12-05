import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Business } from '@/types/lem';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function generateBusinessCode(existingCount = 0): string {
  const num = String(existingCount + 1).padStart(3, '0');
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `KP2-BIZ-${num}-${rand}`;
}

export function generateProblemCode(index = 0): string {
  const num = String(index + 1).padStart(3, '0');
  const rand = Math.random().toString(36).slice(2, 4).toUpperCase();
  return `PRB-${num}-${rand}`;
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  if (digits.length > 0 && raw.trim().startsWith('+')) {
    return `+${digits}`;
  }
  return digits || raw.trim();
}

export function isValidPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  // Indian mobile (10 digits starting 6-9 or 12 digits with 91) or standard 10-15 digit phone
  return digits.length >= 10 && digits.length <= 15;
}

export function findDuplicateBusinesses(
  businesses: Business[],
  name: string,
  phone: string,
  excludeId?: string | null
): Business[] {
  const cleanName = name.trim().toLowerCase();
  const cleanPhone = normalizePhone(phone).replace(/\D/g, '').slice(-10);

  if (!cleanName && cleanPhone.length < 6) return [];

  return businesses.filter((b) => {
    if (excludeId && b.id === excludeId) return false;
    const bName = b.business_name.trim().toLowerCase();
    const bPhone = b.contact_number.replace(/\D/g, '').slice(-10);
    const nameMatch =
      cleanName.length >= 3 &&
      (bName === cleanName || bName.includes(cleanName) || cleanName.includes(bName));
    const phoneMatch = cleanPhone.length >= 10 && bPhone === cleanPhone;
    return nameMatch || phoneMatch;
  });
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCurrencyINR(amount: number | null | undefined, basis?: string): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return basis === 'unknown' ? 'Unknown' : 'Not disclosed';
  }
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
  if (basis === 'estimate') return `~${formatted} (Est.)`;
  if (basis === 'actual') return `${formatted} (Actual)`;
  return formatted;
}

export function isSameLocalDay(isoA: string, dateB = new Date()): boolean {
  const a = new Date(isoA);
  return (
    a.getFullYear() === dateB.getFullYear() &&
    a.getMonth() === dateB.getMonth() &&
    a.getDate() === dateB.getDate()
  );
}
