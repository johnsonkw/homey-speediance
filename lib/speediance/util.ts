'use strict';

/** Coerce an unknown API value to a finite number, defaulting to 0. */
export function num(v: unknown): number {
  const n = typeof v === 'string' ? parseFloat(v) : (v as number);
  return Number.isFinite(n) ? n : 0;
}

/** Convert a seconds value from the API to minutes, rounded to 1 decimal. */
export function minutes(v: unknown): number {
  const seconds = num(v);
  return seconds === 0 ? 0 : Math.round((seconds / 60) * 10) / 10;
}

/**
 * Parse an API time value to epoch milliseconds.
 * Accepts epoch seconds, epoch ms, or a parseable date string.
 */
export function parseTimestamp(v: unknown): number | undefined {
  if (v === undefined || v === null) return undefined;
  if (typeof v === 'number') {
    // Values below ~1e12 are epoch seconds; scale to ms.
    return v < 1e12 ? v * 1000 : v;
  }
  const parsed = Date.parse(String(v));
  return Number.isNaN(parsed) ? undefined : parsed;
}

/** Single source of "now" in epoch ms (Date.now is fine at runtime). */
export function nowMs(): number {
  return Date.now();
}
