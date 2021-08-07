import { Injectable, Logger } from '@nestjs/common';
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
  ) {}

  async getAllCustomers(
    option: BaseOptionParam = { take: 20 },
  ): Promise<CustomerEntity[]> {
    return this.customerRepository.find({ ...option });
  }

  async getOneCustomer(customerCode: string): Promise<CustomerEntity> {
    return this.customerRepository.findOne({ cstcode: customerCode });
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
}
