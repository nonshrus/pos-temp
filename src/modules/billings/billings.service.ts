import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DateHelper } from 'src/helpers';
import { Between, Repository } from 'typeorm';
import { BlDetailHistoryEntity } from '../order-sales/entities/bld-acc.entity';
import { BlHeaderHistoryEntity } from '../order-sales/entities/blh-acc.entity';

@Injectable()
export class BillingsService {
  constructor(
    @InjectRepository(BlHeaderHistoryEntity)
    private blHeaderRepository: Repository<BlHeaderHistoryEntity>,
    @InjectRepository(BlDetailHistoryEntity)
    private blDetailRepository: Repository<BlDetailHistoryEntity>
  ) {}
  async getHistoryBillByCustomer(customer: string, date: string, beforeDate: string) {
    const dateFormat = DateHelper.getDateFormat(new Date(date));
    const beforeDateFormat = DateHelper.getDateFormat(new Date(beforeDate));
    return await this.blHeaderRepository.find({
      where: {
        cstcode: customer,
        sodate: Between(beforeDateFormat, dateFormat),
      },
    });
  }
  getBillWithBillDetail(billNumber: string) {
    return this.blHeaderRepository.findOne({
      where: {
        sono: 'BL0011-210202-0070',
      },
      //relations: ['warehouse', 'customer', 'items', 'customer_branch'],
    });
  }
}
