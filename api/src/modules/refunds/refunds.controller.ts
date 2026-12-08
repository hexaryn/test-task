import { Controller, Param, Post } from '@nestjs/common';
import { RefundsService } from './refunds.service';

@Controller('api/orders/:orderId/refunds')
export class RefundsController {
  constructor(private readonly refundsService: RefundsService) {}

  @Post()
  requestFullRefund(@Param('orderId') orderId: string) {
    return this.refundsService.requestFullRefund(orderId);
  }
}
