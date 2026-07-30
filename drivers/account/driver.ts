'use strict';

import Homey from 'homey';
import { Credentials, Region, SpeedianceClient } from '../../lib/speediance';

const DEFAULT_POLL_MINUTES = 5;

interface LoginData {
  username: string;
  password: string;
  region?: Region;
}

module.exports = class SpeedianceDriver extends Homey.Driver {

  async onInit(): Promise<void> {
    this.log('Speediance account driver initialized');
  }

  async onPair(session: Homey.Driver.PairSession): Promise<void> {
    // Single custom view (drivers/account/pair/login.html) collects the
    // credentials + region, then creates the device from the returned descriptor.
    // Event is named 'connect' (not 'login') to avoid Homey's built-in
    // login_credentials handling of the 'login' event.
    session.setHandler('connect', async (data: LoginData) => {
      const region: Region = data.region === 'eu' ? 'eu' : 'global';
      const client = new SpeedianceClient(region);
      client.logger = (...args: unknown[]) => this.log('[pair]', ...args);

      try {
        const credentials = await client.login(data.username, data.password);
        this.log('Pairing login succeeded for', data.username);
        return this.buildDeviceDescriptor(credentials, data.username, region);
      } catch (err) {
        this.error('Pairing login failed:', (err as Error).message);
        throw new Error('Incorrect email or password, or Speediance is unavailable. Please try again.');
      }
    });
  }

  private buildDeviceDescriptor(credentials: Credentials, email: string, region: Region) {
    return {
      name: `Speediance (${email})`,
      data: { id: `speediance-${credentials.appUserId}` },
      store: {
        token: credentials.token,
        appUserId: credentials.appUserId,
        email,
      },
      settings: {
        region,
        poll_interval: DEFAULT_POLL_MINUTES,
      },
    };
  }

};
