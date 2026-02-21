import { z } from 'zod';

export const transferSchema = z.object({
    userId: z.number().int().positive(),
    assetCode: z.enum(['GOLD', 'LOYALTY']),
    amount: z.number().positive(),
    idempotencyKey: z.string().min(10)
});

