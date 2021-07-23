import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Logger,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { CustomersService } from './customers.service';
import {
  CreateCustomerDto,
  QueryAllCustomers,
  QueryAllCustomersBranches,
} from './dto/request.dto';
import { CustomerBranchesService } from './services/customer-branches/customer-branches.service';

@Controller('customers')
export class CustomersController {
  private logger = new Logger(CustomersController.name);

  constructor(
    private customersService: CustomersService,
    private customerBranchesService: CustomerBranchesService,
  ) {}

  @Get('/')
  async getAllCustomers(@Query() query: QueryAllCustomers) {
    const countAllCustomer = 100;
    this.logger.log('get all customer ' + countAllCustomer + ' item');
    const option: BaseOptionParam = { take: +query.limit || countAllCustomer };
    const [allCustomers] = await Promise.all([
      this.customersService.getAllCustomers(option),
    ]);
    return { total: countAllCustomer, customers: allCustomers };
  }

  @Get('/search')
  async searchWarehouses(
    @Query('q') q: string,
    @Query('name') name: string,
    @Query('personal_id') personal_id: string,
    @Query('phone_no') phone_no: string,
    @Query('employee_code') employee_code: string,
    @Query() query: QueryAllCustomers,
    @Query('filter') filter: string,
  ) {
    const option: BaseOptionParam = {
      take: +query.limit || 10,
      skip: +query.offset || 0,
    };

    if (q) {
      this.logger.log('search query ' + q);

      if (filter === 'phone_no') {
        if (q.length === 10) {
          const customers = await this.customersService.searchCustomersByCode(
            q,
            option,
          );
          return { customers: customers };
        }
      }

      if (filter === 'employee_code') {
        if (q.length === 5) {
          const customers = await this.customersService.searchCustomersByCode(
            q,
            option,
          );
          return { customers: customers };
        }
      }
      const customers = await this.customersService.searchCustomers(q, option);
      return { customers: customers };
    }

    if (phone_no) {
      if (phone_no.length !== 10) {
        throw new BadRequestException('phone_no wrong format 10 digit');
      }
      const customers = await this.customersService.searchCustomersByCode(
        phone_no,
        option,
      );
      return { customers: customers };
    }

    if (employee_code) {
      if (employee_code.length !== 5) {
        throw new BadRequestException('employee code wrong format 5 digit');
      }
      const customers = await this.customersService.searchCustomersByCode(
        employee_code,
        option,
      );
      return { customers: customers };
    }

    if (name) {
      this.logger.log('search query name ' + name);
      const customers = await this.customersService.searchCustomerByName(name);
      return { customers: customers };
    }
    if (personal_id) {
      this.logger.log('search query personal_id ' + personal_id);
      const customers = await this.customersService.searchCustomerByPersonalId(
        personal_id,
      );
      return { customers: customers };
    }

    throw new BadRequestException(
      'query wrong or invalid. query has [q,name, personal_id,employee_code,phone_no]',
    );
  }

  @Get('/branches')
  async getAllCustomersBranches(@Query() query: QueryAllCustomersBranches) {
    const countAllCustomersBranches = 100;
    this.logger.log(
      'get all customer branches' + countAllCustomersBranches + ' item',
    );
    const option: BaseOptionParam = {
      take: +query.limit || countAllCustomersBranches,
    };
    const [allCustomersBranches] = await Promise.all([
      this.customerBranchesService.getAllCustomerBranches(option),
    ]);
    return {
      total: countAllCustomersBranches,
      branches: allCustomersBranches,
    };
  }

  @Get('/ages')
  async getAllAge() {
    return { ages: await this.customersService.getAllAge() };
  }
  @Get('/genders')
  async getAllGender() {
    return { genders: await this.customersService.getAllGender() };
  }
  @Get('/groups')
  async getAllGroup() {
    return { groups: await this.customersService.getAllGroup() };
  }
  @Get('/occupations')
  async getAllOccupation() {
    return { occupations: await this.customersService.getAllOccupation() };
  }
  @Get('/religions')
  async getAllReligion() {
    return { religions: await this.customersService.getAllReligion() };
  }
  @Get('/titles')
  async getAllTitle() {
    return { titles: await this.customersService.getAllTitle() };
  }
  @Get('/types')
  async getAllType() {
    return { types: await this.customersService.getAllType() };
  }

  @Get('/:customer_code')
  async getOneCustomer(@Param('customer_code') customer_code: string) {
    const numbersOnly = /^[0-9]+$/;
    if (!customer_code.match(numbersOnly)) {
      throw new BadRequestException('param wrong');
    }

    this.logger.log('get customer code ' + customer_code);

    const customer = await this.customersService.getOneCustomer(customer_code);
    return customer;
  }

  @Get('/:customer_code/branches')
  async getAllCustomersBranchesWithCustomer(
    @Param('customer_code') customerCode: string,
  ) {
    this.logger.log(
      'get all customer branches with customer code ' + customerCode,
    );
    const [allCustomersBranches] = await Promise.all([
      this.customerBranchesService.getAllBranchesWithCustomer(customerCode),
    ]);
    return {
      total: allCustomersBranches.length,
      branches: allCustomersBranches,
    };
  }

  @Post('/')
  @HttpCode(201)
  async createCustomer(@Body() body: CreateCustomerDto) {
    this.logger.log('create customer ' + JSON.stringify(body));
    return this.customersService.createCustomer(body);
  }

  @Put('/')
  async updateCustomer(@Body() body: any) {
    this.logger.log('update customer ' + JSON.stringify(body));
  }
}
