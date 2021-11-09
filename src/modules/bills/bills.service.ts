import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { Connection, In, Like, QueryRunner } from 'typeorm';
import { BlDetailRepository } from './repositories/bl-detail.repository';
import { BlHeaderRepository } from './repositories/bl-header.repository';
import { SaveBlHeaderDto } from './dto/save-bl-header-request.dto.js';
import { SaveBlDetailDto } from './dto/save-bl-detail-request.dto.js';
import { BlHeaderEntity } from './entities/bl-header.entity';
import { BlDetailEntity } from './entities/bl-detail.entity';
import { ItemLineDiscountEntity } from '../items/entities/item-line-discount.entity';
import { RtHeaderRepository } from './repositories/rt-header.repository';
import { RtDetailRepository } from './repositories/rt-detail.repository';
import { CreateRTHeaderDto } from './dto/create-rt-header-request.dto';
import NumberUtils from 'src/utils/number';
import { RtHeaderEntity } from './entities/rt-header.entity';
import { RtDetailEntity } from './entities/rt-detail.entity';
import { UpdateBlDetailDto } from './dto/update-bl-detail.dto';
import { UpdateBlHeaderDto } from './dto/update-bl-header.dto';
import { CreateBlDetailDto } from './dto/create-bl-detail.dto';
import { RunningService } from '../running/running.service';
import { DateHelper } from '../../helpers/date.helper';
import { CustomerEntity } from '../customers/entities/customer.entity';

@Injectable()
export class BillsService {
  private logger = new Logger(BillsService.name);

  constructor(
    private myposConnection: Connection,
    private blHeaderRepository: BlHeaderRepository,
    private blDetailRepository: BlDetailRepository,
    private rtHeaderRepository: RtHeaderRepository,
    private rtDetailRepository: RtDetailRepository,
    private runningService: RunningService,
  ) {}

  async getAllBlHeader(option: BaseOptionParam = { take: 100 }) {
    return this.blHeaderRepository.find({
      ...option,
      order: {
        blh_pid: 'DESC',
      },
    });
  }

  async getOneBlHeader(blh_pid: number) {
    return this.blHeaderRepository.findOne({ blh_pid: blh_pid });
  }

  async getAllBlHeaderByWHSCode(sotowhs: string) {
    // const date = new Date();
    // date.setHours(date.getHours() + 7);
    const { count } = await this.blHeaderRepository
      .createQueryBuilder('item')
      .select('count(item.blh_pid)', 'count')
      .where('item.sotowhs = :sotowhs', { sotowhs: sotowhs })
      .where('DATE(item.sodate) = DATE(:datenow)', {
        datenow: DateHelper.getDateFormat(),
        // datenow: getDateTZAsiaBangkok(),
      })
      .getRawOne();
    return count;
  }

  async getAllBlHeaderByWHSCodeAndCashier(sotowhs: string, uname: string) {
    const bill = await this.blHeaderRepository
      .createQueryBuilder('item')
      .where('item.sotowhs = :sotowhs', { sotowhs: sotowhs })
      .andWhere('item.sostatus = "U"')
      .andWhere('item.uname = :uname', { uname: uname })
      .andWhere('DATE(item.sodate) = DATE(:datenow)', {
        datenow: DateHelper.getDateFormat(),
        // datenow: getDateTZAsiaBangkok(),
      })
      .getMany();
    return bill;
  }

  async getAllBlHeaderByWHSCodeAndDate(sotowhs: string, date: string) {
    const bill = await this.blHeaderRepository
      .createQueryBuilder('item')
      .where('item.sotowhs = :sotowhs', { sotowhs: sotowhs })
      .andWhere('item.sostatus = "U"')
      .andWhere('DATE(item.sodate) = DATE(:datenow)', {
        datenow: date,
      })
      .getMany();
    return bill;
  }

  async getAllBlHeaderByWHSCodeAndCashierAndDate(sotowhs: string, uname: string, date: string) {
    const bill = await this.blHeaderRepository
      .createQueryBuilder('item')
      .where('item.sotowhs = :sotowhs', { sotowhs: sotowhs })
      .andWhere('item.sostatus = "U"')
      .andWhere('item.uname = :uname', { uname: uname })
      .andWhere('DATE(item.sodate) = DATE(:datenow)', {
        datenow: date,
      })
      .getMany();
    return bill;
  }

  async getAllRtHeaderByWHSCodeAndCashierAndDate(rttowhs: string, uname: string, date: string) {
    const bill = await this.rtHeaderRepository
      .createQueryBuilder('item')
      .where('item.rttowhs = :rttowhs', { rttowhs: '991' })
      .andWhere('item.rtstatus = "U"')
      .andWhere('item.rtuname = :uname', { uname: uname })
      .andWhere('DATE(item.rtdate) = DATE(:datenow)', {
        datenow: date,
      })
      .getMany();
    return bill;
  }

  async getAllRtHeaderByWHSCodeAndDate(rttowhs: string, date: string) {
    const bill = await this.rtHeaderRepository
      .createQueryBuilder('item')
      .where('item.rttowhs = :rttowhs', { rttowhs: rttowhs })
      .andWhere('item.rtstatus = "F"')
      .andWhere('DATE(item.rtdate) = DATE(:datenow)', {
        datenow: date,
      })
      .getMany();
    return bill;
  }

  async countBlHeaderByWHSAndCashier(sotowhs: string, uname: string, soposno: string) {
    const { count } = await this.blHeaderRepository
      .createQueryBuilder('item')
      .select('count(item.blh_pid)', 'count')
      .where('item.sotowhs = :sotowhs', { sotowhs: sotowhs })
      .andWhere('item.uname = :uname', { uname: uname })
      .andWhere('item.soposno = :soposno', { soposno: soposno })
      .andWhere('DATE(item.sodate) = DATE(:datenow)', {
        datenow: DateHelper.getDateFormat(),
        // datenow: getDateTZAsiaBangkok(),
      })
      .getRawOne();
    return count;
  }

  async countBlHeaderByWHSCode(sotowhs: string, soposno: string) {
    const { count } = await this.blHeaderRepository
      .createQueryBuilder('item')
      .select('count(item.blh_pid)', 'count')
      .where('item.sotowhs = :sotowhs', { sotowhs: sotowhs })
      .andWhere('item.soposno = :soposno', { soposno: soposno })
      .andWhere('DATE(item.sodate) = DATE(:datenow)', {
        datenow: DateHelper.getDateFormat(),
        // datenow: getDateTZAsiaBangkok(),
      })
      .getRawOne();
    return count;
  }

  // async countBlHeaderByWHSCode(sotowhs: string) {
  //   const { count } = await this.blHeaderRepository
  //     .createQueryBuilder('item')
  //     .select('count(item.blh_pid)', 'count')
  //     .where('item.sotowhs = :sotowhs', { sotowhs: sotowhs })
  //     .where('DATE(item.sodate) = DATE(:datenow)', {
  //       datenow: getDateTZAsiaBangkok(),
  //     })
  //     .getRawOne();
  //   return count;
  // }

