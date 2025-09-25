import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectRepository } from '@nestjs/typeorm';
import { BaseOptionParam } from 'src/common/query';
import { Connection, In, Like, Repository } from 'typeorm';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { RtHeaderEntity } from '../order-returns/entities/rt-header.entity';
import { CashierHeaderEntity } from './entities/cashier-header.entity';
import { CashierDetailEntity } from './entities/cashier-detail.entity';
import { CashierShiftSurveyEntity } from './entities/cashier-shift-survey.entity';
import { CashierHeaderDto } from './dto/cashier-header-request.dto';
import {
  getDate,
  getDateTimeNow,
  getDateTimeNowFormat,
  getDateTimeTZAsiaBangkok0,
  getMonth,
  getYear,
} from 'src/utils/date';
import { CashierReceiveRepository } from './repositories/cashier-receive.repository';
import { CashierReceiveDto, reportData } from './dto/cashier-receive.dto';
import { CashierReceiveEntity } from './entities/cashier-receive.entity';
import { CashierDetailRepository } from './repositories/cashier-detail.repository';
import { CashierHeaderRepository } from './repositories/cashier-header.repository';
import { CashierShiftSurveyRepository } from './repositories/cashier-shift-survey.repository';
import { CreateCashPullOutDto } from './dto/create-cash-pullout.dto';
import { CreateShiftSurveyDto } from './dto/create-shift-survey.dto';
import NumberUtils from 'src/utils/number';
import { DateHelper } from 'src/helpers/date.helper';
import { NotFoundError } from 'rxjs';
import { LoginMobileRepository } from '../login-mobile/repositories/login-mobile.repository';

@Injectable()
export class CashiersService {
  private logger = new Logger(CashiersService.name);

  constructor(
    private myposConnection: Connection,
    @InjectConnection('wms_tj') private readonly wmsTJConnection: Connection,
    private cashierReceiveRepository: CashierReceiveRepository,
    private cashierHeaderRepository: CashierHeaderRepository,
    private cashierDetailRepository: CashierDetailRepository,
    private cashierShiftSurveyRepository: CashierShiftSurveyRepository,
    private loginMobileRepository: LoginMobileRepository
  ) {}

  async getDateCashierReceiveByWHSCodeAndDate(
    cashierReceiveDto: Partial<CashierReceiveDto>
  ): Promise<any> {
    return await this.cashierReceiveRepository
      .createQueryBuilder('ch')
      .where('ch.whsddno = :whsddno', { whsddno: cashierReceiveDto.whsddno })
      .andWhere('ch.whsddyyyy = :whsddyyyy', { whsddyyyy: cashierReceiveDto.whsddyyyy })
      .andWhere('ch.whsddmm = :whsddmm', { whsddmm: cashierReceiveDto.whsddmm })
      .andWhere('ch.whsddstatus != "N"')
      .orderBy('ch.whsdddate', 'ASC')
      .getMany();
  }

