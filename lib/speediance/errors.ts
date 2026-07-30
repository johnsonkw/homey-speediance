'use strict';

import { API_CODE } from './constants';

/** Base error for all Speediance API failures. */
export class SpeedianceError extends Error {
  code?: number;

  constructor(message: string, code?: number) {
    super(message);
    this.name = 'SpeedianceError';
    this.code = code;
  }
}

/** Thrown when the server rejects our token (code 91 or HTTP 401). */
export class SpeedianceUnauthorizedError extends SpeedianceError {
  constructor(message = 'Unauthorized — token invalid or expired') {
    super(message, API_CODE.unauthorized);
    this.name = 'SpeedianceUnauthorizedError';
  }
}