  async countRtHeaderByWHSCode(sotowhs: string) {
    const { count } = await this.rtHeaderRepository
      .createQueryBuilder('rth')
      .select('count(rth.rth_pid)', 'count')
      .where('rth.sotowhs = :sotowhs', { sotowhs: sotowhs })
      .where('DATE(rth.rtdate) = DATE(:datenow)', {
        datenow: DateHelper.getDateFormat(),
        // datenow: getDateTZAsiaBangkok(),
      })
      .getRawOne();
    return count;
  }

  async getAllDetailOrderSale(orderSaleId: number) {
    return this.blDetailRepository.find({
      where: { blh_pid: orderSaleId },
      order: { sono: 'DESC' },
    });
  }

  async getAllBlDetail(option: BaseOptionParam = { take: 100 }) {
    return this.blDetailRepository.find({
      ...option,
      order: {
        bld_pid: 'ASC',
      },
    });
  }

  async getOneBlDetail(bld_pid: number) {
    return this.blDetailRepository.findOne({ bld_pid: bld_pid });
  }

  async getOneBlDetailHasItem(iprod: string) {
    const f = await this.blDetailRepository
      .createQueryBuilder('detail')
      .leftJoin('item', 'i')
      .select('i.idesc')
      .where({ iprod })
      .getOne();
    return f;
  }

  async getAllBlDetailHasItem(sono: string) {
    const f = await this.blDetailRepository
      .createQueryBuilder('bl_detail')
      .leftJoin('bl_detail.item', 'i')
      .addSelect('i.idesc')
      .where('bl_detail.sono = :sono', { sono })
      .getMany();
    return f;
  }

  async getChildsBlHeader(blh_pid: number) {
    return this.blDetailRepository.find({ blh_pid: blh_pid });
  }

  async getAllChildrenByListBarcode(blh_pid: number, list_barcode: string[]) {
    return this.blDetailRepository
      .createQueryBuilder('bld')
      .where('blh_pid = :blh_pid', { blh_pid })
      .andWhere('iprod in (:list_barcode)', { list_barcode })
      .getMany();
  }

  async searchBlHeader(fields: BlHeaderEntity, option: BaseOptionParam) {
    return this.blHeaderRepository.find({ where: fields, ...option });
  }

  async searchBlHeaderWarehouse(warehouseCode: string, uname: string, posno: string) {
    const currentDate = DateHelper.getDateTimeFormat();
    // const currentDate = getDateTimeTZAsiaBangkok();
    this.logger.log('search blHeader by warehouse code ' + warehouseCode);
    this.logger.debug(currentDate);
    const bills = await this.blHeaderRepository
      .createQueryBuilder('blh')
      .leftJoin('blh.user', 'u')
      .addSelect('u.uname')
      .addSelect('u.ufname')
      .addSelect('u.uwhs')
      .leftJoin('blh.warehouse', 'w')
      .addSelect('w.wmwhs')
      .addSelect('w.wmdesc')
      .addSelect('w.wmbrnno')
      .addSelect('w.wmbrnname')
      .leftJoin('blh.customer', 'cus')
      .addSelect('cus.title_code')
      .addSelect('cus.cstcode')
      .addSelect('cus.cstname')
      .addSelect('cus.csttype')
      // .leftJoin('blh.customer_branch', 'cus_b')
      // .addSelect('cus_b.cstbcode')
      // .addSelect('cus_b.cstbname')
      .leftJoin('blh.childs', 'c')
      .addSelect('c.bld_pid')
      .addSelect('c.blh_pid')
      .addSelect('c.iprod')
      .addSelect('c.soserlno')
      .addSelect('c.soqty')
      .addSelect('c.sopricunit')
      .addSelect('c.sopricdisc')
      .addSelect('c.solineamt')
      .addSelect('c.socstunit')
      .addSelect('c.untcode')
      .leftJoinAndSelect('c.unit', 'unit')
      .addSelect('c.soqty')
      .addSelect('c.untconv')
      .addSelect('c.qty')
      .addSelect('c.soretflag')
      .addSelect('c.retqty')
      .addSelect('c.solinetype')
      .addSelect('c.soinserttime')
      .addSelect('c.socanceltime')
      .leftJoin('c.item', 'i')
      .addSelect('i.iprod')
      .addSelect('i.idesc')
      .where('blh.sotowhs = :warehouse_code', { warehouse_code: warehouseCode })
      .andWhere('blh.uname = :uname', { uname: uname })
      .andWhere('blh.soposno = :soposno', { soposno: posno })
      .andWhere('blh.sostatus = "N"')
      .andWhere('DATE(blh.sodate) = DATE(:current_date)', {
        current_date: currentDate,
      })
      .orderBy('blh.blh_pid, c.bld_pid', 'ASC')
      // .andWhere('DATE(bl_header.sodate) = DATE(:datenow)', { datenow: date })
      .getMany();
    return bills;
  }

  async searchBlHeaderSono(sono: string, option: BaseOptionParam) {
    /**/
    const bills = await this.blHeaderRepository
      .createQueryBuilder('bl_header')
      .leftJoin('bl_header.warehouse', 'w')
      .addSelect('w.wmdesc')
      .leftJoin('bl_header.childs', 'c')
      .addSelect('c.bld_pid')
      .addSelect('c.blh_pid')
      .addSelect('c.iprod')
      .addSelect('c.soserlno')
      .addSelect('c.soqty')
      .addSelect('c.sopricunit')
      .addSelect('c.sopricdisc')
      .addSelect('c.solineamt')
      .addSelect('c.socstunit')
      .addSelect('c.untcode')
      .leftJoinAndSelect('c.unit', 'unit')
      .addSelect('c.soqty')
      .addSelect('c.untconv')
      .addSelect('c.qty')
      .addSelect('c.soretflag')
      .addSelect('c.retqty')
      .addSelect('c.solinetype')
      .addSelect('c.soinserttime')
      .addSelect('c.socanceltime')
      .leftJoinAndSelect('bl_header.customer', 'customer')
      .leftJoinAndSelect(
        'bl_header.customer_branch',
        'customer_branch',
        'bl_header.cstcode = customer_branch.cstcode',
      )
      .where('bl_header.sono LIKE :sono', { sono })
      .getOne();
    return bills;
  }

  async getOneReturnBill(rth_pid: number) {
    return this.rtHeaderRepository.findOne({
      where: { rth_pid: rth_pid },
    });
  }

  async getOneReturnBillByRthPid(rth_pid: number) {
    return this.rtHeaderRepository.findOne({
      where: { rth_pid: rth_pid },
    });
  }

  async getOneReturnBillByRtNo(rtno: string) {
    return this.rtHeaderRepository.findOne({
      where: { rtno: rtno },
    });
  }

