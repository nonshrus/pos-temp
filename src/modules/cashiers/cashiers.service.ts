import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { BaseOptionParam } from 'src/common/query';
import { Connection, Repository } from 'typeorm';
import { CashierHeaderEntity } from './entities/cashier-header.entity';
import { CashierDetailEntity } from './entities/cashier-detail.entity';
import { CashierShiftSurveyEntity } from './entities/cashier-shift-survey.entity';
import { CashierHeaderDto } from './dto/cashier-header-request.dto';
import { getDate, getDateTimeNow, getMonth, getYear } from 'src/utils/date';
import { CashierReceiveRepository } from './repositories/cashier-receive.repository';
import { CashierReceiveDto } from './dto/cashier-receive.dto';
import { CashierReceiveEntity } from './entities/cashier-receive.entity';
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

  async getDateCashierReceiveByWHSCodeAndDate(cashierReceiveDto: CashierReceiveDto): Promise<any> {
    const res = await this.cashierReceiveRepository
      .createQueryBuilder('ch')
      .where('ch.whsddno = :whsddno', { whsddno: cashierReceiveDto.whsddno })
      .andWhere('ch.whsddyyyy = :whsddyyyy', { whsddyyyy: cashierReceiveDto.whsddyyyy })
      .andWhere('ch.whsddmm = :whsddmm', { whsddmm: cashierReceiveDto.whsddmm })
      .andWhere('ch.whsddstatus != "N"')
      .orderBy('ch.whsdddate', 'ASC')
      .getMany();
    return res;
  }

  async getAllDateCashierReceiveByWHSCodeAndDate( whsddno: string, whsdddate: string) {
    const res = await this.cashierReceiveRepository
      .createQueryBuilder('ch')
      .where('ch.whsddno = :whsddno', { whsddno: whsddno })
      .andWhere('DATE(ch.whsdddate) = DATE(:whsdddate)', { whsdddate: whsdddate })
      .orderBy('ch.whsdddate', 'DESC')
      .getMany();
    return res;
  }

  async getDateCashierReceiveByWHSCode(ccfhwhs: string, status: string) {
    const res = await this.cashierReceiveRepository
      .createQueryBuilder('ch')
      .where('ch.whsddno = :ccfhwhs', { ccfhwhs: ccfhwhs })
      .andWhere('DATE(ch.whsdddate) BETWEEN (NOW() - INTERVAL 4 DAY) AND DATE(NOW())')
      .andWhere('ch.whsddstatus = :status', { status: status })
      .orderBy('ch.whsdddate', 'DESC')
      .getMany();
    return res;
  }

  async getAllCashierHeaderByWHSCode(ccfhwhs: string,pos_no:string) {
    const res = await this.cashierHeaderRepository
      .createQueryBuilder('ch')
      .where('ch.ccfhwhs = :ccfhwhs', { ccfhwhs: ccfhwhs })
      .andWhere('ch.ccfhcashno like :pos_no', { pos_no: `${pos_no}%` })
      .andWhere('ch.ccfhyyyy = :yyyy', { yyyy: getYear() })
      .andWhere('ch.ccfhmm = :mm', { mm: getMonth() })
      .andWhere('ch.ccfhdd = :dd', { dd: getDate() })
      .orderBy('ch.ccfhdate', 'ASC')
      .getMany();
    return res;
  }

  async getAllCashierHeaderByWHSCodeAndDate(cashierHeaderDto: CashierHeaderDto): Promise<any> {
    const res = await this.cashierHeaderRepository
      .createQueryBuilder('ch')
      .where('ch.ccfhwhs = :ccfhwhs', { ccfhwhs: cashierHeaderDto.ccfhwhs })
      .andWhere('ch.ccfhyyyy = :yyyy', { yyyy: cashierHeaderDto.ccfhyyyy })
      .andWhere('ch.ccfhmm = :mm', { mm: cashierHeaderDto.ccfhmm })
      .andWhere('ch.ccfhdd = :dd', { dd: cashierHeaderDto.ccfhdd })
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

  async updateCashierHeaderByDate(cashierHeaderDto: CashierHeaderDto): Promise<any> {
    // const date = new Date();
    return this.cashierHeaderRepository
      .createQueryBuilder('ch')
      .update(CashierHeaderEntity)
      .set(cashierHeaderDto)
      .where('ccfhwhs = :ccfhwhs', { ccfhwhs: cashierHeaderDto.ccfhwhs })
      .andWhere('ccfhyyyy = :yyyy', { yyyy: cashierHeaderDto.ccfhyyyy })
      .andWhere('ccfhmm = :mm', { mm: cashierHeaderDto.ccfhmm })
      .andWhere('ccfhdd = :dd', { dd: cashierHeaderDto.ccfhdd })
      .andWhere('ccfhcashno = :ccfhcashno', {
        ccfhcashno: cashierHeaderDto.ccfhcashno,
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

  async updateCashPullOut(createCashPullOutDto: CreateCashPullOutDto) {
    return this.cashierDetailRepository.save(createCashPullOutDto);
  }

  async updateCashPullOutByDate(createCashPullOutDto: CreateCashPullOutDto) {
    return this.cashierHeaderRepository
    .createQueryBuilder('ch')
    .update(CashierDetailEntity)
    .set(createCashPullOutDto)
    .where('ccfdwhs = :ccfdwhs', { ccfdwhs: createCashPullOutDto.ccfdwhs })
    .andWhere('ccfdyyyy = :yyyy', { yyyy: createCashPullOutDto.ccfdyyyy })
    .andWhere('ccfdmm = :mm', { mm: createCashPullOutDto.ccfdmm })
    .andWhere('ccfddd = :dd', { dd: createCashPullOutDto.ccfddd })
    .andWhere('ccfdcashno = :ccfdcashno', {
      ccfdcashno: createCashPullOutDto.ccfdcashno,
    })
    .execute();
  }



  async createShiftSurvey(createShiftSurveyDto: CreateShiftSurveyDto) {
    return this.cashierShiftSurveyRepository.insert(createShiftSurveyDto);
  }

  async updateShiftSurvey(createShiftSurveyDto: CreateShiftSurveyDto) {
    return this.cashierShiftSurveyRepository.save(createShiftSurveyDto);
  }

  async updateShiftSurveyByDate(createShiftSurveyDto: CreateShiftSurveyDto) {
    return this.cashierShiftSurveyRepository
    .createQueryBuilder('ch')
    .update(CashierShiftSurveyEntity)
    .set(createShiftSurveyDto)
    .where('shsrywhs = :shsrywhs', { shsrywhs: createShiftSurveyDto.shsrywhs })
    .andWhere('shsryyyyy = :yyyy', { yyyy: createShiftSurveyDto.shsryyyyy })
    .andWhere('shsrymm = :mm', { mm: createShiftSurveyDto.shsrymm })
    .andWhere('shsrydd = :dd', { dd: createShiftSurveyDto.shsrydd })
    .andWhere('shsrycashno = :shsrycashno', {
      shsrycashno: createShiftSurveyDto.shsrycashno,
    })
    .andWhere('shsrystatus = "U"')
    .execute();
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

  async updateCashierReceiveByDate(cashierReceiveDto: CashierReceiveDto) {
    return this.cashierReceiveRepository
    .createQueryBuilder('ch')
    .update(CashierReceiveEntity)
    .set(cashierReceiveDto)
    .where('whsddno = :whsddno', { whsddno: cashierReceiveDto.whsddno })
    .andWhere('whsddyyyy = :yyyy', { yyyy: cashierReceiveDto.whsddyyyy })
    .andWhere('whsddmm = :mm', { mm: cashierReceiveDto.whsddmm })
    .andWhere('whsdddd = :dd', { dd: cashierReceiveDto.whsdddd })
    .execute();
  }

  // async createOrderSaleDetailWithTransaction(
  //   orderId: number,
  //   createBlDetailDto: CreateBlDetailDto,
  // ) {
  //   const queryRunner = this.myposConnection.createQueryRunner();

  //   try {
  //     await queryRunner.connect();
  //     await queryRunner.startTransaction();

  //     const queryHeader = queryRunner.manager.findOneOrFail(BlHeaderEntity, {
  //       where: { blh_pid: orderId },
  //     });
  //     const queryDetails = queryRunner.manager.find(BlDetailEntity, {
  //       where: { blh_pid: orderId },
  //     });

  //     const [orderSale, orderSaleDetails] = await Promise.all([queryHeader, queryDetails]);
  //     const { blh_pid, sono } = orderSale;
  //     const { soqty, untconv, sopricunit } = createBlDetailDto;
  //     const countSeqNo = orderSaleDetails.length;
  //     const nextSeqNo = NumberUtils.numberFormatPrefix000(countSeqNo + 1);
  //     const itemQty = parseFloat(soqty) * parseFloat(untconv);
  //     const itemAmount = parseFloat(soqty) * parseFloat(sopricunit);
  //     const paramsCreateDetail = {
  //       ...createBlDetailDto,
  //       blh_pid: blh_pid,
  //       sono: sono,
  //       qty: NumberUtils.numberFormat2digit(itemQty),
  //       solineamt: NumberUtils.numberFormat2digit(itemAmount),
  //       soserlno: nextSeqNo,
  //       soinserttime: getTimeTZAsiaBangkok(),
  //     };
  //     const newSoLineAmount = parseFloat(paramsCreateDetail.solineamt);
  //     const lastTotalAmount = orderSaleDetails.reduce(
  //       (sum, d) => parseFloat(d.solineamt) + sum,
  //       0.0,
  //     );
  //     const nextTotalAmount = lastTotalAmount + newSoLineAmount;

  //     const paramsUpdateHeader = {
  //       soamount: NumberUtils.numberFormat2digit(nextTotalAmount),
  //     };

  //     const queryCreateDetail = queryRunner.manager.insert(BlDetailEntity, paramsCreateDetail);
  //     const resCreateDetail = await queryCreateDetail;
  //     const { bld_pid } = resCreateDetail.generatedMaps[0];
  //     if (!bld_pid) {
  //       throw new InternalServerErrorException('something wrong create item detail');
  //     }

  //     const queryUpdateHeader = queryRunner.manager.update(
  //       BlHeaderEntity,
  //       {
  //         blh_pid: blh_pid,
  //       },
  //       paramsUpdateHeader,
  //     );
  //     const resUpdateHeader = await queryUpdateHeader;
  //     this.logger.debug(resUpdateHeader.affected);

  //     const queryGetLastUpdate = queryRunner.manager.findOneOrFail(BlDetailEntity, {
  //       bld_pid: bld_pid,
  //     });
  //     const resGetLastUpdate = await queryGetLastUpdate;

  //     await queryRunner.commitTransaction();

  //     return resGetLastUpdate;
  //   } catch (error) {
  //     this.logger.error(error.code);
  //     await queryRunner.rollbackTransaction();

  //     if (error.code === 'ER_DUP_ENTRY') {
  //       throw new BadRequestException('duplicate entity');
  //     }

  //     throw new InternalServerErrorException('something wrong');
  //   } finally {
  //     await queryRunner.release();
  //   }
  // }

  async shiftSurveyByCashier() {}

  async createWarehouseCCF() {}

  async getOneWarehouseCCF() {}
}
