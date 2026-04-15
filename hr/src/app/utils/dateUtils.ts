/**
 * Safely formats a date string to a human-readable format.
 * Handles null, undefined, and invalid date strings gracefully.
 */
export function safeFormatDate(
  dateStr: string | null | undefined, 
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' },
  fallback: string = '—'
): string {
  if (!dateStr || dateStr === 'None') return fallback;
  
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return fallback;
  
  try {
    return d.toLocaleDateString('en-US', options);
  } catch (error) {
    console.error('Error formatting date:', error);
    return fallback;
  }
}

/**
 * Safely calculates days between two date strings.
 */
export function safeDaysBetween(
  startStr: string | null | undefined, 
  endStr: string | null | undefined,
  fallback: number = 0
): number {
  if (!startStr || !endStr || startStr === 'None' || endStr === 'None') return fallback;
  
  const s = new Date(startStr);
  const e = new Date(endStr);
  
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return fallback;
  
  const diff = e.getTime() - s.getTime();
  return Math.max(1, Math.ceil(diff / 86400000) + 1);
}
