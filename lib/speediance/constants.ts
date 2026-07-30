'use strict';

/**
 * Constants for the (unofficial, undocumented) Speediance mobile API.
 *
 * Reverse-engineered from the community project
 * https://github.com/hbui3/UnofficialSpeedianceWorkoutManager (now discontinued).
 * This is a private API with no stability guarantees — endpoints, auth, and field
 * names may change without notice.
 */

/** Regional API base URLs. */
export const REGIONS = {
  global: 'https://api2.speediance.com',
  eu: 'https://euapi.speediance.com',
} as const;

export type Region = keyof typeof REGIONS;

/** API endpoint paths (relative to the region base URL). */
export const API_PATHS = {
  verifyIdentity: '/api/app/v2/login/verifyIdentity',
  login: '/api/app/v2/login/byPass',
  logout: '/api/app/login/logout',
  trainingRecords: '/api/mobile/v2/report/userTrainingDataRecord',
  trainingStats: '/api/mobile/v2/report/userTrainingDataStat',
  courseTrainingInfo: '/api/app/trainingInfo/courseTrainingInfo',
} as const;

/**
 * Headers replicating the official Speediance (Flutter) mobile app. The server
 * derives the "appid" from these — `App_type` + `Versioncode` in particular — so
 * they must be present or requests fail with code 1002 ("Invalid appid").
 * Bump `versionCode` if a newer app build is ever enforced.
 */
export const CLIENT_HEADERS = {
  versionCode: '40304',
  userAgent: 'Dart/3.9 (dart:io)',
  appType: 'SOFTWARE',
  acceptLanguage: 'en',
  timezone: 'GMT',
  utcOffset: '+0000',
  mobileDevices: JSON.stringify({
    brand: 'google',
    model: 'Pixel 6',
    system: 'Android',
    systemVersion: '13',
  }),
} as const;

/** Known response codes in the `{ code, msg, data }` envelope. */
export const API_CODE = {
  success: 0,
  successAlt: 200,
  unauthorized: 91,
} as const;
