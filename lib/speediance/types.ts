'use strict';

/** A logging sink (e.g. Homey's `device.log`). */
export type Logger = (...args: unknown[]) => void;

/** Auth material returned by login and required for authenticated calls. */
export interface Credentials {
  token: string;
  appUserId: string | number;
}

/** A single completed training session, normalized from the API. */
export interface WorkoutRecord {
  /** Stable id for the session (used to detect new sessions). */
  id: string;
  /** Display name of the workout / course / template. */
  name: string;
  /** Active training duration in minutes. */
  durationMin: number;
  /** Calories burned (kcal). */
  calories: number;
  /** Training volume / capacity (kg). */
  volumeKg: number;
  /** "totalEnergy" from the API — unit TBD (likely joules/training energy). */
  energy: number;
  /** Distance for bike/rower workouts; 0 for strength. */
  mileage: number;
  /** Session completion time as epoch ms (from endTimestamp). */
  timestamp?: number;
  /** The raw record, for debugging / future fields. */
  raw: unknown;
}

/** Aggregated stats over a date range. */
export interface TrainingStats {
  totalWorkouts: number;
  totalDurationMin: number;
  totalCalories: number;
  /** "totalEnergy" from the API — unit TBD (likely training volume/energy). */
  totalEnergy: number;
  raw: unknown;
}

/** The `{ code, msg, data }` envelope most endpoints wrap their payload in. */
export interface ApiEnvelope<T> {
  code?: number;
  msg?: string;
  message?: string;
  data?: T;
}
