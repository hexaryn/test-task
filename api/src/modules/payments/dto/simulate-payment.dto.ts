import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const simulatePaymentSchema = z.object({
  outcome: z.enum(['success', 'failure']),
});

export class SimulatePaymentDto extends createZodDto(simulatePaymentSchema) {}
