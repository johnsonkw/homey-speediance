'use strict';

import { TrainingStats, WorkoutRecord } from './types';
import { minutes, num, parseTimestamp } from './util';

/**
 * Extract the record array from a userTrainingDataRecord response. The endpoint
 * returns a direct array, but we also handle a wrapped `{ list: [...] }` shape
 * defensively in case the API changes.
 */
export function normalizeRecords(data: unknown): WorkoutRecord[] {
  return extractList(data).map(normalizeRecord);
}

function normalizeRecord(r: Record<string, unknown>): WorkoutRecord {
  // Field names confirmed against a live userTrainingDataRecord response.
  return {
    id: String(r.id ?? r.trainingId ?? ''),
    name: String(r.title ?? r.name ?? r.trainingName ?? 'Workout'),
    // `trainingTime` is active training time in seconds.
    durationMin: minutes(r.trainingTime),
    calories: num(r.calorie),
    volumeKg: num(r.totalCapacity),
    energy: num(r.totalEnergy),
    mileage: num(r.mileage),
    // endTimestamp / startTimestamp are epoch SECONDS; string dates are fallbacks.
    timestamp: parseTimestamp(
      r.endTimestamp ?? r.startTimestamp ?? r.endTime ?? r.startTime ?? r.createTime,
    ),
    raw: r,
  };
}

/**
 * Normalize a userTrainingDataStat response.
 * Confirmed fields: `{ trainingTime, calorie, totalEnergy }`. The endpoint does
 * NOT return a workout count, so `totalWorkouts` is left at 0 (compute it from
 * records instead).
 */
export function normalizeStats(data: Record<string, unknown> | undefined): TrainingStats {
  return {
    totalWorkouts: 0,
    totalDurationMin: minutes(data?.trainingTime),
    totalCalories: num(data?.calorie),
    totalEnergy: num(data?.totalEnergy),
    raw: data,
  };
}

function extractList(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const candidate = obj.list ?? obj.records ?? obj.rows ?? obj.data ?? obj.dataList;
    if (Array.isArray(candidate)) return candidate as Record<string, unknown>[];
  }
  return [];
}
