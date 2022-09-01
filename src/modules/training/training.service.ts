import { Injectable, Logger } from '@nestjs/common';
import { Connection, Repository } from 'typeorm';
import { BlDetailRepository } from '../bills/repositories/bl-detail.repository';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { BiHeaderRepository } from '../invoices/repositories/bi-detail.repository';
import { BiDetailRepository } from '../invoices/repositories/bi-header.repository';
import { RtDetailRepository } from '../order-returns/repositories/rt-detail.repository';
import { RtHeaderRepository } from '../order-returns/repositories/rt-header.repository';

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
  ) {}

  async deleteBlByWarehousrCode(warehouseCode: string) {
    const bill = await this.blHeaderRepository.findOne({
      select: ['sono'],
      where: { sotowhs: warehouseCode },
    });

    await this.blDetailRepository.delete({ sono: bill.sono });
    await this.blHeaderRepository.delete({ sotowhs: warehouseCode });
    return true;
  }

  async deleteRtByWarehousrCode(warehouseCode: string) {
    const rtBill = await this.rtHeaderRepository.findOne({
      select: ['rtno'],
      where: { rttowhs: warehouseCode },
    });

    await this.rtDetailRepository.delete({ rtno: rtBill.rtno });
    await this.rtHeaderRepository.delete({ rttowhs: warehouseCode });
    return true;
  }

  async deleteBiByWarehousrCode(warehouseCode: string) {
    const biBill = await this.biHeaderRepository.findOne({
      select: ['bino'],
      where: { bitowhs: warehouseCode },
    });

    await this.biDetailRepository.delete({ bino: biBill.bino });
    await this.biHeaderRepository.delete({ bitowhs: warehouseCode });
    return true;
  }

  async deleteRunningOnlineByWarehousrCode(warehouseCode: string) {
    return this.myposConnection.query(`DELETE FROM  running_online WHERE dcwhs = ?`, [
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
