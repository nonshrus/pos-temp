import { Injectable, Logger } from '@nestjs/common';
import { Connection, QueryRunner } from 'typeorm';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { CustomersService } from '../customers/customers.service';

@Injectable()
export class DiscountBillsService {
  private logger = new Logger(DiscountBillsService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly customersService: CustomersService,
  ) {}
  async isDiscountBillUsed(orderNo: string, queryRunner?: QueryRunner) {
    const [foundOrder] = await Promise.all([
      queryRunner
        ? queryRunner.manager
            .createQueryBuilder(BlHeaderEntity, 'order')
            .select(['order.cstcode', 'order.sodisc_bill'])
            .where({ sono: orderNo })
            .getOne()
        : this.myposConnection.manager
            .createQueryBuilder(BlHeaderEntity, 'order')
            .select(['order.cstcode', 'order.sodisc_bill'])
            .where({ sono: orderNo })
            .getOne(),
    ]);
    this.logger.debug({ foundOrder });
    const used = parseFloat(foundOrder.sodisc_bill) > 0;

    this.logger.log(`Order ${orderNo} Discount Bill is ${used ? 'used' : 'can use'}`);

    return used;
  }
}
