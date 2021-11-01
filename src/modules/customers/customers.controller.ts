import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { DateHelper } from 'src/helpers/date.helper';
import { CustomersService } from './customers.service';
import {
  CreateCustomerBranchDto,
  CreateCustomerDto,
  QueryAllCustomers,
  QueryAllCustomersBranches,
} from './dto/request.dto';

@Controller('customers')
export class CustomersController {
  private logger = new Logger(CustomersController.name);

  constructor(private customersService: CustomersService) {}

  @Get('/')
  async getAllCustomers(@Query() query: QueryAllCustomers) {
    const countAllCustomer = 100;
    this.logger.log('get all customer ' + countAllCustomer + ' item');
    const option: BaseOptionParam = { take: +query.limit || countAllCustomer };
    const [allCustomers] = await Promise.all([this.customersService.getAllCustomers(option)]);
    return { total: countAllCustomer, customers: allCustomers };
  }

  @Get('/count')
  async count(@Query('customer_code') customerCode: string) {
    const countOrderSale = await this.customersService.countOrderSaleByCustomer(customerCode);
    const countOrderReturn = await this.customersService.countOrderReturnByCustomer(customerCode);
    const countTaxInvioce = await this.customersService.countTaxInvoiceByCustomer(customerCode);
    this.logger.debug('count order sales ' + countOrderSale);
    this.logger.debug('count order return ' + countOrderReturn);
    this.logger.debug('count tax invoice ' + countTaxInvioce);
    return {
      order_sale: countOrderSale,
      order_return: countOrderReturn,
      tax_invoice: countTaxInvioce,
    };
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
          const customers = await this.customersService.searchCustomersByCode(q, option);
          return { customers: customers };
        }
      }

      if (filter === 'employee_code') {
        if (q.length === 5) {
          const customers = await this.customersService.searchCustomersByCode(q, option);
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
      const customers = await this.customersService.searchCustomersByCode(phone_no, option);
      return { customers: customers };
    }

    if (employee_code) {
      if (employee_code.length !== 5) {
        throw new BadRequestException('employee code wrong format 5 digit');
      }
      const customers = await this.customersService.searchCustomersByCode(employee_code, option);
      return { customers: customers };
    }

    if (name) {
      this.logger.log('search query name ' + name);
      const customers = await this.customersService.searchCustomerByName(name);
      return { customers: customers };
    }
    if (personal_id) {
      this.logger.log('search query personal_id ' + personal_id);
      const customers = await this.customersService.searchCustomerByPersonalId(personal_id);
      return { customers: customers };
    }

    throw new BadRequestException(
      'query wrong or invalid. query has [q,name, personal_id,employee_code,phone_no]',
    );
  }

  @Get('/branches')
  async getAllCustomersBranches(@Query() query: QueryAllCustomersBranches) {
    const countAllCustomersBranches = 100;
    this.logger.log('get all customer branches' + countAllCustomersBranches + ' item');
    const option: BaseOptionParam = {
      take: +query.limit || countAllCustomersBranches,
    };
    const [allCustomersBranches] = await Promise.all([
      this.customersService.getAllCustomerBranches(option),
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
  async getAllCustomersBranchesWithCustomer(@Param('customer_code') customerCode: string) {
    this.logger.log('get all customer branches with customer code ' + customerCode);
    const [allCustomersBranches] = await Promise.all([
      this.customersService.getAllBranchesWithCustomer(customerCode),
    ]);
    return {
      total: allCustomersBranches.length,
      branches: allCustomersBranches,
    };
  }

  @Post('/')
  @HttpCode(201)
  async createCustomer(@Body() createCustomerDto: CreateCustomerDto) {
    this.logger.log('create new customer');
    this.logger.log({ ...createCustomerDto });
    const dateDCFormat = DateHelper.getDateDC();
    const createCustomerBranchDto: CreateCustomerBranchDto = {
      cstcode: createCustomerDto.cstcode,
      cstbcode: '00000',
      cstbname: 'สำนักงานใหญ่',
      cstbadd_no: createCustomerDto.cstadd_no || '-',
      cstbadd_alley: createCustomerDto.cstadd_alley || '-',
      cstbadd_street: createCustomerDto.cstadd_street || '-',
      cstbadd_moo: createCustomerDto.cstadd_moo || '-',
      tmbn_code: createCustomerDto.tmbn_code || '00',
      ampr_code: createCustomerDto.ampr_code || '00',
      prvn_code: createCustomerDto.prvn_code || '00',
      cstbtel: createCustomerDto.csttel || '001',
      cstbupdate: dateDCFormat,
      // cstbactive: 'Y',
    };

    this.logger.debug(createCustomerBranchDto);

    try {
      const newCustomer = await this.customersService.createCustomer(createCustomerDto);
      await this.customersService.createCustomerBranch(createCustomerBranchDto);

      const customer = await this.customersService.getOneCustomerMore(newCustomer.cstcode);

      return {
        message: 'create customer success',
        data: customer,
      };
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException(error.message);
    }
  }

  @Post('/:customer_code/branches')
  @HttpCode(201)
  async createCustomerBranch(
    @Param('customer_code') customerCode: string,
    @Body() createCustomerBranchDto: CreateCustomerBranchDto,
  ) {
    const [customer] = await Promise.all([this.customersService.getOneCustomer(customerCode)]);

    if (!createCustomerBranchDto.cstcode && !customer) {
      throw new BadRequestException('Invalid wrong cstcode or param customer_code not empty');
    }

    const dateDCFormat = DateHelper.getDateDC();

    createCustomerBranchDto = {
      ...createCustomerBranchDto,
      cstcode: customer.cstcode,
      cstbupdate: dateDCFormat,
    };

    this.logger.log('create customer branch' + JSON.stringify(createCustomerBranchDto));

    try {
      await this.customersService.createCustomerBranch(createCustomerBranchDto);

      return {
        message: 'create customer branch success',
      };
    } catch (error) {
      this.logger.error(error);
      if (error.code === 'ER_DUP_ENTRY') {
        throw new InternalServerErrorException(error.message);
      }
      throw new BadRequestException(error.message);
    }
  }

  @Put('/:customer_code')
  async updateCustomer(
    @Body() updateCustomerDto: CreateCustomerDto,
    @Param('customer_code') customer_code: string,
  ) {
    this.logger.log('update customer ' + JSON.stringify(updateCustomerDto));
    this.logger.log('update customer code ' + customer_code);

    const [customer] = await Promise.all([this.customersService.getOneCustomer(customer_code)]);

    const updateCustomerJson = { ...customer, ...updateCustomerDto };

    try {
      const updateCustomer = await this.customersService.updateCustomer(updateCustomerJson);
      return { message: 'update customer success', customer: updateCustomer };
    } catch (error) {
      this.logger.error(error);
      if (error.code === 'ER_DUP_ENTRY') {
        throw new InternalServerErrorException(error.message);
      }
      throw new BadRequestException(error.message);
    }
  }

  @Put('/:customer_code/branches/:customer_branch_code')
  async updateCustomerBranch(
    @Body() updateCustomerBranchDto: CreateCustomerBranchDto,
    @Param('customer_code') customerCode: string,
    @Param('customer_branch_code') customerBranchCode: string,
  ) {
    this.logger.log('update customer code ' + customerCode);
    this.logger.log('update customer ' + JSON.stringify(updateCustomerBranchDto));

    const [customer, customerBranch] = await Promise.all([
      this.customersService.getOneCustomer(customerCode),
      this.customersService.getOneBranchesWithCustomer(customerCode, customerBranchCode),
    ]);

    if (!updateCustomerBranchDto.cstcode && !customer) {
      throw new BadRequestException('Invalid wrong cstcode or param customer_code not empty');
    }
    if (!customerBranch) {
      throw new NotFoundException('Invalid wrong customer branch not found');
    }

    const dateDCFormat = DateHelper.getDateDC();

    updateCustomerBranchDto = {
      ...updateCustomerBranchDto,
      cstcode: customer.cstcode,
      cstbcode: customerBranch.cstbcode,
      cstbupdate: dateDCFormat,
    };

    try {
      const updateCustomer = await this.customersService.updateCustomerBranch(
        customer.cstcode,
        customerBranchCode,
        updateCustomerBranchDto,
      );

      const getNewCustomerBranch = await this.customersService.getOneBranchesWithCustomer(
        customer.cstcode,
        customerBranchCode,
      );

      if (updateCustomer.affected < 1) {
        throw new BadRequestException('customer branch not change');
      }

      return {
        message: 'update customer branch success',
        customer_branch: getNewCustomerBranch,
      };
    } catch (error) {
      this.logger.error(error);
      if (error.code === 'ER_DUP_ENTRY') {
        throw new InternalServerErrorException(error.message);
      }

      if (error.code === 404) {
        throw new NotFoundException(error.message);
      }

      throw new BadRequestException(error.message);
    }
  }

  @Delete('/:customer_code')
  async removeOneCustomer(@Param('customer_code') customerCode: string) {
    try {
      this.logger.log(`remove customer ${customerCode}`);
      await this.customersService.removeOneCustomerWithTransaction(customerCode);
      this.logger.log('Customer removed successfully');

      return {
        message: 'Customer removed successfully',
      };
    } catch (error) {
      this.logger.error(error.status);
      this.logger.error(error.message);
      if (error.status === 400) throw new BadRequestException(error.message);
      if (error.status === 404) throw new NotFoundException(error.message);
      throw new InternalServerErrorException(error.message);
    }
  }

  @Delete('/:customer_code/branches/:customer_branch_code')
  async removeOneCustomerBranch(
    @Param('customer_code') customerCode: string,
    @Param('customer_branch_code') customerBranchCode: string,
  ) {
    this.logger.log(
      `remove customer ${customerCode} and customer branch code ${customerBranchCode}`,
    );
    try {
      const removeCustomerBranch = await this.customersService.removeOneCustomerBranch(
        customerCode,
        customerBranchCode,
      );
      this.logger.log('Customer branch removed successfully');
      this.logger.log({ ...removeCustomerBranch });
      return {
        message: 'Customer branch removed successfully',
      };
    } catch (error) {
      this.logger.error(error.status);
      this.logger.error(error.message);
      if (error.status === 400) throw new BadRequestException(error.message);
      if (error.status === 404) throw new NotFoundException(error.message);
      throw new InternalServerErrorException(error.message);
    }
  }
}