  async getAllReturnBillByRthPid(rth_pid: number) {
    return this.rtHeaderRepository.find({
      where: { rth_pid: rth_pid },
      order: {
        rth_pid: 'DESC',
      },
    });
  }

  async getAllReturnBillByRtNo(rtno: string) {
    return this.rtHeaderRepository.find({
      where: { rtno: rtno },
      order: {
        rtno: 'DESC',
      },
    });
  }

  async searchAllReturnBillByRthPid(rth_pid: number) {
    return this.rtHeaderRepository.find({
      where: { rth_pid: Like(`%${rth_pid}%`) },
      order: {
        rth_pid: 'DESC',
      },
    });
  }

  async searchAllReturnBillByRtNo(rtno: string) {
    return this.rtHeaderRepository.find({
      where: { rtno: Like(`%${rtno}%`) },
      order: {
        rtno: 'DESC',
      },
    });
  }

  async getAllReturnBill(option: BaseOptionParam = { take: 100 }) {
    return this.rtHeaderRepository.find({
      ...option,
      order: {
        rtno: 'DESC',
      },
    });
  }

  async getAllDetailReturnBillByRthPid(rth_pid: number) {
    return this.rtDetailRepository.find({
      where: { rth_pid: rth_pid },
      order: { rth_pid: 'ASC' },
    });
  }

  async saveBlHeader(saveBlHeaderDto: any): Promise<any> {
    // !FIXME: SaveBlHeaderDto
    const insert: any = {
      ...saveBlHeaderDto,
    };

    return this.blHeaderRepository.save(insert);
  }

  async updateBlHeader(billId: string, updateBlHeaderDto: SaveBlHeaderDto): Promise<any> {
    // !FIXME: updateBLHeaderDto
    const update: any = {
      blh_pid: billId,
      ...updateBlHeaderDto,
    };

    return this.blHeaderRepository.save(update);
  }

