import { Injectable, Logger } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { Connection } from 'typeorm';
import { BlDetailRepository } from './repositories/bl-detail.repository';
import { BlHeaderRepository } from './repositories/bl-header.repository';
import { SaveBlHeaderDto } from './dto/save-bl-header-request.dto.js';
import { BlHeaderEntity } from './entities/bl-header.entity';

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
    const { count } = await this.blHeaderRepository
      .createQueryBuilder('item')
      .select("count(item.blh_pid)", "count")
      .where('item.sotowhs = :sotowhs', { sotowhs: "991" })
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

  async saveBlHeader(
    SaveBlHeaderDto: SaveBlHeaderDto,
  ): Promise<any> {
    const insert: BlHeaderEntity = {
      ...SaveBlHeaderDto,
    };
     this.logger.log(
      ' body ' + JSON.stringify(insert),
    );
    return this.blHeaderRepository.insert(insert);
  }
}
