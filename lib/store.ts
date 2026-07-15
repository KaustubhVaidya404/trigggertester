// In-memory cache store for received trigger payloads
// This uses a module-level singleton so it persists across requests in dev mode

export interface TriggerEntry {
  id: string;
  timestamp: string;
  date: string;
  time: string;
  method: string;
  headers: Record<string, string>;
  payload: unknown;
  size: number;
}

// Global cache store — persists in Node.js memory during the server process
declare global {
  // eslint-disable-next-line no-var
  var __triggerStore: TriggerEntry[] | undefined;
}

if (!global.__triggerStore) {
  global.__triggerStore = [];
}

const MAX_ENTRIES = 100;

export function addEntry(entry: TriggerEntry): void {
  global.__triggerStore!.unshift(entry); // newest first
  if (global.__triggerStore!.length > MAX_ENTRIES) {
    global.__triggerStore!.pop();
  }
}

export function getEntries(): TriggerEntry[] {
  return global.__triggerStore ?? [];
}

export function clearEntries(): void {
  global.__triggerStore = [];
}
