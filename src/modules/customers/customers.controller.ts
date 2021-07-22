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
  ) {
    if (q) {
      this.logger.log('search query ' + q);
      const customers = await this.customersService.searchCustomers(q);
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
      'query wrong or invalid. query has [q,name, personal_id]',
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
