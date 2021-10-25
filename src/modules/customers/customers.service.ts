import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { getDateDC } from '../../utils/date';
import { Connection } from 'typeorm';
import { CustomerFilter } from './dto/customers.dto';
import { CreateCustomerBranchDto, CreateCustomerDto } from './dto/request.dto';
import { CustomerEntity } from './entities/customer.entity';
import { CustomerAgeRepository } from './repositories/customer-age.repository';
import { CustomerGenderRepository } from './repositories/customer-gender.repository';
import { CustomerGroupRepository } from './repositories/customer-group.repository';
import { CustomerOccupationRepository } from './repositories/customer-occupation.repository';
import { CustomerReligionRepository } from './repositories/customer-religion.entity';
import { CustomerTitleRepository } from './repositories/customer-title.repository';
import { CustomerTypeRepository } from './repositories/customer-type.repository';
import { CustomerRepository } from './repositories/customer.repository';
import { CustomerBranchRepository } from './repositories/customer-branch.repository';
import { CustomerBranchEntity } from './entities/customer-branch.entity';

@Injectable()
export class CustomersService {
  private logger = new Logger(CustomersService.name);

  constructor(
    private myposConnection: Connection,
    private customerRepository: CustomerRepository,
    private customerAgeRepository: CustomerAgeRepository,
    private customerGenderRepository: CustomerGenderRepository,
    private customerGroupRepository: CustomerGroupRepository,
    private customerOccupationRepository: CustomerOccupationRepository,
    private customerReligionRepository: CustomerReligionRepository,
    private customerTitleRepository: CustomerTitleRepository,
    private customerTypeRepository: CustomerTypeRepository,
    private customerBranchesRepository: CustomerBranchRepository,
  ) {}

  async getAllCustomers(option: BaseOptionParam = { take: 20 }): Promise<CustomerEntity[]> {
    return this.customerRepository.find({ ...option });
  }

  async getOneCustomer(customerCode: string): Promise<CustomerEntity> {
    return this.customerRepository.findOne({ cstcode: customerCode });
  }

  async getOneCustomerMore(customerCode: string): Promise<CustomerEntity> {
    return this.customerRepository.findOne(
      { cstcode: customerCode },
      {
        relations: [
          'title',
          'customer_branch',
          'customer_group',
          'customer_type',
          'customer_gender',
          'customer_religion',
          'customer_occupation',
        ],
      },
    );
  }

  async searchCustomers(
    searchQuery: string,
    option: BaseOptionParam = { take: 10 },
    filter: CustomerFilter = { active: 'Y' },
  ) {
    // searchQuery: ใช้ค้นหาชื่อหรือเบอร์โทร

    this.logger.log('search ' + searchQuery);
    const search = await this.customerRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.title', 'title')
      .leftJoinAndSelect('customer.customer_group', 'customer_group')
      .leftJoinAndSelect('customer.customer_type', 'customer_type')
      .leftJoinAndSelect('customer.customer_gender', 'customer.customer_gender')
      .leftJoinAndSelect('customer.customer_religion', 'customer_religion')
      .leftJoinAndSelect('customer.customer_occupation', 'customer_occupation')
      .where(
        'customer.cstcode LIKE :cstcode OR customer.cstname LIKE :cstname AND cstactive = :cstactive',
        {
          cstcode: '%' + searchQuery + '%',
          cstname: '%' + searchQuery + '%',
          cstactive: filter.active,
        },
      )
      .take(option.take)
      .getMany();
    return search;
  }

  async searchCustomersByCode(
    searchQuery: string,
    option: BaseOptionParam = { take: 10 },
    filter: CustomerFilter = { active: 'Y' },
  ) {
    // searchQuery: ใช้ค้นหาชื่อหรือเบอร์โทร

    this.logger.log('search ' + searchQuery);
    const search = await this.customerRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.title', 'title')
      .leftJoinAndSelect('customer.customer_group', 'customer_group')
      .leftJoinAndSelect('customer.customer_type', 'customer_type')
      .leftJoinAndSelect('customer.customer_gender', 'customer.customer_gender')
      .leftJoinAndSelect('customer.customer_religion', 'customer_religion')
      .leftJoinAndSelect('customer.customer_occupation', 'customer_occupation')
      .where('customer.cstcode LIKE :cstcode AND cstactive = :cstactive', {
        cstcode: searchQuery,
        cstactive: filter.active,
      })
      .take(option.take)
      .getMany();
    return search;
  }

  async searchCustomersByPhoneNo(
    phoneNo: string,
    option: BaseOptionParam = { take: 10 },
    filter: CustomerFilter = { active: 'Y' },
  ) {
    // phoneNo: เบอร์โทร

    this.logger.log('search ' + phoneNo);
    const search = await this.customerRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.title', 'title')
      .leftJoinAndSelect('customer.customer_group', 'customer_group')
      .leftJoinAndSelect('customer.customer_type', 'customer_type')
      .leftJoinAndSelect('customer.customer_gender', 'customer.customer_gender')
      .leftJoinAndSelect('customer.customer_religion', 'customer_religion')
      .leftJoinAndSelect('customer.customer_occupation', 'customer_occupation')
      .where('customer.cstcode = :cstcode AND cstactive = :cstactive', {
        cstcode: phoneNo,
        cstactive: filter.active,
      })
      .take(option.take)
      .getMany();
    return search;
  }