  async createOrderSale(saveBlHeaderDto: SaveBlHeaderDto) {
    try {
      this.logger.log('create order sale service');
      this.logger.log({ ...saveBlHeaderDto });
      const dateFormat = DateHelper.getDateFormatYYMMDD();
      // const dateFormat = getDateTHFormatYYMMDD();
      const whsCodeFormat = NumberUtils.numberFormatPrefix000(parseInt(saveBlHeaderDto.sotowhs));

      const posNo = saveBlHeaderDto.soposno;
      const warehouseCode = saveBlHeaderDto.sotowhs;
      const runningType = 'BL';
      const runningNo = await this.runningService.getRunningNo(warehouseCode, posNo, runningType);
      const runningNoFormat = NumberUtils.numberFormatPrefix0000(parseInt(runningNo));

      saveBlHeaderDto.sono = `BL${whsCodeFormat}${posNo}-${dateFormat}-${runningNoFormat}`;
      saveBlHeaderDto.sodate = DateHelper.getDateTimeFormat00();
      // saveBlHeaderDto.sodate = getDateTimeTZAsiaBangkok0();
      saveBlHeaderDto.soduedate = DateHelper.getDateTimeFormat();
      // saveBlHeaderDto.soduedate = getDateTimeTZAsiaBangkok();
      saveBlHeaderDto.sotime = DateHelper.getTime();
      // saveBlHeaderDto.sotime = getTimeTZAsiaBangkok();
      this.logger.log('new sono ' + saveBlHeaderDto.sono);

      const createOrderSale = await this.saveBlHeader(saveBlHeaderDto);

      return createOrderSale;
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }

  async createOrderSaleDetail(createBlDetailDto: CreateBlDetailDto): Promise<number> {
    try {
      const createDetail = await this.blDetailRepository.insert(createBlDetailDto);
      const { rtd_pid } = createDetail.generatedMaps[0];
      return rtd_pid;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }

  async saveBlDetail(saveBlDetailDto: SaveBlDetailDto): Promise<any> {
    const insert: BlDetailEntity = {
      ...saveBlDetailDto,
    };
    return this.blDetailRepository.insert(insert);
  }

  async saveListBlDetail(saveBlListDetailDto: CreateBlDetailDto[]) {
    return this.blDetailRepository.save(saveBlListDetailDto);
  }

  async updateBlDetail(billDetailId: string, updateBlDetailDto: SaveBlDetailDto): Promise<any> {
    const update: BlDetailEntity = {
      bld_pid: billDetailId,
      ...updateBlDetailDto,
    };

    return this.blDetailRepository.save(update);
  }

  async createOrderSaleDetailWithTransaction(
    orderId: number,
    createBlDetailDto: CreateBlDetailDto,
  ) {
    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const queryHeader = queryRunner.manager.findOneOrFail(BlHeaderEntity, {
        where: { blh_pid: orderId },
      });
      const queryDetails = queryRunner.manager.find(BlDetailEntity, {
        where: { blh_pid: orderId },
      });

      const [orderSale, orderSaleDetails] = await Promise.all([queryHeader, queryDetails]);
      const { blh_pid, sono } = orderSale;
      const { soqty, untconv, sopricunit } = createBlDetailDto;
      const countSeqNo = await queryRunner.manager.count(BlDetailEntity, {
        where: { blh_pid: orderId },
      });

      const nextSeqNo = NumberUtils.numberFormatPrefix000(countSeqNo + 1);
      const itemQty = parseFloat(soqty) * parseFloat(untconv);
      const itemAmount = parseFloat(soqty) * parseFloat(sopricunit);
      const paramsCreateDetail = {
        ...createBlDetailDto,
        blh_pid: blh_pid,
        sono: sono,
        qty: NumberUtils.numberFormat2digit(itemQty),
        solineamt: NumberUtils.numberFormat2digit(itemAmount),
        soserlno: nextSeqNo,
        soinserttime: DateHelper.getTime(),
        // soinserttime: getTimeTZAsiaBangkok(),
      };
      const newSoLineAmount = parseFloat(paramsCreateDetail.solineamt);
      const lastTotalAmount = orderSaleDetails.reduce(
        (sum, d) => parseFloat(d.solineamt) + sum,
        0.0,
      );
      const nextTotalAmount = lastTotalAmount + newSoLineAmount;

      const paramsUpdateHeader = {
        soamount: NumberUtils.numberFormat2digit(nextTotalAmount),
      };

      const queryCreateDetail = queryRunner.manager.insert(BlDetailEntity, paramsCreateDetail);
      const resCreateDetail = await queryCreateDetail;
      const { bld_pid } = resCreateDetail.generatedMaps[0];
      if (!bld_pid) {
        throw new InternalServerErrorException('something wrong create item detail');
      }

      const queryUpdateHeader = queryRunner.manager.update(
        BlHeaderEntity,
        {
          blh_pid: blh_pid,
        },
        paramsUpdateHeader,
      );
      const resUpdateHeader = await queryUpdateHeader;
      this.logger.debug(resUpdateHeader.affected);

      const queryGetLastUpdate = queryRunner.manager.findOneOrFail(BlDetailEntity, {
        bld_pid: bld_pid,
      });
      const resGetLastUpdate = await queryGetLastUpdate;

      await queryRunner.commitTransaction();

      return resGetLastUpdate;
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

  async createOrderSaleDetailItemsWithTransaction(
    orderId: number,
    createBlDetailDto: CreateBlDetailDto,
  ) {
    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const queryHeader = queryRunner.manager.findOneOrFail(BlHeaderEntity, {
        where: { blh_pid: orderId },
      });
      const queryDetails = queryRunner.manager.find(BlDetailEntity, {
        where: { blh_pid: orderId },
      });

      const [orderSale, orderSaleDetails] = await Promise.all([queryHeader, queryDetails]);
      const { blh_pid, sono } = orderSale;

      const prepareItemsToSave = createBlDetailDto.items.map((d, index) => {
        const { soqty, untconv, sopricunit } = d;
        const nextSeqNo = NumberUtils.numberFormatPrefix000(index + 1);
        return {
          ...d,
          blh_pid: blh_pid,
          sono: sono,
          qty: NumberUtils.numberFormat2digit(parseFloat(soqty) * parseFloat(untconv)),
          solineamt: NumberUtils.numberFormat2digit(parseFloat(soqty) * parseFloat(sopricunit)),
          soserlno: nextSeqNo,
          soinserttime: DateHelper.getTime(),
          // soinserttime: getTimeTZAsiaBangkok(),
        };
      });
      this.logger.debug(JSON.stringify(prepareItemsToSave));

      const newSoLineAmount = prepareItemsToSave.reduce(
        (sum, d) => parseFloat(d.solineamt) + sum,
        0.0,
      );
      const lastTotalAmount = orderSaleDetails.reduce(
        (sum, d) => parseFloat(d.solineamt) + sum,
        0.0,
      );
      const nextTotalAmount = lastTotalAmount + newSoLineAmount;

      const paramsUpdateHeader = {
        soamount: NumberUtils.numberFormat2digit(nextTotalAmount),
      };

      const queryCreateDetail = queryRunner.manager.insert(BlDetailEntity, prepareItemsToSave);
      const resCreateDetail = await queryCreateDetail;
      const { bld_pid } = resCreateDetail.generatedMaps[0];
      if (!bld_pid) {
        throw new InternalServerErrorException('something wrong create item detail');
      }

      const queryUpdateHeader = queryRunner.manager.update(
        BlHeaderEntity,
        {
          blh_pid: blh_pid,
        },
        paramsUpdateHeader,
      );
      const resUpdateHeader = await queryUpdateHeader;
      this.logger.debug(resUpdateHeader.affected);

      const queryGetLastUpdate = queryRunner.manager.findOneOrFail(
        BlDetailEntity,
        { blh_pid: blh_pid },
        { order: { soserlno: 'ASC' } },
      );
      const resGetLastUpdate = await queryGetLastUpdate;

      await queryRunner.commitTransaction();

      return resGetLastUpdate;
    } catch (error) {
      this.logger.error(error.code);
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException('something wrong');
    } finally {
      await queryRunner.release();
    }
  }

  async prepareCreateRtHeader(
    createRtHeaderDto: CreateRTHeaderDto,
    saleOrderHeader,
    saleOrderChildren,
  ) {
    const posNo = createRtHeaderDto.pos_no || '1';
    const warehouseCode = createRtHeaderDto.warehouse_code || saleOrderHeader.sotowhs;
    const dateFormat = DateHelper.getDateFormatYYMMDD();
    const runningType = 'RT';
    const runningNo = await this.runningService.getRunningNo(warehouseCode, posNo, runningType);
    const runningNoFormat = NumberUtils.numberFormatPrefix0000(parseInt(runningNo));
    const whsCodeFormat = NumberUtils.numberFormatPrefix000(warehouseCode);

    const rtno = `RT${whsCodeFormat}${posNo}-${dateFormat}-${runningNoFormat}`;
    //  					-- เลขที่ใบรับคืน/ลดหนี้ (RTwwwc-yymmdd-nnnn)
    createRtHeaderDto = {
      ...createRtHeaderDto,
      // เลขที่ใบรับคืน/ลดหนี้ (RTwwwc-yymmdd-nnnn)
      rtno: rtno,
      // วันที่ใบรับคืน/ลดหนี้ (yyyy-mm-dd 00=00=00)
      rtdate: DateHelper.getDateTimeFormat00(),
      // rtdate: getDateTimeTZAsiaBangkok0(),
      // รหัสลูกค้า (customer_branch)
      cstcode: saleOrderHeader.cstcode,
      // เลขที่สาขาลูกค้า (customer_branch)
      cstbcode: saleOrderHeader.cstbcode,
      // เลขที่ใบบิลอย่างย่อ vat (bl_header.sono)
      rtsono: saleOrderHeader.sono,
      // วันที่ใบบิลอย่างย่อ vat (bl_header.sodate)
      rtsodate: DateHelper.getDateTimeFormat(saleOrderHeader.sodate),
      // rtsodate: getDateTimeNowFormat(saleOrderHeader.sodate),
      // คลังที่ขาย
      rttowhs: saleOrderHeader.sotowhs,
      // ประเภทการขาย (1=ขายสด, 2=ขายเชื่อ)
      rttype: saleOrderHeader.sotype,
      // เวลา คืนสินค้า
      rttime: DateHelper.getTime(),
      // rttime: getCurrentTime(),
    };

    const { items, ...extractItems } = createRtHeaderDto;

    // A
    // createRtHeaderDto.rtamount = 0.0; //  				-- รวมเงินค่าสินค้า (A)
    const rtamount = saleOrderChildren.reduce((sum, saleOrder) => {
      const amount = +saleOrder.solineamt;
      return sum + amount;
    }, 0.0);
    // B
    // createRtHeaderDto.rtdisc = 0.0; //  			-- มูลค่าส่วนลด (ต้องเทียบสัดส่วนจาก Invoice เดิม) (B)
    const rtdisc = saleOrderChildren.reduce((sum, saleOrder) => {
      const discount = +saleOrder.sopricdisc;
      return sum + discount;
    }, 0.0);
    // C
    // createRtHeaderDto.rtafterdisc = 0.0; //  				-- ยอดหลังหักส่วนลด (C = A - B)
    const rtafterdisc = rtamount - rtdisc;
    // D
    // createRtHeaderDto.rtsoamount_org = 0.0; //			-- มูลค่าสินค้าตามใบกำกับภาษีเดิม (D)
    // ? FIXME: ไม่แน่ใจ สูตรคำนวนนี้มาจากค่าไหน
    const rtsoamount_org = saleOrderHeader.soamount;
    // E
    // createRtHeaderDto.rttax = 0.0; //  			-- ภาษีมูลค่าเพิ่ม VAT (E = (7.00 * C)/107.00))
    const rttax = (7.0 * rtafterdisc) / 107.0;
    // F
    // createRtHeaderDto.rtprodamt = 0.0; //				-- ผลต่าง (มูลค่าสินค้า) (F = C - E)
    const rtprodamt = rtafterdisc - rttax;
    // G
    // createRtHeaderDto.rtsoamount_act = 0.0; //			-- มูลค่าสินค้าที่ถูกต้อง (G = D - F)
    const rtsoamount_act = rtsoamount_org - rtprodamt;
    // H
    // createRtHeaderDto.rtnetamt = 0.0; //			-- จำนวนเงินรวมทั้งสิ้น (H = E + F)
    const rtnetamt = rttax + rtprodamt;
    // createRtHeaderDto.rttotcost = 0.0; //			-- จำนวนต้นทุนรับคืน
    const rttotcost = saleOrderChildren.reduce((sum, saleOrder) => {
      const cost = +saleOrder.socstunit;
      return sum + cost;
    }, 0.0);

    const prepareCreateRtHeader = {
      ...extractItems,
      rtamount: NumberUtils.numberFormat2digit(rtamount),
      rtafterdisc: NumberUtils.numberFormat2digit(rtafterdisc),
      rtdisc: NumberUtils.numberFormat2digit(rtdisc),
      rtsoamount_org: NumberUtils.numberFormat2digit(rtsoamount_org),
      rttax: NumberUtils.numberFormat2digit(rttax),
      rtprodamt: NumberUtils.numberFormat2digit(rtprodamt),
      rtsoamount_act: NumberUtils.numberFormat2digit(rtsoamount_act),
      rtnetamt: NumberUtils.numberFormat2digit(rtnetamt),
      rttotcost: NumberUtils.numberFormat2digit(rttotcost),
    };

    return prepareCreateRtHeader;
  }

  async prepareCreateRtDetail(saleOrderChildren, newRtHeader) {
    // initial detail
    const initialRtRCode = '01';
    const initialRtQty = '1.00';

    const newRtDetail = saleOrderChildren.map((child, index) => {
      const rtserlno = NumberUtils.numberFormatPrefix000(index + 1);
      return {
        // rt_header [FK]
        rth_pid: newRtHeader.rth_pid,
        // เลขที่ใบรับคืน
        rtno: newRtHeader.rtno,
        // รหัสสินค้า (item)
        iprod: child.iprod,
        //  Line No Sequence ("###")
        rtserlno: rtserlno,
        //  		จำนวนรับคืน ตามหน่วยขาย
        rtqty: initialRtQty,
        //  		ราคาขาย/หน่วยขาย
        rtpricunit: child.sopricunit,
        //		ส่วนลด/หน่วยขาย (ส่วนลดเป็นบาท)
        rtpricdisc: child.sopricdisc,
        //  		มูลค่าสินค้า (rtqty * rtpricunit)
        rtlineamt: parseFloat(initialRtQty) * child.sopricunit,
        // ต้นทุนเฉลี่ย/หน่วยหลัก
        rtcstunit: child.socstunit,
        // หน่วยนับขาย
        untcode: child.untcode,
        //  		อัตราส่วน/หน่วยนับหลัก
        untconv: child.untconv,
        // จำนวนตามหน่วยนับหลัก (rtqty * untconv)}
        qty: parseFloat(initialRtQty) * child.untconv,
        rtrcode: initialRtRCode,
      };
    });

    return newRtDetail;
  }

  async createOrderReturnWithTransaction(
    createRtHeaderDto: CreateRTHeaderDto,
    saleOrderHeader: BlHeaderEntity,
    saleOrderChildren: BlDetailEntity[],
  ) {
    const queryRunner = this.myposConnection.createQueryRunner();

    // const posNo = createRtHeaderDto.pos_no || '1';
    // const warehouseCode = createRtHeaderDto.warehouse_code;

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const prepareCreateRtHeaderDto = await this.prepareCreateRtHeader(
        createRtHeaderDto,
        saleOrderHeader,
        saleOrderChildren,
      );

      const createRtHeader = await queryRunner.manager.insert(
        RtHeaderEntity,
        prepareCreateRtHeaderDto,
      );

      const { rth_pid } = createRtHeader.generatedMaps[0];

      if (!rth_pid) {
        throw new InternalServerErrorException('something wrong header id');
      }

      const getRtHeader = await queryRunner.manager.findOneOrFail(RtHeaderEntity, {
        rth_pid: rth_pid,
      });

      const prepareRtDetail = await this.prepareCreateRtDetail(saleOrderChildren, getRtHeader);

      await queryRunner.manager.insert(RtDetailEntity, prepareRtDetail);

      const getRtDetail = await queryRunner.manager.find(RtDetailEntity, {
        rth_pid: rth_pid,
      });

      await queryRunner.commitTransaction();

      return { ...getRtHeader, items: getRtDetail };
    } catch (error) {
      this.logger.error(error.code);
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException('something wrong');
    } finally {
      this.logger.log('end process create order return');
      await queryRunner.release();
    }
  }

  async updateOrderSaleWithTransaction(orderSaleId: number, updateBlHeaderDto: UpdateBlHeaderDto) {
    this.logger.log('running update order sale ' + orderSaleId);
    const { items, ...orderSaleHeader } = updateBlHeaderDto;
    const queryRunner = this.myposConnection.createQueryRunner();

    updateBlHeaderDto.soduedate = DateHelper.getDateTimeFormat00();
    // updateBlHeaderDto.soduedate = getDateTimeTZAsiaBangkok0();

    this.logger.log('item update');
    this.logger.log({ ...updateBlHeaderDto });

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [orderSale, orderSaleDetails] = await Promise.all([
        this.getOneBlHeader(orderSaleId),
        this.getAllDetailOrderSale(orderSaleId),
      ]);

      if (items && items.length > 0) {
        // update bl detail
        const updateDetail = orderSaleDetails.map(async (itemFormDb) => {
          const getItemForUpdate = items.find((i) => {
            return i.bld_pid == itemFormDb.bld_pid;
          });

          const { bld_pid, ...itemUpdate } = getItemForUpdate;

          let processItemUpdate = {
            ...itemUpdate,
          };

          if (parseFloat(itemUpdate.soqty) > -1) {
            const untconv = itemUpdate.untconv || itemFormDb.untconv;
            const sopricunit = itemUpdate.sopricunit || itemFormDb.sopricunit;
            const totalQty = parseFloat(itemUpdate.soqty) * parseFloat(untconv);
            const lineAmount = parseFloat(itemUpdate.soqty) * parseFloat(sopricunit);
            processItemUpdate = {
              ...process,
              qty: NumberUtils.numberFormat2digit(totalQty),
              solineamt: NumberUtils.numberFormat2digit(lineAmount),
            };
          }

          await queryRunner.manager.update(BlDetailEntity, { bld_pid: bld_pid }, processItemUpdate);
        });

        await Promise.all(updateDetail);
      }

      const [orderSaleDetailsAfterUpdate] = await Promise.all([
        this.getAllDetailOrderSale(orderSaleId),
      ]);

      const orderSaleAmount = orderSaleDetailsAfterUpdate.reduce(
        (sum, d) => parseFloat(d.solineamt) + sum,
        0.0,
      );
      const orderSaleDisc =
        parseFloat(orderSaleHeader.sodisc_bill) + parseFloat(orderSaleHeader.sodisc_score);

      const updateOrderSale = {
        ...orderSale,
        ...orderSaleHeader,
        soamount: orderSaleAmount.toFixed(2),
        sodisc: orderSaleDisc.toFixed(2),
        // soamount: NumberUtils.numberFormat2digit(orderSaleAmount),
        // // มูลค่าส่วนลดรวม
        // sodisc: NumberUtils.numberFormat2digit(orderSaleDisc),
      };

      await queryRunner.manager.save(BlHeaderEntity, updateOrderSale);

      const getOrderSaleLastAfterUpdate = await queryRunner.manager.findOne(
        BlHeaderEntity,
        {
          blh_pid: orderSaleId,
        },
        { relations: ['items'] },
      );

      await queryRunner.commitTransaction();

      return getOrderSaleLastAfterUpdate;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error);

      await queryRunner.rollbackTransaction();

      if (error.code === undefined || error.code === 404) {
        throw new NotFoundException('Id wrong');
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      this.logger.log('update order sale end process');
      await queryRunner.release();
    }
  }

