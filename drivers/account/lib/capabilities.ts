'use strict';

import { WorkoutRecord } from '../../../lib/speediance';
import { WeeklyAggregate } from './workout-detection';

/** Capability ids for the Speediance account device (must match .homeycompose/capabilities). */
export const CAPABILITY = {
  name: 'last_workout_name',
  duration: 'last_workout_duration',
  calories: 'last_workout_calories',
  volume: 'last_workout_volume',
  workoutsThisWeek: 'workouts_this_week',
  volumeThisWeek: 'volume_this_week',
} as const;

export type CapabilityId = (typeof CAPABILITY)[keyof typeof CAPABILITY];

/** A flat map of capability id → value, ready to apply with setCapabilityValue. */
export type CapabilityValues = Record<CapabilityId, string | number>;

/** Build the capability values for the latest workout plus the weekly rollup. */
export function capabilityValuesFor(latest: WorkoutRecord, weekly: WeeklyAggregate): CapabilityValues {
  return {
    [CAPABILITY.name]: latest.name,
    [CAPABILITY.duration]: latest.durationMin,
    [CAPABILITY.calories]: latest.calories,
    [CAPABILITY.volume]: latest.volumeKg,
    [CAPABILITY.workoutsThisWeek]: weekly.count,
    [CAPABILITY.volumeThisWeek]: Math.round(weekly.volumeKg),
  };
}
