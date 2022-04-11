import { Injectable, Logger } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { AmountRepository } from './repositories/amount.repository';
@Injectable()
export class AmountService {
  private logger = new Logger(AmountService.name);

  constructor(private amountRepository: AmountRepository) {}

  async getAllAmounts(option: BaseOptionParam = { take: 100 }) {
    this.logger.log(`Get list of amount`);
    return this.amountRepository.find({ ...option });
  }
}
