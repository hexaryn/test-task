import { Body, Controller, Param, Post } from '@nestjs/common';
import { ZodValidationPipe } from 'nestjs-zod';
import {
  SimulatePaymentDto,
  simulatePaymentSchema,
} from './dto/simulate-payment.dto';
import { PaymentsService } from './payments.service';

@Controller('api/orders/:orderId/payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('simulate')
  simulate(
    @Param('orderId') orderId: string,
    @Body(new ZodValidationPipe(simulatePaymentSchema))
    dto: SimulatePaymentDto,
  ) {
    return this.paymentsService.simulate(orderId, dto);
  }
}
