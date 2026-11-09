import type { AppLanguage } from '@/core/api/contracts';

export const localeFor = (language: AppLanguage): string =>
  language === 'th' ? 'th-TH-u-nu-latn' : 'en-US';

export function formatCurrency(
  value: number,
  language: AppLanguage,
  currency = 'THB',
  compact = false,
): string {
  return new Intl.NumberFormat(localeFor(language), {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: compact ? 1 : 0,
    notation: compact ? 'compact' : 'standard',
  }).format(value);
}

export function formatCompactNumber(value: number, language: AppLanguage): string {
  return new Intl.NumberFormat(localeFor(language), {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatDate(
  input: string | Date,
  language: AppLanguage,
  style: 'short' | 'medium' | 'long' = 'medium',
): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return '—';
  const options: Intl.DateTimeFormatOptions =
    style === 'short'
      ? { day: '2-digit', month: 'short' }
      : style === 'long'
        ? { day: '2-digit', month: 'long', year: 'numeric' }
        : { day: '2-digit', month: 'short', year: 'numeric' };
  return new Intl.DateTimeFormat(localeFor(language), options).format(date);
}

export function formatRelativeTime(input: string, language: AppLanguage): string {
  const date = new Date(input);
  const diffMs = date.getTime() - Date.now();
  if (Number.isNaN(diffMs)) return '—';

  const minutes = Math.round(diffMs / 60000);
  const formatter = new Intl.RelativeTimeFormat(localeFor(language), { numeric: 'auto' });

  if (Math.abs(minutes) < 60) return formatter.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, 'hour');
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return formatter.format(days, 'day');
  return formatter.format(Math.round(days / 30), 'month');
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function formatPercent(value: number, language: AppLanguage, digits = 0): string {
  return new Intl.NumberFormat(localeFor(language), {
    style: 'percent',
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatTime(input: string, language: AppLanguage): string {
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(localeFor(language), {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
