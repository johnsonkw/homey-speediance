'use strict';

import { WorkoutRecord } from '../../../lib/speediance';

/** Marks the most recent workout already processed, so we fire each trigger once. */
export interface Baseline {
  lastSeenTimestamp: number;
  lastSeenId: string;
}

export interface WeeklyAggregate {
  count: number;
  volumeKg: number;
}

/** Return a copy of the records sorted newest-first by completion time. */
export function sortNewestFirst(records: WorkoutRecord[]): WorkoutRecord[] {
  return [...records].sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
}

/**
 * Given records sorted newest-first and the last-seen baseline, return the
 * workouts that are new (newer timestamp, or same timestamp but a different id).
 */
export function findNewWorkouts(sortedNewestFirst: WorkoutRecord[], baseline: Baseline): WorkoutRecord[] {
  return sortedNewestFirst.filter((r) => {
    const ts = r.timestamp ?? 0;
    if (ts > baseline.lastSeenTimestamp) return true;
    if (ts === baseline.lastSeenTimestamp && r.id && r.id !== baseline.lastSeenId) return true;
    return false;
  });
}

/** Sum count and volume for records completed on/after the start of the week. */
export function weeklyAggregate(records: WorkoutRecord[], weekStartMs: number): WeeklyAggregate {
  const thisWeek = records.filter((r) => (r.timestamp ?? 0) >= weekStartMs);
  return {
    count: thisWeek.length,
    volumeKg: thisWeek.reduce((sum, r) => sum + r.volumeKg, 0),
  };
}
