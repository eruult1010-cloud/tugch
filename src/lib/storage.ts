/**
 * Safe localStorage wrapper. Storage can be missing or throw (private mode, sandboxed
 * frames, quota). Every call degrades to in-memory so the demo never crashes.
 */
const memory = new Map<string, string>();

function ls(): Storage | null {
  try {
    const s = window.localStorage;
    const k = '__tugch_probe__';
    s.setItem(k, '1');
    s.removeItem(k);
    return s;
  } catch {
    return null;
  }
}
const store = typeof window !== 'undefined' ? ls() : null;

export const storageAvailable = !!store;

export function readJSON<T>(key: string): T | null {
  try {
    const raw = store ? store.getItem(key) : memory.get(key) ?? null;
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  const raw = JSON.stringify(value);
  try {
    if (store) store.setItem(key, raw);
    else memory.set(key, raw);
    return true;
  } catch {
    memory.set(key, raw);
    return false;
  }
}

export function removeKey(key: string) {
  try { store?.removeItem(key); } catch { /* ignore */ }
  memory.delete(key);
}
