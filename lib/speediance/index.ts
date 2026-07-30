'use strict';

/**
 * Speediance API SDK — a small, Homey-independent client for the unofficial
 * Speediance mobile API. See ./constants.ts for the reverse-engineering notes.
 */

export { SpeedianceClient } from './client';
export { SpeedianceError, SpeedianceUnauthorizedError } from './errors';
export { REGIONS } from './constants';
export type { Region } from './constants';
export type { Credentials, Logger, TrainingStats, WorkoutRecord } from './types';
