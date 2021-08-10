import { Controller,Logger,Get,Query } from '@nestjs/common';
import { AmountService } from './amount.service';
import { BaseOptionParam } from 'src/common/query';

@Controller('amount')
export class AmountController {
    private logger = new Logger(AmountController.name);

  constructor(
    private amountService: AmountService,
  ) {
  }

  @Get('/')
  async getAllBlHeader(
    @Query('limit') limit: string,
    @Query('offset') offset: string,
  ) {
    const option: BaseOptionParam = { take: +limit || 100, skip: +offset || 0 };
    const amounts = await this.amountService.getAllAmount(option);
    return {
        amounts: amounts,
    };
  }
}