  async updateOrderSaleDetail(orderSaleDetailId: number, updateBlDetailDto: UpdateBlDetailDto) {
    this.logger.log(`Update ${orderSaleDetailId}`);
    try {
      const orderSaleDetail = await this.blDetailRepository.findOneOrFail({
        where: { bld_pid: orderSaleDetailId },
      });

      if (!orderSaleDetail) {
        throw new NotFoundException('Id wrong');
      }

      const prepareParams = { ...orderSaleDetail, ...updateBlDetailDto };

      const responseUpdate = await this.blDetailRepository.save(prepareParams);

      return responseUpdate;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error);

      if (error.code === undefined || error.code === 404) {
        throw new NotFoundException('Id wrong');
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      this.logger.log('update order return detail end process');
    }
  }

  async updateOrderSaleDetailWithTransaction(
    orderSaleDetailId: number,
    updateBlDetailDto: UpdateBlDetailDto,
  ) {
    this.logger.log(`Update ${orderSaleDetailId}`);
    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      // cancel
      if (updateBlDetailDto.bldstatus === 'C' || updateBlDetailDto.solinetype === 'C') {
        updateBlDetailDto.bldstatus === 'C';
        updateBlDetailDto.solinetype = 'C';
        updateBlDetailDto.socanceltime = DateHelper.getTime();
        // updateBlDetailDto.socanceltime = getTimeTZAsiaBangkok();
      }

      const queryGetDetail = queryRunner.manager.findOneOrFail(BlDetailEntity, {
        where: { bld_pid: orderSaleDetailId },
      });
      const orderSaleDetail = await queryGetDetail;
      if (!orderSaleDetail) {
        throw new NotFoundException('Id wrong');
      }
      const queryGetHeader = queryRunner.manager.findOneOrFail(BlHeaderEntity, {
        where: { blh_pid: orderSaleDetail.blh_pid },
      });
      const orderSale = await queryGetHeader;

      const queryGetPromotionLineDiscount = queryRunner.manager.findOne(ItemLineDiscountEntity, {
        where: {
          ldgroup: updateBlDetailDto.solinetype,
          ldwhs: orderSale.sotowhs,
          ldstatus: 'O',
        },
      });
      const promotionLineDiscount = await queryGetPromotionLineDiscount;
      if (promotionLineDiscount) {
        this.logger.log('update line discount credit end process');

        const creditlimit =
          promotionLineDiscount.ldcreditlimit - parseFloat(updateBlDetailDto.sopricdisc);
        const prepareLineDiscountParams = {
          ldcreditlimit: creditlimit,
        };
        await queryRunner.manager.update(
          ItemLineDiscountEntity,
          { ldgroup: updateBlDetailDto.solinetype, ldwhs: orderSale.sotowhs },
          prepareLineDiscountParams,
        );
      }

      let prepareParams = { ...orderSaleDetail, ...updateBlDetailDto };
      // คำนวน Qty and amount

      this.logger.log('calucate update order sale detail');

      const qty = parseFloat(prepareParams.soqty) * parseFloat(prepareParams.untconv);
      this.logger.debug(
        `qty ${qty} from soqty ${prepareParams.soqty} untconv ${prepareParams.untconv}`,
      );
      const lineAmount = parseFloat(prepareParams.sopricunit);
      this.logger.debug(
        `lineAmount ${lineAmount} from soqty ${prepareParams.soqty} sopricunit ${prepareParams.sopricunit}`,
      );
      const lineDiscount = parseFloat(prepareParams.sopricdisc);
      this.logger.debug(`lineDiscount ${lineDiscount} from sopricdisc ${prepareParams.sopricdisc}`);
      const lineNetAmount = (lineAmount - lineDiscount) * parseFloat(prepareParams.soqty);
      this.logger.debug(
        `lineNetAmount ${lineNetAmount} from lineAmount ${lineAmount} lineDiscount ${lineDiscount}`,
      );

      prepareParams = {
        ...prepareParams,
        // qty: qty.toFixed(2),
        // solineamt: amount.toFixed(2),
        qty: NumberUtils.numberFormat2digit(qty) || '0.00',
        solineamt: NumberUtils.numberFormat2digit(lineNetAmount) || '0.00',
      };
      this.logger.log('after calculate qty and line amount');
      this.logger.debug({ ...prepareParams });

      const responseUpdate = await queryRunner.manager.save(BlDetailEntity, prepareParams);

      const newSoLineAmount = parseFloat(prepareParams.solineamt);
      const oldTotalAmount = parseFloat(orderSale.soamount) - lineNetAmount;
      const nextTotalAmount = oldTotalAmount + newSoLineAmount;

      const paramsUpdateHeader = {
        soamount: NumberUtils.numberFormat2digit(nextTotalAmount),
      };

      await queryRunner.manager.update(
        BlHeaderEntity,
        { blh_pid: orderSale.blh_pid },
        paramsUpdateHeader,
      );

      if (updateBlDetailDto.bldstatus === 'C') {
        const initialLineAmount = '0.00';
        const newSoLineAmount = parseFloat(initialLineAmount);
        const oldTotalAmount =
          parseFloat(orderSale.soamount) - parseFloat(orderSaleDetail.solineamt);
        const nextTotalAmount = oldTotalAmount + newSoLineAmount;

        const paramsUpdateHeader = {
          soamount: NumberUtils.numberFormat2digit(nextTotalAmount),
        };

        await queryRunner.manager.update(
          BlHeaderEntity,
          { blh_pid: orderSale.blh_pid },
          paramsUpdateHeader,
        );
      }

      const queryGetLastUpdate = queryRunner.manager.findOneOrFail(BlDetailEntity, {
        bld_pid: responseUpdate.bld_pid,
      });
      const resGetLastUpdate = await queryGetLastUpdate;

      await queryRunner.commitTransaction();

      return resGetLastUpdate;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error);

