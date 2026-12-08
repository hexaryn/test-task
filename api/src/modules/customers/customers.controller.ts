import { Controller, Get, Query } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from 'nestjs-zod';
import { CustomersService } from './customers.service';

const emailQuerySchema = z.object({
  email: z.string().email(),
});

@Controller('api/customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get('by-email')
  findByEmail(
    @Query(new ZodValidationPipe(emailQuerySchema))
    query: z.infer<typeof emailQuerySchema>,
  ) {
    return this.customersService.findByEmail(query.email);
  }
}
