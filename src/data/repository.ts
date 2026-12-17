/**
 * Persistence boundary for Stage A.
 *
 * The UI never touches storage directly: it calls store actions (src/data/store.ts),
 * which run domain functions and hand the result to a repository. Stage A uses
 * LocalDemoRepository (one browser, localStorage). Production replaces the action
 * bodies with API calls (see docs/ARCHITECTURE.md) and drops whole-database saves.
 */
import type { ClientState, DemoDB } from './types';
import { readJSON, removeKey, writeJSON } from '@/lib/storage';

export interface Repository<T> {
  load(): T | null;
  save(value: T): void;
  clear(): void;
  /** Fires when another tab of the same browser changed the data. */
  subscribe(cb: (value: T) => void): () => void;
}

function localRepo<T>(key: string): Repository<T> {
  return {
    load: () => readJSON<T>(key),
    save: (v) => { writeJSON(key, v); },
    clear: () => removeKey(key),
    subscribe(cb) {
      const onStorage = (e: StorageEvent) => {
        if (e.key !== key || !e.newValue) return;
        try { cb(JSON.parse(e.newValue) as T); } catch { /* ignore malformed */ }
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    },
  };
}

export const DB_KEY = 'tugch.demo.db';
export const CLIENT_KEY = 'tugch.demo.client';
export const dbRepository = localRepo<DemoDB>(DB_KEY);
export const clientRepository = localRepo<ClientState>(CLIENT_KEY);