      await queryRunner.rollbackTransaction();

      if (error.code === undefined || error.code === 404) {
        throw new NotFoundException('Id wrong');
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      this.logger.log('update order return detail end process');
      await queryRunner.release();
    }
  }

  async prePaymentsWithTransaction(orderSaleId: number, updateBlHeaderDto: UpdateBlHeaderDto) {
    this.logger.log('running pre payment ' + orderSaleId);
    // const { items, ...orderSaleHeader } = updateBlHeaderDto;
    const queryRunner = this.myposConnection.createQueryRunner();
    updateBlHeaderDto.sostatus = 'U';
    updateBlHeaderDto.soduedate = DateHelper.getDateTimeFormat00();
    // updateBlHeaderDto.soduedate = getDateTimeTZAsiaBangkok0();

    this.logger.log('item update');
    this.logger.log({ ...updateBlHeaderDto });

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [orderSale, orderSaleDetails] = await Promise.all([
        this.getOneBlHeader(orderSaleId),
        this.getAllDetailOrderSale(orderSaleId),
      ]);

      this.logger.log('order sale');
      this.logger.log({ ...orderSale });

      const orderSaleDetailFilterStatus = orderSaleDetails.filter(
        (detail) => detail.bldstatus !== 'C',
      );

      const barcodes = orderSaleDetailFilterStatus.map((item) => {
        return item.iprod;
      });

      const duplicateBarcode = [...new Set(barcodes)];
      this.logger.log(barcodes);
      this.logger.log(duplicateBarcode);

      const queryUpdateQty = duplicateBarcode.map(async (barcode) => {
        await this.removeSameBarcodeInOrderToOneRow(queryRunner, orderSaleId, barcode);
      });
      await Promise.all(queryUpdateQty);
      this.logger.debug('queryUpdateQty: ' + queryUpdateQty);
      const [orderSaleDetailsAfterUpdate] = await Promise.all([
        this.getAllDetailOrderSale(orderSaleId),
      ]);
      this.logger.debug('orderSaleDetailsAfterUpdate: ' + orderSaleDetailsAfterUpdate);
      const orderSaleLineAmountToUpdate = orderSaleDetailsAfterUpdate.filter(
        (detail) => detail.bldstatus !== 'C',
      );
      this.logger.debug('orderSaleLineAmountToUpdate: ' + orderSaleLineAmountToUpdate);
      const orderSaleAmount = orderSaleLineAmountToUpdate.reduce(
        (sum, d) => parseFloat(d.solineamt) + sum,
        0.0,
      );
      this.logger.debug('orderSaleAmount: ' + orderSaleAmount);
      const orderSaleDisc = parseFloat(orderSale.sodisc_bill) + parseFloat(orderSale.sodisc_score);
      this.logger.debug('cal orderSaleDisc: ' + orderSaleDisc);
      const updateOrderSale = {
        ...orderSale,
        // ...orderSaleHeader,
        soamount: NumberUtils.numberFormat2digit(orderSaleAmount),
        // มูลค่าส่วนลดรวม
        sodisc: NumberUtils.numberFormat2digit(orderSaleDisc),
      };
      this.logger.debug('save orderSaleDisc: ' + updateOrderSale);
      await queryRunner.manager.save(BlHeaderEntity, updateOrderSale);

      const getOrderSaleLastAfterUpdate = await queryRunner.manager.findOne(
        BlHeaderEntity,
        {
          blh_pid: orderSaleId,
        },
        { relations: ['items'] },
      );

      await queryRunner.commitTransaction();

      return getOrderSaleLastAfterUpdate;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error);

      await queryRunner.rollbackTransaction();

      if (error.code === undefined || error.code === 404) {
        throw new NotFoundException('Id wrong');
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      this.logger.log('pre payment end process');
      await queryRunner.release();
    }
  }

  async paymentsWithTransaction(orderSaleId: number, updateBlHeaderDto: UpdateBlHeaderDto) {
    updateBlHeaderDto.sostatus = 'U';
    updateBlHeaderDto.blh_link = 'U';
    updateBlHeaderDto.soclosetime = DateHelper.getTime();
    // updateBlHeaderDto.soclosetime = getTimeTZAsiaBangkok();
    updateBlHeaderDto.soduedate = DateHelper.getDateTimeFormat00();
    // updateBlHeaderDto.soduedate = getDateTimeTZAsiaBangkok0();

    this.logger.log('running payment ' + orderSaleId);
    const { items, ...orderSaleHeader } = updateBlHeaderDto;
    const queryRunner = this.myposConnection.createQueryRunner();

    this.logger.log('payment item update');
    this.logger.log({ ...updateBlHeaderDto });

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [orderSale, orderSaleDetails] = await Promise.all([
        this.getOneBlHeader(orderSaleId),
        this.getAllDetailOrderSale(orderSaleId),
      ]);

      // calculate tax
      const afterDiscount = NumberUtils.numberFormat2digit(
        parseFloat(orderSale.soamount) - parseFloat(orderSale.sodisc),
      );

      const calculateInsideTax = (7.0 * parseFloat(afterDiscount)) / 107.0;

      const taxAmount = NumberUtils.numberFormat2digit(calculateInsideTax);
      const productAmount = NumberUtils.numberFormat2digit(
        parseFloat(afterDiscount) - parseFloat(taxAmount),
      );
      const netAmountWithTax = NumberUtils.numberFormat2digit(
        parseFloat(productAmount) + parseFloat(taxAmount),
      );

      orderSaleHeader.soafterdisc = afterDiscount;
      orderSaleHeader.soprodamt = productAmount;
      orderSaleHeader.sotax = taxAmount;
      orderSaleHeader.sonetamt = netAmountWithTax;

      // const [orderSaleDetailsAfterUpdate] = await Promise.all([
      //   this.getAllDetailOrderSale(orderSaleId),
      // ]);

      // const orderSaleLineAmountToUpdate = orderSaleDetailsAfterUpdate.filter(
      //   (detail) => detail.bldstatus !== 'C',
      // );
      // const orderSaleAmount = orderSaleLineAmountToUpdate.reduce(
      //   (sum, d) => parseFloat(d.solineamt) + sum,
      //   0.0,
      // );
      // const orderSaleDisc =
      //   parseFloat(orderSale.sodisc_bill) + parseFloat(orderSale.sodisc_score);

      const updateOrderSale = {
        ...orderSale,
        ...orderSaleHeader,
        // soamount: NumberUtils.numberFormat2digit(orderSaleAmount),
        // มูลค่าส่วนลดรวม
        // sodisc: NumberUtils.numberFormat2digit(orderSaleDisc),
      };

      await queryRunner.manager.save(BlHeaderEntity, updateOrderSale);

      // re-balance member score
      const customer = await queryRunner.manager.findOne(CustomerEntity, {
        cstcode: updateOrderSale.cstcode,
      });
      const scoreExchange = Number(customer.score_aval) - Number(orderSale.score_use);
      if (!scoreExchange) throw new InternalServerErrorException('Something wrong score exchange');
      if (scoreExchange < 0)
        throw new InternalServerErrorException('Something wrong score exchange over balance');
      await queryRunner.manager.save(CustomerEntity, { score_aval: scoreExchange });

      const getOrderSaleLastAfterUpdate = await queryRunner.manager.findOne(
        BlHeaderEntity,
        {
          blh_pid: orderSaleId,
        },
        { relations: ['items'] },
      );

      await queryRunner.commitTransaction();

      return getOrderSaleLastAfterUpdate;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error);

      await queryRunner.rollbackTransaction();

      if (error.code === undefined || error.code === 404) {
        throw new NotFoundException('Id wrong');
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      this.logger.log('payment end process');
      await queryRunner.release();
    }
  }

  private async removeSameBarcodeInOrderToOneRow(
    queryRunner: QueryRunner,
    orderId: number,
    barcode: string,
  ) {
    const getItemIds = queryRunner.manager
      .createQueryBuilder(BlDetailEntity, 'bld')
      .select('bld.bld_pid', 'bld_pid')
      .addSelect('bld.iprod', 'iprod')
      .addSelect('bld.untconv', 'untconv')
      .addSelect('bld.sopricunit', 'sopricunit')
      .addSelect('bld.untcode', 'untcode')
      .addSelect('bld.solinetype', 'solinetype')
      .addSelect('bld.sopricdisc', 'sopricdisc')
      .addSelect('bld.soqty', 'soqty')
      .where('bld.blh_pid = :order_id', {
        order_id: orderId,
      })
      .andWhere('bld.iprod = :barcode', { barcode: barcode })
      .orderBy('bld.soserlno', 'ASC')
      // .groupBy('bld')
      .getRawMany();

    const items = await getItemIds;
    // this.logger.debug({ ...items });
    const typeOfBarcode = items.map((item) => item.solinetype);
    // this.logger.debug('typeOfBarcode');
    // this.logger.debug({ ...typeOfBarcode });
    const allTypeOfBarcode = [...new Set(typeOfBarcode)];
    this.logger.debug('allTypeOfBarcode');
    this.logger.debug({ ...allTypeOfBarcode });
    // const itemsTypeN = items.filter((item) => item.solinetype === 'N');

    // this.logger.debug('itemsTypeN');
    // this.logger.debug({ ...itemsTypeN });

    const computed = allTypeOfBarcode.map(async (type) => {
      // ถ้า type D ไม่ต้อง รวม type
      if (type === 'D') {
        this.logger.log(' type of barcode is D not merge type');
        return;
      }

      const itemsSameType = items.filter((i) => i.solinetype === type);
      const sumQtySameType = itemsSameType.reduce((sum, i) => sum + parseFloat(i.soqty), 0.0);

      const firstItemId = itemsSameType[0].bld_pid;
      const untconv = itemsSameType[0].untconv;
      const sopricunit = itemsSameType[0].sopricunit;
      const sopricdisc = itemsSameType[0].sopricdisc;
      const soqty = sumQtySameType;

      this.logger.debug('itemsSameType');
      this.logger.debug({ ...itemsSameType });

      this.logger.debug('soqty');
      this.logger.debug(soqty);

      if (itemsSameType.length > 1) {
        const itemsToRemove = itemsSameType.filter((item) => item.bld_pid !== firstItemId);
        // this.logger.debug('itemsToRemove');
        // this.logger.debug({ ...itemsToRemove });

        const itemIdsToRemove = itemsToRemove.map((itemRemove) => itemRemove.bld_pid);
        this.logger.debug('item to remove');
        this.logger.debug({ ...itemIdsToRemove });
        // ลบตัวซ้ำ
        await queryRunner.manager.delete(BlDetailEntity, {
          bld_pid: In(itemIdsToRemove),
        });
      }

      const totalQty = parseFloat(soqty) * parseFloat(untconv);
      const lineAmount = parseFloat(soqty) * (parseFloat(sopricunit) - parseFloat(sopricdisc));

      const prepareParams = {
        soqty: NumberUtils.numberFormat2digit(soqty),
        qty: NumberUtils.numberFormat2digit(totalQty),
        solineamt: NumberUtils.numberFormat2digit(lineAmount),
      };

      // อัพเดต soqty
      await queryRunner.manager.update(BlDetailEntity, { bld_pid: firstItemId }, prepareParams);
    });

    await Promise.all(computed);
  }

  async getOrderSaleRunningNo(
    warehouseCode: string,
    posNo?: string,
    runningType = 'BL',
  ): Promise<{ '@sdccurrun': string; '@mdcresetdte': string }> {
    if (!warehouseCode) throw new NotFoundException(`warehouse code ${warehouseCode} not found`);
    if (!posNo) throw new NotFoundException(`pos no ${posNo} not found`);

    try {
      this.logger.log('get running online from db');
      const getRunningOnline = await this.myposConnection.query(
        `SELECT dccurrun, dcresetdte, dccode FROM running_online WHERE dcwhs = ? AND dccode = ? AND dcposno = ?`,
        [warehouseCode, runningType, posNo],
      );

      const runningOnline = getRunningOnline[0];
      this.logger.debug({ ...runningOnline });

      if (!runningOnline) {
        const callRunning = await this.myposConnection.query('CALL usp_document_running(?, ?, ?)', [
          warehouseCode,
          runningType,
          posNo,
        ]);

        return callRunning[0];
      }

      const todayDateTime = DateHelper.getDateTimeFormat();
      // const todayDateTime = DateUtils.getDateTimeNowFormat();
      const lastDatetime = DateHelper.getDateTimeFormat(runningOnline.dcresetdte);
      // const lastDatetime = DateUtils.getDateTimeNowFormat(runningOnline.dcresetdte);

      const isDateBefore = DateHelper.isBefore(lastDatetime, todayDateTime);

      // check last datetime
      if (isDateBefore) {
        this.logger.log('date not today,  update date is today');
        await this.myposConnection.query(
          `UPDATE running_online SET dccurrun = ?, dcresetdte = ? WHERE dcwhs = ? AND dccode = ? AND dcposno = ?`,
          ['0', todayDateTime, warehouseCode, runningType, posNo],
        );
      }

      const callRunning = await this.myposConnection.query('CALL usp_document_running(?, ?, ?)', [
        warehouseCode,
        runningType,
        posNo,
      ]);

      this.logger.log('next running no');

      return callRunning[0];
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }
}
