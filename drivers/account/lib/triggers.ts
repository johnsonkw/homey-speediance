'use strict';

import { WorkoutRecord } from '../../../lib/speediance';

/** Flow trigger card ids (must match .homeycompose/flow/triggers). */
export const TRIGGER = {
  workoutEnded: 'workout_ended',
} as const;

/** Flow tokens for the "A workout ended" trigger. */
export interface WorkoutEndedTokens extends Record<string, string | number> {
  name: string;
  duration: number;
  calories: number;
  volume: number;
  energy: number;
}

export function workoutEndedTokens(r: WorkoutRecord): WorkoutEndedTokens {
  return {
    name: r.name,
    duration: r.durationMin,
    calories: r.calories,
    volume: r.volumeKg,
    energy: r.energy,
  };
}
