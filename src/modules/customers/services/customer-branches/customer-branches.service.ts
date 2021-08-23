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
    const filterBy = { customerCode: customerCode, active: 'Y' };
    return this.customerBranchesRepository
      .createQueryBuilder('cb')
      .select('cb.cstcode')
      .addSelect('cb.cstbcode')
      .addSelect('cb.cstbname')
      .addSelect('cb.cstbadd_no')
      .addSelect('cb.cstbadd_alley')
      .addSelect('cb.cstbadd_street')
      .addSelect('cb.cstbadd_moo')
      .addSelect('cb.tmbn_code')
      .addSelect('cb.ampr_code')
      .addSelect('cb.prvn_code')
      .addSelect('cb.cstbtel')
      .addSelect('cb.cstbactive')
      .leftJoin('cb.tambon', 'tambon')
      .addSelect('tambon.tmbn_code')
      .addSelect('tambon.tmbn_name')
      .addSelect('tambon.tmbn_zipcode')
      .leftJoin('cb.amphur', 'amphur')
      .addSelect('amphur.ampr_code')
      .addSelect('amphur.ampr_name')
      .leftJoin('cb.province', 'province')
      .addSelect('province.prvn_code')
      .addSelect('province.prvn_name')
      .where('cb.cstcode = :customerCode AND cb.cstbactive = :active', filterBy)
      .getMany();

    return this.customerBranchesRepository.find({
      relations: ['tambon'],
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
    return this.customerBranchesRepository.insert(createCustomerBranchDto);
  }
}
