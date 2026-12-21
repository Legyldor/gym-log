// Generate a unique ID
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

// Format date for display
export function formatDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// Format date as short version
export function formatDateShort(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

// Human-readable relative time (e.g. "3 days ago", "in 2 weeks")
export function formatTimeAgo(isoString: string): string {
  const date = new Date(isoString);
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);

  const intervals: [number, string][] = [
    [60, 'second'],
    [60, 'minute'],
    [24, 'hour'],
    [7, 'day'],
    [4.35, 'week'],
    [12, 'month'],
    [Number.POSITIVE_INFINITY, 'year'],
  ];

  let value = seconds;
  for (const [divisor, unit] of intervals) {
    if (value < divisor) {
      const rounded = Math.max(1, Math.round(value));
      return `${rounded} ${unit}${rounded > 1 ? 's' : ''} ago`;
    }
    value /= divisor;
  }
  return '';
}

// Round to 1 decimal to avoid float noise (e.g. 70 + 2.5000000000000004)
export function roundWeight(value: number): number {
  return Math.round(value * 10) / 10;
}

// Format a set's weight for display: 0 means bodyweight
export function formatWeight(weight: number, unit: 'kg' | 'lbs'): string {
  return weight === 0 ? 'BW' : `${weight} ${unit}`;
}

// Convert weight between units
export function convertWeight(weight: number, from: 'kg' | 'lbs', to: 'kg' | 'lbs'): number {
  if (from === to) return weight;
  if (from === 'kg' && to === 'lbs') return Math.round(weight * 2.205 * 10) / 10;
  return Math.round(weight / 2.205 * 10) / 10;
}
