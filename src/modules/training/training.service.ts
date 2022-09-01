import { Injectable, Logger } from '@nestjs/common';
import { Connection, In, Repository } from 'typeorm';
import { BlDetailRepository } from '../bills/repositories/bl-detail.repository';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { BiHeaderRepository } from '../invoices/repositories/bi-detail.repository';
import { BiDetailRepository } from '../invoices/repositories/bi-header.repository';
import { RtDetailRepository } from '../order-returns/repositories/rt-detail.repository';
import { RtHeaderRepository } from '../order-returns/repositories/rt-header.repository';
import {
  getDateTimeTZAsiaBangkok0,
} from 'src/utils/date';

@Injectable()
export class TrainingService {
  private logger = new Logger(TrainingService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly blHeaderRepository: BlHeaderRepository,
    private readonly blDetailRepository: BlDetailRepository,
    private readonly rtHeaderRepository: RtHeaderRepository,
    private readonly rtDetailRepository: RtDetailRepository,
    private readonly biHeaderRepository: BiHeaderRepository,
    private readonly biDetailRepository: BiDetailRepository
  ) { }

  async deleteBlByWarehousrCode(warehouseCode: string) {
    const bill = await this.blHeaderRepository.find({
      select: ['sono'],
      where: { sotowhs: warehouseCode, sodate: getDateTimeTZAsiaBangkok0() },
    });
    const saleOrders = bill.map(b => b.sono);
    await this.blDetailRepository.delete({ sono: In(saleOrders) })
    await this.blHeaderRepository.delete({ sono: In(saleOrders) });
    return true;
  }

  async deleteRtByWarehousrCode(warehouseCode: string) {
    const rtBill = await this.rtHeaderRepository.find({
      select: ['rtno'],
      where: { rttowhs: warehouseCode, rtdate: getDateTimeTZAsiaBangkok0() },
    });
    const saleOrders = rtBill.map(b => b.rtno);
    await this.rtDetailRepository.delete({ rtno: In(saleOrders) });
    await this.rtHeaderRepository.delete({ rtno: In(saleOrders) });
    return true;
  }

  async deleteBiByWarehousrCode(warehouseCode: string) {
    const biBill = await this.biHeaderRepository.find({
      select: ['bino'],
      where: { bitowhs: warehouseCode, bidate: getDateTimeTZAsiaBangkok0() },
    });
    const saleOrders = biBill.map(b => b.bino);
    await this.biDetailRepository.delete({ bino: In(saleOrders) });
    await this.biHeaderRepository.delete({ bino: In(saleOrders) });
    return true;
  }

  async deleteRunningOnlineByWarehousrCode(warehouseCode: string) {
    return this.myposConnection.query(`DELETE FROM  running_online WHERE dcwhs = ?`, [
      warehouseCode,
    ]);
  }

  async deleteWhsddByWarehousrCode(warehouseCode: string) {
    return this.myposConnection.query(`DELETE FROM whsdd WHERE whsddno = ?`, [
      warehouseCode,
    ]);
  }

  async deleteWhsddccfdByWarehousrCode(warehouseCode: string) {
    return this.myposConnection.query(`DELETE FROM whsdd_ccfd WHERE ccfdwhs = ?`, [
      warehouseCode,
    ]);
  }

  async deleteWhsddccfhByWarehousrCode(warehouseCode: string) {
    return this.myposConnection.query(`DELETE FROM whsdd_ccfh WHERE ccfhwhs = ?`, [
      warehouseCode,
    ]);
  }

  async deleteWhsddshsryByWarehousrCode(warehouseCode: string) {
    return this.myposConnection.query(`DELETE FROM whsdd_shsry WHERE shsrywhs = ?`, [
      warehouseCode,
    ]);
  }

  async updateCreditByWarehouseCode(warehouseCode: string) {
    return this.myposConnection.query(
      `UPDATE item_line_discount SET ldcreditlimit = 10000 WHERE ldwhs = ?`,
      [warehouseCode]
    );
  }
}
