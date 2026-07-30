'use strict';

import { Logger } from './types';

const MAX_JSON_LENGTH = 4000;

/**
 * Log the raw shape of a response so field names can be confirmed: the top-level
 * keys, the keys of the first list item (if any), and the JSON (truncated).
 * Only called when the client's `debug` flag is on.
 */
export function dumpRaw(logger: Logger, label: string, data: unknown): void {
  try {
    logger(`[RAW ${label}] top-level:`, describeTopLevel(data));

    const firstItem = findFirstItem(data);
    if (firstItem && typeof firstItem === 'object') {
      logger(`[RAW ${label}] first item keys:`, Object.keys(firstItem as Record<string, unknown>));
    }

    const json = JSON.stringify(data);
    logger(
      `[RAW ${label}] json:`,
      json.length > MAX_JSON_LENGTH ? `${json.slice(0, MAX_JSON_LENGTH)}…(truncated)` : json,
    );
  } catch (err) {
    logger(`[RAW ${label}] failed to dump:`, (err as Error).message);
  }
}

function describeTopLevel(data: unknown): string | string[] {
  if (Array.isArray(data)) return `[array length ${data.length}]`;
  if (data && typeof data === 'object') return Object.keys(data as Record<string, unknown>);
  return typeof data;
}

function findFirstItem(data: unknown): unknown {
  if (Array.isArray(data)) return data[0];
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const list = obj.list ?? obj.records ?? obj.rows ?? obj.data ?? obj.dataList;
    if (Array.isArray(list)) return list[0];
  }
  return undefined;
}
