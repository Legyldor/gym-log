import { describe, it, expect } from 'vitest';
import {
  generateId,
  formatDate,
  formatDateShort,
  formatTimeAgo,
  roundWeight,
  formatWeight,
  convertWeight,
} from './utils';

describe('generateId', () => {
  it('returns unique ids', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => generateId()));
    expect(ids.size).toBe(1000);
  });
});

describe('roundWeight', () => {
  it('removes float noise', () => {
    expect(roundWeight(70 + 2.5000000000000004)).toBe(72.5);
    expect(roundWeight(0.1 + 0.2)).toBe(0.3);
  });

  it('rounds to 1 decimal', () => {
    expect(roundWeight(10.26)).toBe(10.3);
    expect(roundWeight(10.24)).toBe(10.2);
  });
});

describe('formatWeight', () => {
  it('shows BW for 0 (bodyweight)', () => {
    expect(formatWeight(0, 'kg')).toBe('BW');
    expect(formatWeight(0, 'lbs')).toBe('BW');
  });

  it('shows weight with unit otherwise', () => {
    expect(formatWeight(82.5, 'kg')).toBe('82.5 kg');
    expect(formatWeight(135, 'lbs')).toBe('135 lbs');
  });
});

describe('convertWeight', () => {
  it('is identity for same unit', () => {
    expect(convertWeight(100, 'kg', 'kg')).toBe(100);
    expect(convertWeight(100, 'lbs', 'lbs')).toBe(100);
  });

  it('converts kg to lbs rounded to 1 decimal', () => {
    expect(convertWeight(100, 'kg', 'lbs')).toBe(220.5);
    expect(convertWeight(82.5, 'kg', 'lbs')).toBe(181.9);
  });

  it('converts lbs to kg rounded to 1 decimal', () => {
    expect(convertWeight(220.5, 'lbs', 'kg')).toBe(100);
    expect(convertWeight(135, 'lbs', 'kg')).toBe(61.2);
  });
});

describe('formatDate', () => {
  it('includes year, month, day and weekday', () => {
    const out = formatDate('2026-12-22T12:00:00.000Z');
    expect(out).toContain('2026');
    expect(out).toContain('22');
  });
});

describe('formatDateShort', () => {
  it('includes month and day but no year', () => {
    const out = formatDateShort('2026-12-22T12:00:00.000Z');
    expect(out).toContain('Dec');
    expect(out).toContain('22');
    expect(out).not.toContain('2026');
  });
});

describe('formatTimeAgo', () => {
  it('formats minutes', () => {
    const iso = new Date(Date.now() - 5 * 60_000).toISOString();
    expect(formatTimeAgo(iso)).toBe('5 minutes ago');
  });

  it('formats hours (plural)', () => {
    const iso = new Date(Date.now() - 3 * 3_600_000).toISOString();
    expect(formatTimeAgo(iso)).toBe('3 hours ago');
  });

  it('formats days', () => {
    const iso = new Date(Date.now() - 2 * 86_400_000).toISOString();
    expect(formatTimeAgo(iso)).toMatch(/days? ago/);
  });

  it('formats weeks', () => {
    const iso = new Date(Date.now() - 21 * 86_400_000).toISOString();
    expect(formatTimeAgo(iso)).toMatch(/weeks? ago/);
  });
});
