import { Injectable, Logger } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { Connection } from 'typeorm';
import { BlDetailRepository } from './repositories/bl-detail.repository';
import { BlHeaderRepository } from './repositories/bl-header.repository';
import { RtHeaderRepository } from './repositories/rt-header.repository';
import { SaveBlHeaderDto } from './dto/save-bl-header-request.dto.js';
import { SaveBlDetailDto } from './dto/save-bl-detail-request.dto.js';
import { BlHeaderEntity } from './entities/bl-header.entity';
import { BlDetailEntity } from './entities/bl-detail.entity';
import { getDateTimeTZAsiaBangkok, getDateTZAsiaBangkok } from 'src/utils/date';

@Injectable()
export class BillsService {
  private logger = new Logger(BillsService.name);

  constructor(
    private myposConnection: Connection,
    private blHeaderRepository: BlHeaderRepository,
    private blDetailRepository: BlDetailRepository,
    private rtHeaderRepository: RtHeaderRepository,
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
      .where('item.sotowhs = :sotowhs', { sotowhs: '991' })
      .where('DATE(item.sodate) = DATE(:datenow)', {
        datenow: getDateTZAsiaBangkok(),
      })
      .getRawOne();
    return count;
  }

  async getAllBlHeaderByWHSCodeAndCashier(sotowhs: string, uname: string) {
    const bill = await this.blHeaderRepository
      .createQueryBuilder('item')
      .where('item.sotowhs = :sotowhs', { sotowhs: '991' })
      .andWhere('item.sostatus = "U"')
      .andWhere('item.uname = :uname', { uname: uname })
      .andWhere('DATE(item.sodate) = DATE(:datenow)', {
        datenow: getDateTZAsiaBangkok(),
      })
      .getMany();
    return bill;
  }

  async getAllBlHeaderByWHSCodeAndCashierAndDate(sotowhs: string, uname: string, date: string) {
    const bill = await this.blHeaderRepository
      .createQueryBuilder('item')
      .where('item.sotowhs = :sotowhs', { sotowhs: '991' })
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

  async countBlHeaderByWHSCode(sotowhs: string) {
    const { count } = await this.blHeaderRepository
      .createQueryBuilder('item')
      .select('count(item.blh_pid)', 'count')
      .where('item.sotowhs = :sotowhs', { sotowhs: '991' })
      .where('DATE(item.sodate) = DATE(:datenow)', {
        datenow: getDateTZAsiaBangkok(),
      })
      .getRawOne();
    return count;
  }

  async getAllBlDetail(option: BaseOptionParam = { take: 100 }) {
    return this.blDetailRepository.find({
      ...option,
      order: {
        bld_pid: 'DESC',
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

  async saveBlHeader(saveBlHeaderDto: any): Promise<any> {
    // !FIXME: SaveBlHeaderDto
    const insert: any = {
      ...saveBlHeaderDto,
    };

    return this.blHeaderRepository.save(insert);
  }

  async updateBlHeader(
    billId: string,
    updateBlHeaderDto: SaveBlHeaderDto,
  ): Promise<any> {
    // !FIXME: updateBLHeaderDto
    const update: any = {
      blh_pid: billId,
      ...updateBlHeaderDto,
    };

    return this.blHeaderRepository.save(update);
  }

  async saveBlDetail(saveBlDetailDto: SaveBlDetailDto): Promise<any> {
    const insert: BlDetailEntity = {
      ...saveBlDetailDto,
    };
    return this.blDetailRepository.insert(insert);
  }

  async saveListBlDetail(saveBlListDetailDto: SaveBlDetailDto[]) {
    // return (
    //   this.blDetailRepository
    //     .createQueryBuilder('d')
    //     .insert()
    //     // .into(BlDetailEntity)
    //     .values(saveBlListDetailDto)
    //     .execute()
    // );
    return this.blDetailRepository.save(saveBlListDetailDto);
  }

  async updateBlDetail(
    billDetailId: string,
    updateBlDetailDto: SaveBlDetailDto,
  ): Promise<any> {
    const update: BlDetailEntity = {
      bld_pid: billDetailId,
      ...updateBlDetailDto,
    };

    return this.blDetailRepository.save(update);
  }

  async searchBlHeader(fields: BlHeaderEntity, option: BaseOptionParam) {
    return this.blHeaderRepository.find({ where: fields, ...option });
  }

  async searchBlHeaderWarehouse(warehouseCode: string) {
    const currentDate = getDateTimeTZAsiaBangkok();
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
      .andWhere('blh.sostatus = "N"')
      .andWhere('DATE(blh.sodate) = DATE(:current_date)', {
        current_date: currentDate,
      })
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
      // .leftJoin('c.item_barcode', 'ib')
      // .leftJoin('ib.item', 'i')
      // .addSelect('ib.barcode')
      // .addSelect('ib.parcode')
      // .leftJoin('c.item', 'i')
      // .addSelect('i.idesc')
      .where('bl_header.sono LIKE :sono', { sono })
      .getOne();
    return bills;
  }

  async getOneReturnBill() {
    return '';
  }

  async getAllReturnBill() {
    return '';
  }

  async createReturnBill() {
    return '';
  }

  async updateReturnBill() {
    return '';
  }
}
