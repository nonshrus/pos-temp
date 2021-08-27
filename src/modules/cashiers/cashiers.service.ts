import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { BaseOptionParam } from 'src/common/query';
import { Connection, Repository } from 'typeorm';
import { CashierHeaderEntity } from './entities/cashier-header.entity';
import { CashierShiftSurveyEntity } from './entities/cashier-shift-survey.entity';
import { CashierHeaderDto } from './dto/cashier-header-request.dto';
import { getDate, getDateTimeNow, getMonth, getYear } from 'src/utils/date';
import { CashierReceiveRepository } from './repositories/cashier-receive.repository';
import { CashierDetailRepository } from './repositories/cashier-detail.repository';
import { CashierHeaderRepository } from './repositories/cashier-header.repository';
import { CashierShiftSurveyRepository } from './repositories/cashier-shift-survey.repository';
import { CreateCashPullOutDto } from './dto/create-cash-pullout.dto';
import { CreateShiftSurveyDto } from './dto/create-shift-survey.dto';

@Injectable()
export class CashiersService {
  private logger = new Logger(CashiersService.name);

  constructor(
    private myposConnection: Connection,
    private cashierReceiveRepository: CashierReceiveRepository,
    private cashierHeaderRepository: CashierHeaderRepository,
    private cashierDetailRepository: CashierDetailRepository,
    private cashierShiftSurveyRepository: CashierShiftSurveyRepository,
  ) {}

  async getDateCashierReceiveByWHSCode(ccfhwhs: string) {
    const res = await this.cashierReceiveRepository
      .createQueryBuilder('ch')
      .where('ch.whsddno = :ccfhwhs', { ccfhwhs: ccfhwhs })
      .andWhere('DATE(ch.whsdddate) BETWEEN (NOW() - INTERVAL 4 DAY) AND DATE(NOW())')
      .andWhere('ch.whsddstatus = "N"')
      .orderBy('ch.whsdddate', 'DESC')
      .getMany();
    return res;
  }

  async getAllCashierHeaderByWHSCode(ccfhwhs: string) {
    const res = await this.cashierHeaderRepository
      .createQueryBuilder('ch')
      .where('ch.ccfhwhs = :ccfhwhs', { ccfhwhs: ccfhwhs })
      .andWhere('ch.ccfhyyyy = :yyyy', { yyyy: getYear() })
      .andWhere('ch.ccfhmm = :mm', { mm: getMonth() })
      .andWhere('ch.ccfhdd = :dd', { dd: getDate() })
      .orderBy('ch.ccfhdate', 'ASC')
      .getMany();
    return res;
  }

  async getAllCashierDetailByWHSCodeUid(ccfHeaderWhs: string, ccfHeaderUid: string) {
    const res = await this.cashierDetailRepository
      .createQueryBuilder('cd')
      .where('cd.ccfdwhs = :ccfdwhs', { ccfdwhs: ccfHeaderWhs })
      .andWhere('cd.ccfduid = :ccfduid', { ccfduid: ccfHeaderUid })
      .andWhere('cd.ccfdyyyy = :yyyy', { yyyy: getYear() })
      .andWhere('cd.ccfdmm = :mm', { mm: getMonth() })
      .andWhere('cd.ccfddd = :dd', { dd: getDate() })
      .orderBy('cd.ccfdpickdt', 'ASC')
      .getMany();
    return res;
  }

  async getAllCashShiftSurveyByWHSCodeUid(whs: string, cashno: string) {
    const res = await this.cashierShiftSurveyRepository
      .createQueryBuilder('css')
      .where('css.shsrywhs = :shsrywhs', { shsrywhs: whs })
      .andWhere('css.shsrycashno = :shsrycashno', { shsrycashno: cashno })
      .andWhere('css.shsryyyyy = :yyyy', { yyyy: getYear() })
      .andWhere('css.shsrymm = :mm', { mm: getMonth() })
      .andWhere('css.shsrydd = :dd', { dd: getDate() })
      .orderBy('css.shsryshiftdt', 'ASC')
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
    return this.cashierHeaderRepository.insert(cashierHeaderDto);
  }

  async updateCashierHeader(cashierHeaderDto: CashierHeaderDto): Promise<any> {
    // const date = new Date();
    return this.cashierHeaderRepository
      .createQueryBuilder('ch')
      .update(CashierHeaderEntity)
      .set(cashierHeaderDto)
      .where('ccfhwhs = :ccfhwhs', { ccfhwhs: cashierHeaderDto.ccfhwhs })
      .andWhere('ccfhyyyy = :yyyy', { yyyy: getYear() })
      .andWhere('ccfhmm = :mm', { mm: getMonth() })
      .andWhere('ccfhdd = :dd', { dd: getDate() })
      .andWhere('ccfhuid = :ccfhuid', {
        ccfhuid: cashierHeaderDto.ccfhuid,
      })
      .execute();
  }

  async deleteCashierHeader(cashierHeaderDto: CashierHeaderDto): Promise<any> {
    // const date = new Date();
    return this.cashierHeaderRepository
      .createQueryBuilder()
      .delete()
      .from(CashierHeaderEntity)
      .where('ccfhwhs = :ccfhwhs', { ccfhwhs: cashierHeaderDto.ccfhwhs })
      .andWhere('ccfhyyyy = :yyyy', { yyyy: getYear() })
      .andWhere('ccfhmm = :mm', { mm: getMonth() })
      .andWhere('ccfhdd = :dd', { dd: getDate() })
      .andWhere('ccfhuid = :ccfhuid', {
        ccfhuid: cashierHeaderDto.ccfhuid,
      })
      .execute();
  }

  async createCashPullOut(createCashPullOutDto: CreateCashPullOutDto) {
    return this.cashierDetailRepository.insert(createCashPullOutDto);
  }

  async createShiftSurvey(createShiftSurveyDto: CreateShiftSurveyDto) {
    return this.cashierShiftSurveyRepository.insert(createShiftSurveyDto);
  }

  async updateShiftSurvey(createShiftSurveyDto: CreateShiftSurveyDto) {
    return this.cashierShiftSurveyRepository.save(createShiftSurveyDto);
  }

  async deleteShiftSurvey(createShiftSurveyDto: CreateShiftSurveyDto): Promise<any> {
    return this.cashierShiftSurveyRepository
      .createQueryBuilder()
      .delete()
      .from(CashierShiftSurveyEntity)
      .where('shsrywhs = :shsrywhs', { shsrywhs: createShiftSurveyDto.shsrywhs })
      .andWhere('shsryyyyy = :yyyy', { yyyy: getYear() })
      .andWhere('shsrymm = :mm', { mm: getMonth() })
      .andWhere('shsrydd = :dd', { dd: getDate() })
      .andWhere('shsrycashno = :shsrycashno', {
        shsrycashno: createShiftSurveyDto.shsrycashno,
      })
      .andWhere('shsryseqno = :shsryseqno', {
        shsryseqno: createShiftSurveyDto.shsryseqno,
      })
      .execute();
  }

  async shiftSurveyByCashier() {}

  async createWarehouseCCF() {}

  async getOneWarehouseCCF() {}
}