  async getAllDateCashierReceiveByWHSCodeAndDate(whsddno: string, whsdddate: string) {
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

  async getAllCashierHeaderByWHSCode(ccfhwhs: string, pos_no?: string) {
    const queryBuilder = this.cashierHeaderRepository
      .createQueryBuilder('ch')
      .where('ch.ccfhwhs = :ccfhwhs', { ccfhwhs: ccfhwhs });

    if (pos_no) queryBuilder.andWhere('ch.ccfhcashno like :pos_no', { pos_no: `${pos_no}%` });

    queryBuilder
      .andWhere('ch.ccfhyyyy = :yyyy', { yyyy: getYear() })
      .andWhere('ch.ccfhmm = :mm', { mm: getMonth() })
      .andWhere('ch.ccfhdd = :dd', { dd: getDate() })
      .orderBy('ch.ccfhdate', 'ASC');
    return queryBuilder.getMany();
  }

  async getAllCashierHeaderByWHSCodeAndDate(cashierHeaderDto: CashierHeaderDto): Promise<any> {
    return await this.cashierHeaderRepository
      .createQueryBuilder('ch')
      .where('ch.ccfhwhs = :ccfhwhs', { ccfhwhs: cashierHeaderDto.ccfhwhs })
      .andWhere('ch.ccfhyyyy = :yyyy', { yyyy: cashierHeaderDto.ccfhyyyy })
      .andWhere('ch.ccfhmm = :mm', { mm: cashierHeaderDto.ccfhmm })
      .andWhere('ch.ccfhdd = :dd', { dd: cashierHeaderDto.ccfhdd })
      .orderBy('ch.ccfhdate', 'ASC')
      .getMany();
  }

  async getAllCashierDetailByWHSCodeUid(ccfHeaderWhs: string, ccfdcashno: string) {
    return await this.cashierDetailRepository
      .createQueryBuilder('cd')
      .where('cd.ccfdwhs = :ccfdwhs', { ccfdwhs: ccfHeaderWhs })
      .andWhere('cd.ccfdcashno = :ccfdcashno', { ccfdcashno: ccfdcashno })
      .andWhere('cd.ccfdyyyy = :yyyy', { yyyy: getYear() })
      .andWhere('cd.ccfdmm = :mm', { mm: getMonth() })
      .andWhere('cd.ccfddd = :dd', { dd: getDate() })
      .orderBy('cd.ccfdpickdt', 'ASC')
      .getMany();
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

  // Get cashier bill active by warehouse.
  async getAllCashiersSold(warehouse: string, posNo?: string) {
    const queryBuilder = this.myposConnection.manager
      .createQueryBuilder<{ soposno: string; uname: string }>(BlHeaderEntity, 'blh')
      .select(['blh.soposno', 'blh.uname'])
      .where('blh.sotowhs = :whs', { whs: warehouse });

    posNo && queryBuilder.andWhere('blh.soposno = :posNo', { posNo: posNo });
    queryBuilder
      .andWhere('DATE(blh.sodate) = DATE(:date)', {
        date: DateHelper.getDateTimeFormat00(),
      })
      .groupBy('blh.uname')
      .addGroupBy('blh.soposno');
    return queryBuilder.getMany();
  }

  // Get cashier bill active by warehouse.
  async getAllCashiersRegistered(warehouse: string, posNo?: string) {
    const queryBuilder = this.cashierHeaderRepository
      .createQueryBuilder('ch')
      .select(['ch.ccfhuid'])
      .where('ch.ccfhwhs = :warehouse', { warehouse: warehouse });

    if (posNo) queryBuilder.andWhere('ch.ccfhcashno like :pos_no', { pos_no: `${posNo}%` });

    queryBuilder
      .andWhere('ch.ccfhyyyy = :yyyy', { yyyy: getYear() })
      .andWhere('ch.ccfhmm = :mm', { mm: getMonth() })
      .andWhere('ch.ccfhdd = :dd', { dd: getDate() })
      .orderBy('ch.ccfhuid', 'ASC');
    // .getMany()
    // const queryBuilder = this.myposConnection.manager
    //   .createQueryBuilder<{ soposno: string; uname: string }>(BlHeaderEntity, 'blh')
    //   .select(['blh.soposno', 'blh.uname'])
    //   .where('blh.sotowhs = :whs', { whs: warehouse });

    // posNo && queryBuilder.andWhere('blh.soposno = :posNo', { posNo: posNo });
    // queryBuilder
    //   .andWhere('DATE(blh.sodate) = DATE(:date)', {
    //     date: DateHelper.getDateTimeFormat00(),
    //   })
    //   .groupBy('blh.uname')
    //   .addGroupBy('blh.soposno');
    return queryBuilder.getMany();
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

  async saveCashierHeader(cashierHeader: Partial<CashierHeaderEntity>): Promise<any> {
    return this.cashierHeaderRepository.save(cashierHeader);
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
      .andWhere('ccfhcashno = :ccfhcashno', {
        ccfhcashno: cashierHeaderDto.ccfhcashno,
      })
      .execute();
  }

  async updateCashierHeaderByDate(cashierHeaderDto: CashierHeaderDto): Promise<any> {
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
      .andWhere('ccfhcashno = :ccfhcashno', {
        ccfhcashno: cashierHeaderDto.ccfhcashno,
      })
      .execute();
  }

  async createCashPullOut(createCashPullOutDto: CreateCashPullOutDto) {
    return this.cashierDetailRepository.insert(createCashPullOutDto);
  }

  async updateCashPullOut(createCashPullOutDto: CreateCashPullOutDto) {
    return this.cashierDetailRepository.save(createCashPullOutDto);
  }

  async createCashPullOutWithTransaction(createCashPullOut: CreateCashPullOutDto) {
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      await queryRunner.manager.insert(CashierDetailEntity, createCashPullOut);
      const queryDetail = await queryRunner.manager.find(CashierDetailEntity, {
        where: {
          ccfdwhs: createCashPullOut.ccfdwhs,
          ccfdcashno: createCashPullOut.ccfdcashno,
          ccfdyyyy: getYear(),
          ccfdmm: getMonth(),
          ccfddd: getDate(),
        },
      });
      const sumPickCash = queryDetail.reduce((sum, d) => Number(d.ccfdamtpick) + sum, 0.0);
      const CashierHeaderDto = {
        ccfhwhs: createCashPullOut.ccfdwhs,
        ccfhstatus: 'U',
        ccfhamtpick: sumPickCash,
      };

      const queryUpdateHeader = await queryRunner.manager.update(
        CashierHeaderEntity,
        {
          ccfhwhs: createCashPullOut.ccfdwhs,
          ccfhcashno: createCashPullOut.ccfdcashno,
          ccfhyyyy: getYear(),
          ccfhmm: getMonth(),
          ccfhdd: getDate(),
        },
        CashierHeaderDto
      );

      await queryRunner.commitTransaction();

      return queryUpdateHeader;
    } catch (error) {
      this.logger.error(error.code);
      await queryRunner.rollbackTransaction();

      if (error.code === 'ER_DUP_ENTRY') {
        throw new BadRequestException('duplicate entity');
      }
      throw new InternalServerErrorException('something wrong');
    } finally {
      await queryRunner.release();
    }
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

  async updateShiftSurveyTransaction(createShiftSurvey: CreateShiftSurveyDto, uid: string) {
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      let sumCash = 0;
      let subCash = 0;

      if (createShiftSurvey.shsrystatus == 'U') {
        const mainCashier = createShiftSurvey.shsrycashno.slice(0, 1);
        const ln = await this.loginMobileRepository.find({
          last_login: getDateTimeTZAsiaBangkok0(),
          pos_id: mainCashier,
        });
        const cashierPosNo = [mainCashier];
        if (Array.isArray(ln) && ln.length > 0) {
          ln.forEach((item) => {
            if (item.pos_no) {
              cashierPosNo.push(item.pos_no);
            }
          });
        }
        const queryBillToDate = queryRunner.manager.find(BlHeaderEntity, {
          where: {
            sotowhs: createShiftSurvey.shsrywhs,
            soposno: In(cashierPosNo),
            sostatus: 'U',
            uname: uid,
            sodate: getDateTimeTZAsiaBangkok0(),
          },
        });

        const queryRtBillToDate = queryRunner.manager.find(RtHeaderEntity, {
          where: {
            rttowhs: createShiftSurvey.shsrywhs,
            rtstatus: 'U',
            rtuname: uid,
            rtdate: getDateTimeTZAsiaBangkok0(),
          },
        });

        const [resBillToDate, resRtBillToDate] = await Promise.all([
          queryBillToDate,
          queryRtBillToDate,
        ]);

        sumCash = resBillToDate.reduce((sum, d) => parseFloat(d.sonetamt_cash) + sum, 0.0);
        subCash = resRtBillToDate.reduce((sum, d) => parseFloat(d.rtnetamt) + sum, 0.0);
      }
      const preCashierShift = {
        shsryamt_com: sumCash - subCash,
        shsrystatus: createShiftSurvey.shsrystatus,
        shsryamt_chng_resve: createShiftSurvey.shsryamt_chng_resve,
        shsryamt_pick: createShiftSurvey.shsryamt_pick,
        shsryamt_drawer: createShiftSurvey.shsryamt_drawer,
      };

      const queryUpdateShift = await queryRunner.manager.update(
        CashierShiftSurveyEntity,
        {
          shsrywhs: createShiftSurvey.shsrywhs,
          shsrycashno: createShiftSurvey.shsrycashno,
          shsryseqno: createShiftSurvey.shsryseqno,
          shsryyyyy: getYear(),
          shsrymm: getMonth(),
          shsrydd: getDate(),
        },
        preCashierShift
      );

      await queryRunner.commitTransaction();

      return queryUpdateShift;
    } catch (error) {
      this.logger.error(error.code);
      await queryRunner.rollbackTransaction();

      if (error.code === 'ER_DUP_ENTRY') {
        throw new BadRequestException('duplicate entity');
      }
      throw new InternalServerErrorException('something wrong');
    } finally {
      await queryRunner.release();
    }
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

  async updateCashDailyWithTransaction(cashierHeaderDto: CashierHeaderDto) {
    let sumCom = 0.0;
    let sumNonCash = 0.0;
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      const date = cashierHeaderDto.ccfhdate.split('-');
      const mainCashier = cashierHeaderDto.ccfhcashno.slice(0, 1);
      const ln = await this.loginMobileRepository.find({
        last_login: cashierHeaderDto.ccfhdate + ' 00:00:00',
        pos_id: mainCashier,
      });
      const cashierPosNo = [mainCashier];
      if (Array.isArray(ln) && ln.length > 0) {
        ln.forEach((item) => {
          if (item.pos_no) {
            cashierPosNo.push(item.pos_no);
          }
        });
      }
      const queryBillClose = queryRunner.manager.find(BlHeaderEntity, {
        where: {
          sotowhs: cashierHeaderDto.ccfhwhs,
          soposno: In(cashierPosNo),
          sostatus: 'U',
          uname: cashierHeaderDto.ccfhuid,
          sodate: cashierHeaderDto.ccfhdate + ' 00:00:00',
        },
      });
      const queryRtBillClose = queryRunner.manager.find(RtHeaderEntity, {
        where: {
          rttowhs: cashierHeaderDto.ccfhwhs,
          rtstatus: 'U',
          rtuname: cashierHeaderDto.ccfhuid,
          rtdate: cashierHeaderDto.ccfhdate + ' 00:00:00',
        },
      });
      const [billClose, rtBillClose] = await Promise.all([queryBillClose, queryRtBillClose]);

      billClose.forEach((e) => {
        sumCom += Number(NumberUtils.numberFormat2digit(parseFloat(e.sonetamt)));
        sumNonCash += Number(
          NumberUtils.numberFormat2digit(
            parseFloat(e.sonetamt_credit) + parseFloat(e.sonetamt_transfer)
          )
        );
      });

      const rtCashPosno = rtBillClose.filter(
        (e) => cashierHeaderDto.ccfhcashno.slice(0, 1) == e.rtno.slice(5, 6)
      );

      const sumRtCash = rtCashPosno.reduce((sum, d) => parseFloat(d.rtnetamt) + sum, 0.0);

      const createHeader = {
        ccfhamtcom: sumCom - sumNonCash, // only cash
        ccfhamtcom_noncash: sumNonCash, // non cash
        ccfhrtnetamt_com: sumRtCash, // return cash
        ccfhamtclose: cashierHeaderDto.ccfhamtclose,
        ccfhcloseby: cashierHeaderDto.ccfhcloseby,
        ccfhclosedt: getDateTimeNowFormat(),
        ccfhstatus: 'F',
        ccfh_link: 'U',
      };

      const queryUpdateHeader = await queryRunner.manager.update(
        CashierHeaderEntity,
        {
          ccfhwhs: cashierHeaderDto.ccfhwhs,
          ccfhcashno: cashierHeaderDto.ccfhcashno,
          ccfhyyyy: date[0],
          ccfhmm: date[1],
          ccfhdd: date[2],
        },
        createHeader
      );

      const createShiftSurvey = {
        shsrystatus: 'F',
        shsry_link: 'U',
      };

      const queryUpdateShift = queryRunner.manager.update(
        CashierShiftSurveyEntity,
        {
          shsrywhs: cashierHeaderDto.ccfhwhs,
          shsrycashno: cashierHeaderDto.ccfhcashno,
          shsryyyyy: date[0],
          shsrymm: date[1],
          shsrydd: date[2],
        },
        createShiftSurvey
      );

      const createCashPullOut = {
        ccfdstatus: 'F',
        ccfd_link: 'U',
      };

      const queryUpdateCashPullOut = queryRunner.manager.update(
        CashierDetailEntity,
        {
          ccfdwhs: cashierHeaderDto.ccfhwhs,
          ccfdcashno: cashierHeaderDto.ccfhcashno,
          ccfdyyyy: date[0],
          ccfdmm: date[1],
          ccfddd: date[2],
        },
        createCashPullOut
      );

      const [updateShift, updateCashPullOut] = await Promise.all([
        queryUpdateShift,
        queryUpdateCashPullOut,
      ]);

      await queryRunner.commitTransaction();

      return queryUpdateHeader;
    } catch (error) {
      this.logger.error(error.code);
      await queryRunner.rollbackTransaction();

      if (error.code === 'ER_DUP_ENTRY') {
        throw new BadRequestException('duplicate entity');
      }
      throw new InternalServerErrorException('something wrong');
    } finally {
      await queryRunner.release();
    }
  }

  async updateCashCloseWithTransaction(whscode: string, whsdate: string) {
    const date = whsdate.split('-');
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      const queryCashierHeader = queryRunner.manager.find(CashierHeaderEntity, {
        where: {
          ccfhwhs: whscode,
          ccfhyyyy: date[0],
          ccfhmm: date[1],
          ccfhdd: date[2],
        },
      });

      const queryBillClose = queryRunner.manager.find(BlHeaderEntity, {
        where: {
          sotowhs: whscode,
          sostatus: 'U',
          sodate: whsdate + ' 00:00:00',
        },
      });

      const queryRtBillClose = queryRunner.manager.find(RtHeaderEntity, {
        where: {
          rttowhs: whscode,
          rtstatus: 'U',
          rtdate: whsdate + ' 00:00:00',
        },
      });

      const [cashierHeader, billClose, rtBillClose] = await Promise.all([
        queryCashierHeader,
        queryBillClose,
        queryRtBillClose,
      ]);

      let ccfhamtcom = 0.0;
      let ccfhamtcom_noncash = 0.0;
      let whsddpact = 0.0;
      let whsddpact_cash = 0.0;
      cashierHeader.forEach((e) => {
        if (e.ccfhstatus == 'F') {
          ccfhamtcom += Number(e.ccfhamtcom);
          ccfhamtcom_noncash += Number(e.ccfhamtcom_noncash);
          whsddpact_cash += Number(e.ccfhamtpick) + Number(e.ccfhamtclose) - Number(e.ccfhamtchng);
        }
      });
      whsddpact = Number(whsddpact_cash) + Number(ccfhamtcom_noncash);
      let index = 0;
      let soamount = 0.0;
      let sodisc = 0.0;
      let soafterdisc = 0.0;
      let soprodamt = 0.0;
      let sotax = 0.0;
      let sonetamt = 0.0;
      let sototcost = 0.0;
      let sonetamt_cash = 0.0;
      let sonetamt_credit = 0.0;
      let sonetamt_transfer = 0.0;

      billClose.forEach((e) => {
        soamount += parseFloat(e.soamount);
        sodisc += parseFloat(e.sodisc);
        soafterdisc += parseFloat(e.soafterdisc);
        soprodamt += parseFloat(e.soprodamt);
        sotax += parseFloat(e.sotax);
        sonetamt += parseFloat(e.sonetamt);
        sototcost += parseFloat(e.sototcost);
        sonetamt_cash += parseFloat(e.sonetamt_cash);
        sonetamt_credit += parseFloat(e.sonetamt_credit);
        sonetamt_transfer += parseFloat(e.sonetamt_transfer);
        index++;
      });

      let rtnetamt = 0.0;
      let rttotcost = 0.0;

      rtBillClose.forEach((e) => {
        if (e.rtstatus == 'U') {
          rtnetamt += parseFloat(e.rtnetamt);
          rttotcost += parseFloat(e.rttotcost);
        }
      });

      const createCashierReceive = {
        whsddpact: whsddpact,
        whsddpact_cash: whsddpact_cash,
        whsddpamount: soamount,
        whsddpdisc: sodisc,
        whsddpafterdisc: soafterdisc,
        whsddpprodamt: soprodamt,
        whsddptax: sotax,
        whsddpnetamt: sonetamt,
        whsddpnetcost: sototcost,
        whsddpnetamtonline: sototcost,
        whsddpnetamt_cash: sonetamt_cash,
        whsddpnetamt_credit: sonetamt_credit,
        whsddpnetamt_transfer: sonetamt_transfer,
        whsddprct: rtnetamt,
        whsddprctcost: rttotcost,
        whsddprctonline: rtnetamt,
        whsddtotdoc: index,
        whsddstatus: 'U',
        whsdd_link: 'N',
      };
      const queryUpdateHeader = await queryRunner.manager.update(
        CashierReceiveEntity,
        {
          whsddno: whscode,
          whsddyyyy: date[0],
          whsddmm: date[1],
          whsdddd: date[2],
        },
        createCashierReceive
      );

      await queryRunner.commitTransaction();

      return queryUpdateHeader;
    } catch (error) {
      this.logger.error(error.code);
      await queryRunner.rollbackTransaction();

      if (error.code === 'ER_DUP_ENTRY') {
        throw new BadRequestException('duplicate entity');
      }
      throw new InternalServerErrorException('something wrong');
    } finally {
      await queryRunner.release();
    }
  }

  async updateCashDepositeWithTransaction(whscode: string, whsdate: string, whsddtrnbank: string) {
    const date = whsdate.split('-');
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const createCashierReceive = {
        whsddtrnbank: parseFloat(whsddtrnbank),
        whsddstatus: 'F',
        whsdd_link: 'U',
      };
      const queryUpdateHeader = await queryRunner.manager.update(
        CashierReceiveEntity,
        {
          whsddno: whscode,
          whsddyyyy: date[0],
          whsddmm: date[1],
          whsdddd: date[2],
        },
        createCashierReceive
      );

      await queryRunner.commitTransaction();

      return queryUpdateHeader;
    } catch (error) {
      this.logger.error(error.code);
      await queryRunner.rollbackTransaction();

      if (error.code === 'ER_DUP_ENTRY') {
        throw new BadRequestException('duplicate entity');
      }
      throw new InternalServerErrorException('something wrong');
    } finally {
      await queryRunner.release();
    }
  }
  async getSummaryDataCloseSale(warehouseCode: string, target: number, date: string) {
    const month = date.split('-')[1];
    let dailySale = 0;
    let dailyTargetSale = 0;
    let dailyCost = 0;
    let monthlySale = 0;
    let monthlyTargetSale = 0;
    let billToday = 0;
    let billOnThisMonth = 0;
    let normalCustomer = 0;
    let customer = 0;
    let countCredit = 0;
    let countCash = 0;
    let countTransfer = 0;
    let creditTotal = 0;
    let cashTotal = 0;
    let transferTotal = 0;
    let costCurrentItem = 0;
    const queryRunner = this.myposConnection.createQueryRunner();
    const getSaleData = await queryRunner.manager.find(CashierReceiveEntity, {
      whsddno: warehouseCode,
      whsddmm: month,
      whsddstatus: 'U',
    });
    if (getSaleData.length === 0) {
      throw new NotFoundException('Cashier not close');
    }
    console.log(getSaleData[0]);
    for (const saleData of getSaleData) {
      if (saleData.whsdddate === date + ' 00:00:00') {
        dailySale = +saleData.whsddpnetamt - +saleData.whsddprct;
        dailyTargetSale = +saleData.whsddptar;
        billToday = +saleData.whsddtotdoc;
        dailyCost = +saleData.whsddpprodamt;
      }
      monthlySale += +saleData.whsddpnetamt - +saleData.whsddprct;
      monthlyTargetSale += +saleData.whsddptar;
      billOnThisMonth += +saleData.whsddtotdoc;
    }
    const getBillHeaderOnDate = await queryRunner.manager.find(BlHeaderEntity, {
      where: { sodate: date + ' 00:00:00', sotowhs: warehouseCode },
    });

    for (const bill of getBillHeaderOnDate) {
      if (bill.cstcode === '0000') {
        normalCustomer++;
      } else {
        customer++;
      }
      if (Number(bill.sonetamt_cash) > 0) {
        countCash++;
        cashTotal += Number(bill.sonetamt_cash);
      }
      if (Number(bill.sonetamt_credit) > 0) {
        countCredit++;
        creditTotal += Number(bill.sonetamt_credit);
      }
      if (Number(bill.sonetamt_transfer) > 0) {
        countTransfer++;
        transferTotal += Number(bill.sonetamt_transfer);
      }
    }
    const onhandData = await this.getOnhandTotalItemInWarehouse(warehouseCode);
    // console.log(normalCustomer);
    // console.log(customer);
    for (const item of onhandData) {
      costCurrentItem += item.onhand * item.cost;
    }
    const result: reportData = {
      daily: {
        sale: dailySale.toFixed(2),
        point_sale: dailyTargetSale.toFixed(2),
        percentage_sale: ((dailySale / dailyTargetSale) * 100).toFixed(2),
      },
      monthly: {
        sale: monthlySale.toFixed(2),
        point_sale: monthlyTargetSale.toFixed(2),
        percentage_sale: ((monthlySale / monthlyTargetSale) * 100).toFixed(2),
      },
      bill_count: {
        today: billToday.toString(),
        on_month: billOnThisMonth.toString(),
      },
      amount: {
        amount_per_bill: (dailySale / billToday).toFixed(2),
        point_amount_per_bill: target.toString(),
        percentage: ((dailySale / billToday / target) * 100).toFixed(2),
      },
      total_cost_sale: dailyCost.toFixed(2),
      total_cost_total: costCurrentItem.toFixed(2),
      normal_customer: normalCustomer.toString(),
      normal_customer_percentage:
        (normalCustomer / (normalCustomer + customer)) * 100
          ? ((normalCustomer / (normalCustomer + customer)) * 100).toFixed(2)
          : '0.00',
      customer: customer.toString(),
      customer_percentage:
        (customer / (normalCustomer + customer)) * 100
          ? ((customer / (normalCustomer + customer)) * 100).toFixed(2)
          : '0.00',
      cash_method: {
        total_bill: countCash.toFixed(2),
        amount: cashTotal.toFixed(2),
        percentage: ((cashTotal / dailySale) * 100).toFixed(2),
      },
      credit_method: {
        total_bill: countCredit.toFixed(2),
        amount: creditTotal.toFixed(2),
        percentage: ((creditTotal / dailySale) * 100).toFixed(2),
      },
      transfer_method: {
        total_bill: countTransfer.toFixed(2),
        amount: transferTotal.toFixed(2),
        percentage: ((transferTotal / dailySale) * 100).toFixed(2),
      },
    };

    return result;
  }
  // async shiftSurveyByCashier() {}

  // async createWarehouseCCF() {}

  // async getOneWarehouseCCF() {}
  async getOnhandTotalItemInWarehouse(warehouseCode: string) {
    const data = (await this.wmsTJConnection.query(
      `
      SELECT
    ibl_parcode AS product_barcode,
    ibl_whsno AS location_code,
    SUM((ibl_qty_beg_bal + ibl_qty_rec) - ibl_qty_iss) AS onhand,
    item_cost.cost_tj as cost 
FROM
    MYWMS2023_CENTER.ibl
    LEFT JOIN warehouse on warehouse.wmwhs = ibl.ibl_whsno
    LEFT JOIN item_cost on ibl.ibl_parcode = item_cost.barcode
WHERE
    warehouse.wmactive = 'Y'
    AND warehouse.wmgroup in ('B', 'D')
    AND ibl_whsno = ${warehouseCode}
    AND ibl_locno = 'stock'
    AND ibl_parcode IS NOT NULL
    AND ibl_parcode != 'null'
    AND ((ibl_qty_beg_bal + ibl_qty_rec) - ibl_qty_iss) > 0
group by
    ibl_parcode
      `
    )) as {
      product__barcode: string;
      location_code: string;
      onhand: number;
      cost: number;
    }[];
    return data;
  }
}
