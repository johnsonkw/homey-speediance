'use strict';

import { API_CODE, CLIENT_HEADERS } from './constants';
import { SpeedianceError, SpeedianceUnauthorizedError } from './errors';
import { ApiEnvelope, Credentials, Logger } from './types';
import { nowMs } from './util';

const MAX_ERROR_BODY = 200;

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface RequestOptions {
  /** Send auth headers (Token / App_user_id). Defaults to true. */
  auth?: boolean;
  /** JSON body for non-GET requests. */
  body?: unknown;
}

export interface HttpClientOptions {
  baseUrl: string;
  getCredentials: () => Credentials | undefined;
  logger: Logger;
}

/**
 * Low-level HTTP transport: builds the app's headers, performs the request, and
 * unwraps the `{ code, msg, data }` envelope into either data or a typed error.
 */
export class HttpClient {

  private readonly baseUrl: string;
  private readonly getCredentials: () => Credentials | undefined;
  private readonly logger: Logger;

  constructor(options: HttpClientOptions) {
    this.baseUrl = options.baseUrl;
    this.getCredentials = options.getCredentials;
    this.logger = options.logger;
  }

  async request<T = unknown>(method: HttpMethod, path: string, opts: RequestOptions = {}): Promise<T> {
    const auth = opts.auth !== false;
    const url = `${this.baseUrl}${path}`;
    const init: RequestInit = { method, headers: this.buildHeaders(auth) };
    if (opts.body !== undefined && method !== 'GET') {
      init.body = JSON.stringify(opts.body);
    }

    this.logger(`Speediance ${method} ${path}`);

    let res: Response;
    try {
      res = await fetch(url, init);
    } catch (err) {
      throw new SpeedianceError(`Network error calling ${path}: ${(err as Error).message}`);
    }

    if (res.status === 401) throw new SpeedianceUnauthorizedError();

    const text = await res.text();
    const json = this.parseBody<T>(text, path, res.status);

    if (!res.ok) {
      throw new SpeedianceError(
        `HTTP ${res.status} from ${path}: ${json?.msg ?? json?.message ?? text.slice(0, MAX_ERROR_BODY)}`,
      );
    }

    return this.unwrap<T>(json, path);
  }

  private buildHeaders(auth: boolean): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': CLIENT_HEADERS.userAgent,
      'Accept-Language': CLIENT_HEADERS.acceptLanguage,
      Versioncode: CLIENT_HEADERS.versionCode,
      App_type: CLIENT_HEADERS.appType,
      Mobiledevices: CLIENT_HEADERS.mobileDevices,
      Timezone: CLIENT_HEADERS.timezone,
      Utc_offset: CLIENT_HEADERS.utcOffset,
      Timestamp: String(nowMs()),
    };
    if (auth) {
      const credentials = this.getCredentials();
      if (!credentials) throw new SpeedianceUnauthorizedError('No credentials set on client');
      headers.Token = String(credentials.token);
      headers.App_user_id = String(credentials.appUserId);
    }
    return headers;
  }

  private parseBody<T>(text: string, path: string, status: number): ApiEnvelope<T> | undefined {
    if (!text) return undefined;
    try {
      return JSON.parse(text) as ApiEnvelope<T>;
    } catch {
      throw new SpeedianceError(
        `Non-JSON response from ${path} (HTTP ${status}): ${text.slice(0, MAX_ERROR_BODY)}`,
      );
    }
  }

  /** Unwrap the `{ code, msg, data }` envelope, mapping error codes to exceptions. */
  private unwrap<T>(json: ApiEnvelope<T> | undefined, path: string): T {
    if (json && typeof json.code === 'number') {
      if (json.code === API_CODE.unauthorized) throw new SpeedianceUnauthorizedError();
      if (json.code !== API_CODE.success && json.code !== API_CODE.successAlt) {
        throw new SpeedianceError(
          `API error ${json.code} from ${path}: ${json.msg ?? json.message ?? 'unknown'}`,
          json.code,
        );
      }
      return (json.data ?? (json as unknown)) as T;
    }
    // No envelope — return whatever we parsed.
    return (json ?? (undefined as unknown)) as T;
  }
}
