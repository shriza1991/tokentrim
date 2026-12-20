import { z } from 'zod';
import type { Database } from './db';
import { usageCeiling, type Reservation } from '@/lib/intake/budget-policy';
import type { Ledger } from '@/lib/intake/extract-service';

const reservation = z.discriminatedUnion('status', [z.object({ status: z.literal('reserved'), id: z.uuid() }), z.object({ status: z.literal('rate-limit') }), z.object({ status: z.literal('budget-exhausted') })]);
export class PostgresBudget implements Ledger {
  constructor(private readonly db: Database) {}
  async reserve(ipHash: string): Promise<Reservation> {
    if (!/^[a-f0-9]{64}$/.test(ipHash)) throw new Error('Invalid actor');
    const response = await this.db.query('SELECT * FROM tokentrim.reserve_intake($1)', [ipHash]);
    return reservation.parse(response.rows[0]);
  }
  async settle(id: string, input: number, output: number): Promise<void> {
    if (usageCeiling(input, output) === null) return;
    await this.db.query('SELECT tokentrim.settle_intake($1,$2,$3)', [id, input, output]);
  }
}
