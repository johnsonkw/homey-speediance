'use strict';

import Homey from 'homey';
import {
  Credentials,
  Region,
  SpeedianceClient,
  SpeedianceUnauthorizedError,
} from '../../lib/speediance';
import { capabilityValuesFor, CapabilityValues } from './lib/capabilities';
import { DAY_MS, startOfWeek, toDateStr } from './lib/dates';
import { TRIGGER, workoutEndedTokens } from './lib/triggers';
import {
  Baseline,
  findNewWorkouts,
  sortNewestFirst,
  weeklyAggregate,
} from './lib/workout-detection';

/** How far back to look when scanning for newly completed workouts. */
const LOOKBACK_DAYS = 14;
const DEFAULT_POLL_MINUTES = 5;

module.exports = class SpeedianceDevice extends Homey.Device {

  private client!: SpeedianceClient;
  private pollTimer?: NodeJS.Timeout;

  async onInit(): Promise<void> {
    this.client = this.buildClient();

    if (!this.hasCredentials()) {
      await this.setUnavailable('Not logged in — please re-add this device.').catch(this.error);
      return;
    }

    this.log('Speediance device initialized, region:', this.getSetting('region'));
    await this.startPolling();
  }

  async onSettings({ changedKeys }: { changedKeys: string[] }): Promise<void> {
    if (changedKeys.includes('region')) {
      this.client = this.buildClient();
    }
    if (changedKeys.includes('region') || changedKeys.includes('poll_interval')) {
      await this.startPolling();
    }
  }

  async onDeleted(): Promise<void> {
    this.stopPolling();
    this.log('Speediance device deleted');
  }

  async onUninit(): Promise<void> {
    this.stopPolling();
  }

  // ---------------------------------------------------------------------------
  // Client wiring
  // ---------------------------------------------------------------------------

  private buildClient(): SpeedianceClient {
    const region = (this.getSetting('region') as Region) || 'global';
    const client = new SpeedianceClient(region, this.readCredentials());
    client.logger = (...args: unknown[]) => this.log(...args);
    return client;
  }

  private readCredentials(): Credentials {
    return {
      token: this.getStoreValue('token'),
      appUserId: this.getStoreValue('appUserId'),
    };
  }

  private hasCredentials(): boolean {
    const { token, appUserId } = this.readCredentials();
    return Boolean(token) && appUserId !== undefined && appUserId !== null;
  }

  // ---------------------------------------------------------------------------
  // Polling
  // ---------------------------------------------------------------------------

  private async startPolling(): Promise<void> {
    this.stopPolling();
    const minutes = Math.max(1, Number(this.getSetting('poll_interval')) || DEFAULT_POLL_MINUTES);
    this.poll().catch((err) => this.error('Initial poll failed:', err));
    this.pollTimer = this.homey.setInterval(
      () => this.poll().catch((err) => this.error('Poll failed:', err)),
      minutes * 60 * 1000,
    );
    this.log(`Polling every ${minutes} min`);
  }

  private stopPolling(): void {
    if (this.pollTimer) {
      this.homey.clearInterval(this.pollTimer);
      this.pollTimer = undefined;
    }
  }

  private async poll(): Promise<void> {
    let records;
    try {
      const now = Date.now();
      records = await this.client.getTrainingRecords(
        toDateStr(new Date(now - LOOKBACK_DAYS * DAY_MS)),
        toDateStr(new Date(now)),
      );
      await this.setAvailable().catch(this.error);
    } catch (err) {
      return this.handlePollError(err);
    }

    if (records.length === 0) {
      this.log('Poll: no records in lookback window');
      return;
    }

    const sorted = sortNewestFirst(records);
    await this.updateCapabilities(sorted);
    await this.fireNewWorkouts(sorted);
  }

  private async handlePollError(err: unknown): Promise<void> {
    if (err instanceof SpeedianceUnauthorizedError) {
      this.error('Token rejected — marking unavailable.');
      await this.setUnavailable('Session expired — please re-add this device.').catch(this.error);
      this.stopPolling();
      return;
    }
    this.error('Poll failed:', err);
  }

  // ---------------------------------------------------------------------------
  // Capabilities & triggers
  // ---------------------------------------------------------------------------

  private async updateCapabilities(sortedNewestFirst: ReturnType<typeof sortNewestFirst>): Promise<void> {
    const latest = sortedNewestFirst[0];
    const weekly = weeklyAggregate(sortedNewestFirst, startOfWeek(new Date()).getTime());
    const values: CapabilityValues = capabilityValuesFor(latest, weekly);

    await Promise.all(
      Object.entries(values).map(([id, value]) =>
        this.setCapabilityValue(id, value).catch(this.error),
      ),
    );
  }

  private async fireNewWorkouts(sortedNewestFirst: ReturnType<typeof sortNewestFirst>): Promise<void> {
    const baseline = this.readBaseline();

    // First run: set a baseline so we don't fire for historical workouts.
    if (!baseline.lastSeenTimestamp && !baseline.lastSeenId) {
      await this.saveBaseline(sortedNewestFirst[0]);
      this.log('Baseline set; not firing triggers for existing history.');
      return;
    }

    const fresh = findNewWorkouts(sortedNewestFirst, baseline);
    if (fresh.length === 0) return;

    // Fire oldest-first so Flow order matches real-world order.
    const trigger = this.homey.flow.getTriggerCard(TRIGGER.workoutEnded);
    for (const record of [...fresh].reverse()) {
      this.log('Firing workout_ended for', record.name, record.id);
      await trigger.trigger(workoutEndedTokens(record)).catch((err) => this.error('Trigger failed:', err));
    }

    await this.saveBaseline(fresh[0]);
  }

  // ---------------------------------------------------------------------------
  // Baseline persistence
  // ---------------------------------------------------------------------------

  private readBaseline(): Baseline {
    return {
      lastSeenTimestamp: (this.getStoreValue('lastSeenTimestamp') as number) ?? 0,
      lastSeenId: (this.getStoreValue('lastSeenId') as string) ?? '',
    };
  }

  private async saveBaseline(record: { timestamp?: number; id: string }): Promise<void> {
    await this.setStoreValue('lastSeenTimestamp', record.timestamp ?? Date.now());
    await this.setStoreValue('lastSeenId', record.id);
  }

};
