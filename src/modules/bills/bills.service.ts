import { Injectable, Logger } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { Connection } from 'typeorm';
import { BlDetailRepository } from './repositories/bl-detail.repository';
import { BlHeaderRepository } from './repositories/bl-header.repository';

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

  async getAllBlDetail(option: BaseOptionParam = { take: 100 }) {
    return this.blDetailRepository.find({ ...option });
  }

  async getOneBlDetail(bld_pid: number) {
    return this.blDetailRepository.findOne({ bld_pid: bld_pid });
  }

  async getChildsBlHeader(blh_pid: number) {
    return this.blDetailRepository.find({ blh_pid: blh_pid });
  }
}
