import { Injectable, Logger } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { getDateTZAsiaBangkok } from 'src/utils/date';
import { Connection } from 'typeorm';
import { CreateCustomerBranchDto } from '../../dto/request.dto';
import { CustomerBranchEntity } from '../../entities/customer-branch.entity';
import { CustomerBranchRepository } from '../../repositories/customer-branch.repository';

@Injectable()
export class CustomerBranchesService {
  private logger = new Logger(CustomerBranchesService.name);

  constructor(
    private myposConnection: Connection,
    private customerBranchesRepository: CustomerBranchRepository,
  ) {}

  // ดึงข้อมูลสาขาของลูกค้าทั้งหมด
  async getAllCustomerBranches(
    option: BaseOptionParam = { take: 20 },
  ): Promise<CustomerBranchEntity[]> {
    this.logger.log('service get all customer branches');
    return this.customerBranchesRepository.find({ ...option });
  }

  // ดึงข้อมูลสาขาของลูกค้ารายคน
  async getAllBranchesWithCustomer(
    customerCode: string,
    option: BaseOptionParam = { take: 20 },
  ): Promise<CustomerBranchEntity[]> {
    this.logger.log('service get all customer branches with customer');
    const filterBy = { cstcode: customerCode };
    return this.customerBranchesRepository.find({
      where: filterBy,
      ...option,
    });
  }

  // นับจำนวนข้อมูลสาขาของลูกค้ารายคน
  async countAllBranchesWithCustomer(customerCode: string): Promise<number> {
    this.logger.log('service count all customer branches with customer');
    const filterBy = { cstcode: customerCode };
    return this.customerBranchesRepository.count({
      where: filterBy,
    });
  }

  // นับจำนวนข้อมูลสาขาของลูกค้าทั้งหมด
  async countAllCustomerBranches(): Promise<number> {
    this.logger.log('service count all customer branches with customer');
    return this.customerBranchesRepository.count();
  }

  async createCustomerBranch(createCustomerBranchDto: CreateCustomerBranchDto) {
    createCustomerBranchDto.cstbupdate = getDateTZAsiaBangkok();
    return this.customerBranchesRepository.save(createCustomerBranchDto);
  }
}
