// Verified 2026-12-19; shared by SQLite/Postgres. Pricing remains guarded by expiry.
export const MAX_INPUT_TOKENS = 1_050_000;
export const MAX_OUTPUT_TOKENS = 8192;
export const BUDGET_MICRO_USD = 5_000_000;
export const RESERVATION_MICRO_USD = Math.ceil((MAX_INPUT_TOKENS * 275000 + MAX_OUTPUT_TOKENS * 825000) / 1_000_000);
export const PRICE_VALID_UNTIL = '2026-12-26';
export function usageCeiling(input: number, output: number): number | null {
  if (!Number.isSafeInteger(input) || !Number.isSafeInteger(output) || input < 0 || output < 0 || input > MAX_INPUT_TOKENS || output > MAX_OUTPUT_TOKENS) return null;
  return Math.ceil((input * 275000 + output * 825000) / 1_000_000);
}
export type Reservation = { status: 'reserved'; id: string } | { status: 'rate-limit' | 'budget-exhausted' };
