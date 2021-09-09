import { Injectable, Logger } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { Connection } from 'typeorm';
import { UserXunRepository } from './repositories/user-xun.repository';

@Injectable()
export class UsersService {
  private logger = new Logger(UsersService.name);

  constructor(
    private myposConnection: Connection,
    private userXunRepository: UserXunRepository,
  ) {}

  async getOneUser(uname: string) {
    return this.userXunRepository.findOne({ uname: uname });
  }

  async getOneUserForCashier(uname: string) {
    return this.userXunRepository.findOne({ uname: uname, ulevel: 'M' });
  }

  async getOneUserByLogin(uname: string, upword: string, uwhs: string) {
    return this.userXunRepository.findOne({ uname: uname, upword: upword, uwhs: uwhs, uactive: 'Y' });
  }

  async getUsersByWarehouse(uwhs: string) {
    return this.userXunRepository.find({ uwhs: uwhs, uactive: 'Y' });
  }
}
