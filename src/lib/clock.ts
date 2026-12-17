/**
 * Injectable clock. Seeding replays history with back-dated timestamps through the same
 * domain functions the UI uses, so demo data is always internally consistent.
 */
let fixed: number | null = null;
export const clockNow = () => new Date(fixed ?? Date.now());
export const nowISO = () => clockNow().toISOString();
export function withClock<T>(at: Date, fn: () => T): T {
  const prev = fixed;
  fixed = at.getTime();
  try { return fn(); } finally { fixed = prev; }
}