  async countAllCustomers() {
    return this.customerRepository.count();
  }

  async searchCustomerByPersonalId(personalId: string) {
    const customer = await this.customerRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.title', 'title')
      .leftJoinAndSelect('customer.customer_group', 'customer_group')
      .leftJoinAndSelect('customer.customer_type', 'customer_type')
      .leftJoinAndSelect('customer.customer_gender', 'customer.customer_gender')
      .leftJoinAndSelect('customer.customer_religion', 'customer_religion')
      .leftJoinAndSelect('customer.customer_occupation', 'customer_occupation')
      .where('customer.csttaxid LIKE :csttaxid', { csttaxid: personalId })
      .limit(1)
      .getMany();
    return customer;
    //   return this.customerRepository.find({
    //     where: { csttaxid: personalId },
    //     take: 1,
    // });
  }

  async searchCustomerByName(fullname: string) {
    const customer = await this.customerRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.title', 'title')
      .leftJoinAndSelect('customer.customer_group', 'customer_group')
      .leftJoinAndSelect('customer.customer_type', 'customer_type')
      .leftJoinAndSelect('customer.customer_gender', 'customer_gender')
      .leftJoinAndSelect('customer.customer_religion', 'customer_religion')
      .leftJoinAndSelect('customer.customer_occupation', 'customer_occupation')
      .where('customer.cstname LIKE :cstname', { cstname: `%${fullname}%` })
      .orderBy('customer.cstname')
      .getMany();
    return customer;
  }

  async getAllAge() {
    return this.customerAgeRepository.find();
  }

  async getAllGender() {
    return this.customerGenderRepository.find();
  }

  async getAllGroup() {
    return this.customerGroupRepository.find();
  }

  async getAllOccupation() {
    return this.customerOccupationRepository.find();
  }

  async getAllReligion() {
    return this.customerReligionRepository.find();
  }

  async getAllTitle() {
    return this.customerTitleRepository.find();
  }

  async getAllType() {
    return this.customerTypeRepository.find();
  }

  async createCustomer(createCustomerDto: CreateCustomerDto) {
    createCustomerDto.cstmemdate = getDateDC();
    createCustomerDto.cstupdate = getDateDC();
    return this.customerRepository.save(createCustomerDto);
  }

  async updateCustomer(createCustomerDto: CreateCustomerDto) {
    createCustomerDto.cstmemdate = getDateDC();
    createCustomerDto.cstupdate = getDateDC();
    return this.customerRepository.save(createCustomerDto);
  }

  // ดึงข้อมูลสาขาของลูกค้าทั้งหมด
  async getAllCustomerBranches(
    option: BaseOptionParam = { take: 20 },
  ): Promise<CustomerBranchEntity[]> {
    this.logger.log('service get all customer branches');
    return this.customerBranchesRepository.find({ ...option });
  }

  // ดึงข้อมูลสาขาของลูกค้ารายคน
  async getOneBranchesWithCustomer(
    customerCode: string,
    customerBranchCode: string,
  ): Promise<CustomerBranchEntity> {
    return this.customerBranchesRepository.findOne({
      cstcode: customerCode,
      cstbcode: customerBranchCode,
    });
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
    createCustomerBranchDto.cstbupdate = getDateDC();
    return this.customerBranchesRepository.insert(createCustomerBranchDto);
  }

  async updateCustomerBranch(
    customerCode: string,
    customerBranchCode: string,
    updateCustomerBranchDto: CreateCustomerBranchDto,
  ) {
    updateCustomerBranchDto.cstbupdate = getDateDC();
    return this.customerBranchesRepository.update(
      { cstcode: customerCode, cstbcode: customerBranchCode },
      updateCustomerBranchDto,
    );
  }

  async removeOneCustomer(customerCode: string) {
    return this.customerRepository.delete({ cstcode: customerCode });
  }

  async removeOneCustomerWithTransaction(customerCode: string) {
    this.logger.log(`start process remove customer ${customerCode}`);
    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      await queryRunner.manager.delete(CustomerBranchEntity, {
        cstcode: customerCode,
      });
      await queryRunner.manager.delete(CustomerEntity, { cstcode: customerCode });
      await queryRunner.commitTransaction();
      this.logger.log(`remove customer and customer branch ${customerCode} successfully`);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(error);
    } finally {
      this.logger.log(`end process remove customer ${customerCode}`);
      await queryRunner.release();
    }
  }

  async removeOneCustomerBranch(customerCode: string, customerBranchCode: string) {
    return this.customerBranchesRepository.delete({
      cstcode: customerCode,
      cstbcode: customerBranchCode,
    });
  }
}
