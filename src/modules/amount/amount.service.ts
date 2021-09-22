import { Injectable, Logger } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { AmountRepository } from './repositories/amount.repository';
import thaiBathText from 'thai-baht-text';
@Injectable()
export class AmountService {
  private logger = new Logger(AmountService.name);

  constructor(private amountRepository: AmountRepository) {}

  async getAllAmount(option: BaseOptionParam = { take: 100 }) {
    return this.amountRepository.find({ ...option });
  }
}
