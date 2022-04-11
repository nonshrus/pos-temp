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
import { RtHeaderRepository } from '../order-returns/repositories/rt-header.repository';
import { RtDetailRepository } from '../order-returns/repositories/rt-detail.repository';
import { CreateRTHeaderDto } from './dto/create-rt-header-request.dto';
import NumberUtils from 'src/utils/number';
import { RtHeaderEntity } from '../order-returns/entities/rt-header.entity';
import { RtDetailEntity } from '../order-returns/entities/rt-detail.entity';
import { UpdateBlDetailDto } from './dto/update-bl-detail.dto';
import { UpdateBlHeaderDto } from './dto/update-bl-header.dto';
import { CreateBlDetailDto } from './dto/create-bl-detail.dto';
import { RunningService } from '../running/running.service';
import { DateHelper } from '../../helpers/date.helper';
import { CustomerEntity } from '../customers/entities/customer.entity';
import { NumberHelper } from 'src/helpers/number.helper';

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

    const newRtDetail = saleOrderChildren.map((item, index) => {
      const rtserlno = NumberUtils.numberFormatPrefix000(index + 1);
      return {
        rth_pid: newRtHeader.rth_pid, // rt_header [FK]
        rtno: newRtHeader.rtno, // เลขที่ใบรับคืน
        iprod: item.iprod, // รหัสสินค้า (item)
        rtserlno: rtserlno, //  Line No Sequence ("###")
        rtqty: initialRtQty, //  		จำนวนรับคืน ตามหน่วยขาย
        rtpricunit: item.sopricunit, //  		ราคาขาย/หน่วยขาย
        rtpricdisc: item.sopricdisc, //		ส่วนลด/หน่วยขาย (ส่วนลดเป็นบาท)
        rtlineamt: parseFloat(initialRtQty) * parseFloat(item.sopricunit), //  		มูลค่าสินค้า (rtqty * rtpricunit)
        rtcstunit: item.socstunit, // ต้นทุนเฉลี่ย/หน่วยหลัก
        untcode: item.untcode, // หน่วยนับขาย
        untconv: item.untconv, //  		อัตราส่วน/หน่วยนับหลัก
        qty: parseFloat(initialRtQty) * parseFloat(item.untconv), // จำนวนตามหน่วยนับหลัก (rtqty * untconv)}
        rtrcode: initialRtRCode,
        rtlinetype: item.solinetype, // ประเภทรายการ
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
