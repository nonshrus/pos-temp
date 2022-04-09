import { Injectable, Logger } from '@nestjs/common';
import { Connection, Not } from 'typeorm';
import { UserXunRepository } from './repositories/user-xun.repository';
import { EmployeeRepository } from './repositories/employee.repository';

@Injectable()
export class UsersService {
  private logger = new Logger(UsersService.name);

  constructor(
    private myposConnection: Connection,
    private userXunRepository: UserXunRepository,
    private employeeRepository: EmployeeRepository,
  ) {}

  async getOneUser(uname: string) {
    return this.userXunRepository.findOne({ uname: uname });
  }

  async getUserPublic(username: string) {
    return this.userXunRepository.findOne(
      { uname: username },
      { select: ['uname', 'ufname', 'uwhs'] },
    );
  }

  async getOneUserForCashier(uname: string) {
    return this.userXunRepository.findOne({ uname: uname, ulevel: 'M' });
  }

  async getOneUserByLogin(uname: string, upword: string, uwhs: string) {
    return this.userXunRepository.findOne({
      uname: uname,
      upword: upword,
      uwhs: uwhs,
      uactive: 'Y',
    });
  }

  async getUsersByWarehouse(uwhs: string) {
    return this.userXunRepository.find({ uwhs: uwhs, uactive: 'Y' });
  }

  async getAllCashierByWarehouse(uwhs: string) {
    const cashiers = await this.userXunRepository.find({
      uwhs: uwhs,
      uactive: 'Y',
      ulevel: Not('S'),
    });
    return cashiers.map((cashier) => {
      const { ...c } = cashier;
      return c;
    });
  }

  async getEmployeesByWarehouse(uwhs: string) {
    return this.employeeRepository.find({
      where: { zw_code: uwhs },
      select: ['ze_code', 'ze_name', 'ze_level'],
    });
  }
}
