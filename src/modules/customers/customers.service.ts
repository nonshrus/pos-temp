import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { BaseOptionParam } from 'src/common/query';
import { Connection, Repository } from 'typeorm';
import { CustomerFilter } from './dto/customers.dto';
import { CustomerEntity } from './entities/customer.entity';

@Injectable()
export class CustomersService {
  private logger = new Logger(CustomersService.name);

  constructor(
    private myposConnection: Connection,
    @InjectRepository(CustomerEntity)
    private customerRepository: Repository<CustomerEntity>,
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
    filter: CustomerFilter = { cstactive: 'Y' },
  ) {
    // searchQuery: ใช้ค้นหาชื่อหรือเบอร์โทร

    this.logger.log('search ' + searchQuery);
    const search = await this.customerRepository
      .createQueryBuilder('customer')
      .where(
        'customer.cstcode LIKE :cstcode OR customer.cstname LIKE :cstname AND cstactive = :cstactive',
        {
          cstcode: '%' + searchQuery + '%',
          cstname: '%' + searchQuery + '%',
          cstactive: filter.cstactive,
        },
      )
      .take(option.take)
      .getMany();
    return search;
  }
  async countAllCustomers() {
    return this.customerRepository.count();
  }
}
