import { Injectable, Logger } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { Connection } from 'typeorm';
import { BlDetailRepository } from './repositories/bl-detail.repository';
import { BlHeaderRepository } from './repositories/bl-header.repository';
import { SaveBlHeaderDto } from './dto/save-bl-header-request.dto.js';
import { SaveBlDetailDto } from './dto/save-bl-detail-request.dto.js';
import { BlHeaderEntity } from './entities/bl-header.entity';
import { BlDetailEntity } from './entities/bl-detail.entity';

@Injectable()
export class BillsService {
  private logger = new Logger(BillsService.name);

  constructor(
    private myposConnection: Connection,
    private blHeaderRepository: BlHeaderRepository,
    private blDetailRepository: BlDetailRepository,
  ) {}

  async getAllBlHeader(option: BaseOptionParam = { take: 100 }) {
    return this.blHeaderRepository.find({ ...option });
  }

  async getOneBlHeader(blh_pid: number) {
    return this.blHeaderRepository.findOne({ blh_pid: blh_pid });
  }

  async getAllBlHeaderByWHSCode(sotowhs: string) {
    const date = new Date();
    const { count } = await this.blHeaderRepository
      .createQueryBuilder('item')
      .select('count(item.blh_pid)', 'count')
      .where('item.sotowhs = :sotowhs', { sotowhs: '991' })
      .where('DATE(item.sodate) = DATE(:datenow)', { datenow: date })
      .getRawOne();
    return count;
  }

  async getAllBlDetail(option: BaseOptionParam = { take: 100 }) {
    return this.blDetailRepository.find({ ...option });
  }

  async getOneBlDetail(bld_pid: number) {
    return this.blDetailRepository.findOne({ bld_pid: bld_pid });
  }

  async getChildsBlHeader(blh_pid: number) {
    return this.blDetailRepository.find({ blh_pid: blh_pid });
  }

  async saveBlHeader(saveBlHeaderDto: SaveBlHeaderDto): Promise<any> {
    const insert: BlHeaderEntity = {
      ...saveBlHeaderDto,
    };
    return this.blHeaderRepository.insert(insert);
  }

  async updateBlHeader(
    billId: string,
    updateBlHeaderDto: SaveBlHeaderDto,
  ): Promise<any> {
    const update: BlHeaderEntity = {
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

  async searchBlHeaderSono(sono: string, option: BaseOptionParam) {
    // const bills = await this.blHeaderRepository
    //   .createQueryBuilder('bl_header')
    //   .leftJoinAndSelect('bl_header.childs', 'childs')
    //   .where('bl_header.sono LIKE :sono', { sono })
    //   .getMany();
    // return bills;
    return this.blHeaderRepository.find({
      where: { sono },
      ...option,
      relations: ['childs'],
    });
  }
}
