'use strict';

import { API_PATHS, Region, REGIONS } from './constants';
import { dumpRaw } from './debug';
import { SpeedianceError } from './errors';
import { HttpClient } from './http';
import { normalizeRecords, normalizeStats } from './normalize';
import { Credentials, Logger, TrainingStats, WorkoutRecord } from './types';

/**
 * Client for the unofficial Speediance mobile API. Handles login and exposes the
 * workout-data endpoints, returning normalized results.
 *
 * @example
 * const client = new SpeedianceClient('global');
 * await client.login('me@example.com', 'password');
 * const records = await client.getTrainingRecords('2026-01-01', '2026-01-31');
 */
export class SpeedianceClient {

  /** Logging sink; assign to see request logs (e.g. Homey's `device.log`). */
  public logger: Logger = () => {};

  /** When true, logs raw response shapes for the data endpoints. */
  public debug = false;

  private readonly http: HttpClient;
  private credentials?: Credentials;

  constructor(region: Region = 'global', credentials?: Credentials) {
    this.credentials = credentials;
    this.http = new HttpClient({
      baseUrl: REGIONS[region] ?? REGIONS.global,
      getCredentials: () => this.credentials,
      logger: (...args) => this.logger(...args),
    });
  }

  setCredentials(credentials: Credentials): void {
    this.credentials = credentials;
  }

  getCredentials(): Credentials | undefined {
    return this.credentials;
  }

  // ---------------------------------------------------------------------------
  // Auth
  // ---------------------------------------------------------------------------

  /** Step 1: check whether an account exists for this email. */
  async verifyIdentity(email: string): Promise<unknown> {
    return this.http.request('POST', API_PATHS.verifyIdentity, {
      auth: false,
      body: { type: 2, userIdentity: email },
    });
  }

  /**
   * Step 2: password login. Returns token + appUserId and stores them on the
   * client for subsequent authenticated calls.
   */
  async login(email: string, password: string): Promise<Credentials> {
    const data = await this.http.request<Record<string, unknown>>('POST', API_PATHS.login, {
      auth: false,
      body: { userIdentity: email, password, type: 2 },
    });

    const token = (data?.token ?? data?.Token) as string | undefined;
    const appUserId = (data?.appUserId ?? data?.appUserID ?? data?.userId) as
      | string
      | number
      | undefined;

    if (!token || appUserId === undefined) {
      throw new SpeedianceError('Login succeeded but no token/appUserId in response');
    }

    this.credentials = { token, appUserId };
    return this.credentials;
  }

  async logout(): Promise<void> {
    try {
      await this.http.request('POST', API_PATHS.logout, { body: {} });
    } finally {
      this.credentials = undefined;
    }
  }

  // ---------------------------------------------------------------------------
  // Workout data
  // ---------------------------------------------------------------------------

  /** List completed training sessions in a date range (inclusive). Dates as YYYY-MM-DD. */
  async getTrainingRecords(startDate: string, endDate: string): Promise<WorkoutRecord[]> {
    const path = `${API_PATHS.trainingRecords}?startDate=${startDate}&endDate=${endDate}`;
    const data = await this.http.request<unknown>('GET', path);
    if (this.debug) dumpRaw(this.logger, 'userTrainingDataRecord', data);
    return normalizeRecords(data);
  }

  /** Aggregated stats over a date range (inclusive). Dates as YYYY-MM-DD. */
  async getTrainingStats(startDate: string, endDate: string): Promise<TrainingStats> {
    const path = `${API_PATHS.trainingStats}?startDate=${startDate}&endDate=${endDate}`;
    const data = await this.http.request<Record<string, unknown>>('GET', path);
    if (this.debug) dumpRaw(this.logger, 'userTrainingDataStat', data);
    return normalizeStats(data);
  }

  /** Summary for a single course-based session: name, duration, calories, capacity. */
  async getCourseSessionSummary(id: string | number): Promise<Record<string, unknown>> {
    return this.http.request<Record<string, unknown>>(
      'GET',
      `${API_PATHS.courseTrainingInfo}/${id}`,
    );
  }
}
