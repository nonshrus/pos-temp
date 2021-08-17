import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { BaseOptionParam } from 'src/common/query';
import { Connection, Repository } from 'typeorm';
import { CashierHeaderEntity } from './entities/cashier-header.entity';
import { CashierHeaderDto } from './dto/cashier-header-request.dto';
import { getDateTimeNow } from 'src/utils/date';

@Injectable()
export class CashiersService {
  private logger = new Logger(CashiersService.name);

  constructor(
    private myposConnection: Connection,
    @InjectRepository(CashierHeaderEntity)
    private cashierHeaderRepository: Repository<CashierHeaderEntity>,
  ) {}

  async getAllCashierHeaderByWHSCode(ccfhwhs: string) {
    const date = getDateTimeNow();
    const res = await this.cashierHeaderRepository
      .createQueryBuilder('item')
      .where('item.ccfhwhs = :ccfhwhs', { ccfhwhs: ccfhwhs })
      .andWhere('DATE(item.ccfhdate) = DATE(:datenow)', { datenow: date })
      .orderBy('item.ccfhdate', 'ASC')
      .getMany();
    return res;
  }

  // async getOneCashierHeader(ccfhwhs: string, ccfhuid: string) {
  //   const date = new Date();
  //   const res = await this.cashierHeaderRepository
  //     .createQueryBuilder('item')
  //     .where('item.ccfhuid = :ccfhuid', { ccfhuid: ccfhuid })
  //     .where('item.ccfhwhs = :ccfhwhs', { ccfhwhs: ccfhwhs })
  //     .where('DATE(item.ccfhdate) = DATE(:datenow)', { datenow: date })
  //     .getMany();
  //   return res;
  // }

  async saveCashierHeader(cashierHeaderDto: CashierHeaderDto): Promise<any> {
    const insert: CashierHeaderEntity = {
      ...cashierHeaderDto,
    };
    return this.cashierHeaderRepository.save(insert);
  }

  async updateCashierHeader(cashierHeaderDto: CashierHeaderDto): Promise<any> {
    const date = new Date();
    return this.cashierHeaderRepository
      .createQueryBuilder('item')
      .update(CashierHeaderEntity)
      .set(cashierHeaderDto)
      .where('DATE(ccfhdate) = DATE(:datenow)', { datenow: date })
      .andWhere('ccfhuid = :ccfhuid', { ccfhuid: cashierHeaderDto.ccfhuid })
      .andWhere('ccfhwhs = :ccfhwhs', { ccfhwhs: cashierHeaderDto.ccfhwhs })
      .execute();
  }

  async shiftSurveyByCashier() {}

  async createWarehouseCCF() {}

  async getOneWarehouseCCF() {}
}
