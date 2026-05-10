export function getUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'America/New_York';
  }
}

export function formatDisplayDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(date: Date = new Date()): string {
  return date.toISOString().split('T')[0];
}

export function formatMonthDay(date: Date = new Date()): string {
  return date
    .toLocaleDateString('en-US', {month: 'short', day: 'numeric'})
    .toUpperCase();
}

export function isToday(dateStr: string): boolean {
  return dateStr === formatShortDate(new Date());
}
