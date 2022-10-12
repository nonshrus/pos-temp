import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { isPhoneNumber } from '../../helpers';
import { CommonHttpException } from '../../common/common-http.exception';
import { BaseOptionParam } from '../../common/query';
import { QueryOption } from '../../common/query-option';
import { DateHelper } from '../../helpers/date.helper';
import { CustomersService } from './customers.service';
import {
  CreateCustomerBranchDto,
  CreateCustomerDto,
  QueryAllCustomers,
  QueryAllCustomersBranches,
} from './dto';
import { UpdateCustomerBranchDto } from './dto/update-customer-branch.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CustomerBranchEntity } from './entities/customer-branch.entity';
import { CustomerEntity } from './entities/customer.entity';

@Controller('customers')
export class CustomersController {
  private logger = new Logger(CustomersController.name);

  constructor(private customersService: CustomersService) {}

  @Get('/')
  async getAllCustomers(@Query() query: QueryAllCustomers) {
    const initQueryLimit = 100;
    const initQueryOffset = 0;
    let initQuerySort = 'ASC';
    let initQuerySortField = 'cstname';

    if (query.order) {
      const order = query.order.split(':');
      initQuerySort = order[1].toUpperCase();
      initQuerySortField = order[0];
    }

    const option: BaseOptionParam = {
      skip: +query.offset || initQueryOffset,
      take: +query.limit || initQueryLimit,
      order: {
        [initQuerySortField]: initQuerySort,
        cstmemdate: 'DESC',
      },
    };

    const [allCustomers] = await Promise.all([this.customersService.getAllCustomers(option)]);
    const countCustomers = allCustomers.length;
    return { total: countCustomers, customers: allCustomers };
  }

  @Get('/count')
  async count(@Query('customer_code') customerCode: string) {
    const countOrderSale = await this.customersService.countOrderSaleByCustomer(customerCode);
    const countOrderReturn = await this.customersService.countOrderReturnByCustomer(customerCode);
    const countTaxInvioce = await this.customersService.countTaxInvoiceByCustomer(customerCode);

    this.logger.log(
      `count order sales ${countOrderSale}, count order return ${countOrderReturn}, count tax invoice ${countTaxInvioce}, `
    );

    return {
      order_sale: countOrderSale,
      order_return: countOrderReturn,
      tax_invoice: countTaxInvioce,
    };
  }

  @Get('/search')
  @UsePipes(new ValidationPipe({ transform: true }))
  async searchQuery(
    @Query('q') q: string,
    @Query('name') name: string,
    @Query('personal_id') personal_id: string,
    @Query('owner_code') owner_code: string,
    @Query('phone_no') phone_no: string,
    @Query('employee_code') employee_code: string,
    @Query() query: QueryAllCustomers,
    @Query() queryOption: QueryOption,
    @Query('filter') filter: string
  ) {
    let initQuerySort = 'ASC';
    let initQuerySortField = 'cstname';

    if (query.order) {
      const order = query.order.split(':');
      initQuerySort = order[1].toUpperCase();
      initQuerySortField = order[0];
    }

    const option: BaseOptionParam = {
      take: +query.limit || 10,
      skip: +query.offset || 0,
      order: {
        ['customer.' + initQuerySortField]: initQuerySort,
        ['customer.cstmemdate']: 'DESC',
      },
    };

    // const queryOption: QueryOption = { page: , pageSize };
    queryOption.page ??= 1;
    queryOption.pageSize ??= 10;

    if (q) {
      this.logger.log('search query ' + q);

      if (filter === 'phone_no') {
        if (q.length === 10) {
          const customers = await this.customersService.searchCustomersByCode(q, option);
          return { customers: customers, data: customers };
        }
      }

      if (filter === 'employee_code') {
        if (q.length === 5) {
          const customers = await this.customersService.searchCustomersByCode(q, option);
          return { customers: customers, data: customers };
        }
      }
      const customers = await this.customersService.searchCustomers(q, option);
      return { customers: customers, data: customers };
    }

    if (owner_code) {
      const customers = await this.customersService.searchCustomersByOwnerCode(owner_code, option);
      return { customers: customers, data: customers };
    }

    if (phone_no) {
      if (phone_no.length !== 10) {
        throw new BadRequestException('phone_no wrong format 10 digit');
      }
      const customers = await this.customersService.searchCustomersByCode(phone_no, option);
      return { customers: customers, data: customers };
    }

    if (employee_code) {
      if (employee_code.length !== 5) {
        throw new BadRequestException('employee code wrong format 5 digit');
      }
      const customers = await this.customersService.searchCustomersByCode(employee_code, option);
      return { customers: customers, data: customers };
    }

    if (name) {
      this.logger.log('Search query name ' + name);
      const customers = await this.customersService.searchCustomerByName(name, queryOption);
      return { customers: customers, data: customers };
    }
    if (personal_id) {
      this.logger.log('search query personal_id ' + personal_id);
      const customers = await this.customersService.searchCustomerByPersonalId(personal_id);
      return { customers: customers, data: customers };
    }

    throw new BadRequestException(
      'query wrong or invalid. query has [q,name, personal_id,employee_code,phone_no]'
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
    this.logger.log('get one customer by ' + customer_code);
    try {
      const numbersOnly = /^[0-9]+$/;
      if (!customer_code.match(numbersOnly)) {
        throw new BadRequestException(`customer code is ${customer_code} wrong format`);
      }
      const customer = await this.customersService.getOneCustomer(customer_code);

      if (!customer) {
        throw new NotFoundException(`not found customer by ${customer_code}`);
      }

      return customer;
    } catch (error) {
      throw new CommonHttpException(error);
    }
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
  @UsePipes(new ValidationPipe({ transform: true }))
  async createCustomer(@Body() createCustomerDto: CreateCustomerDto) {
    this.logger.log(`---> New customer Starting <--- : ${JSON.stringify(createCustomerDto)}`);
    // const isCustomerNumber = this.customersService.isCustomerNumber(customerCode);
    // const isPhoneNumber = this.customersService.isPhoneNumber(customerCode);

    if (
      createCustomerDto?.cstcode &&
      createCustomerDto?.cstcode.length > 0 &&
      !isPhoneNumber(createCustomerDto.cstcode)
    ) {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          errorCode: 'invalid_customer',
          message: `Member reference ${createCustomerDto.cstcode} is not phone`,
        },
        HttpStatus.BAD_REQUEST
      );
    }

    if (
      createCustomerDto?.ref_mem_code &&
      createCustomerDto?.ref_mem_code.length > 0 &&
      !isPhoneNumber(createCustomerDto.ref_mem_code)
    ) {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          errorCode: 'invalid_ref_member',
          message: `Member reference ${createCustomerDto?.ref_mem_code} is not phone`,
        },
        HttpStatus.BAD_REQUEST
      );
    }

    // return createCustomerDto;
    // const dateDCFormat = DateHelper.getDateDC();
    // const createCustomerBranchDto: CreateCustomerBranchDto = {
    //   cstcode: createCustomerDto.cstcode,
    //   cstbcode: '00000',
    //   cstbname: 'สำนักงานใหญ่',
    //   cstbadd_no: createCustomerDto.cstadd_no || '-',
    //   cstbadd_alley: createCustomerDto.cstadd_alley || '-',
    //   cstbadd_street: createCustomerDto.cstadd_street || '-',
    //   cstbadd_moo: createCustomerDto.cstadd_moo || '-',
    //   tmbn_code: createCustomerDto.tmbn_code || '00',
    //   ampr_code: createCustomerDto.ampr_code || '00',
    //   prvn_code: createCustomerDto.prvn_code || '00',
    //   cstbtel: createCustomerDto.csttel || '001',
    //   cstbupdate: dateDCFormat,
    // };

    try {
      const newCustomer = await this.customersService.createCustomer(createCustomerDto);
      // await this.customersService.createCustomerBranch(createCustomerBranchDto);

      // const customer = await this.customersService.getOneCustomerMore(newCustomer.cstcode);

      return {
        message: 'create customer success',
        data: newCustomer,
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            errorCode: 'exist_customer',
            message: `Customer: ${createCustomerDto.cstcode} is exist`,
          },
          HttpStatus.CONFLICT
        );
      }
      throw new CommonHttpException(error);
    } finally {
      this.logger.log('---> New customer Finished <---');
    }
  }

  @Post('/:customer_code/branches')
  async createCustomerBranch(
    @Param('customer_code') customerCode: string,
    @Body() createCustomerBranchDto: CreateCustomerBranchDto
  ) {
    const customer = await this.customersService.getOneCustomer(customerCode);
    if (!customer) {
      throw new NotFoundException('not found customer please re-check param customer_code');
    }
    if (!createCustomerBranchDto.cstbcode) {
      throw new BadRequestException('Invalid wrong cstcode not empty');
    }

    const dateDCFormat = DateHelper.getDateDC();

    createCustomerBranchDto = {
      ...createCustomerBranchDto,
      cstcode: customer.cstcode,
      cstbupdate: dateDCFormat,
    };

    this.logger.log('create customer branch' + JSON.stringify(createCustomerBranchDto));

    try {
      const customerCreate = await this.customersService.createCustomerBranch(
        createCustomerBranchDto
      );

      this.logger.log({ ...customerCreate });

      return {
        message: 'create customer branch success',
        customer: customerCreate,
      };
    } catch (error) {
      throw new CommonHttpException(error);
    }
  }

  @Put('/:customer_code')
  async updateCustomer(
    @Param('customer_code') customer_code: string,
    @Body() updateCustomerDto: UpdateCustomerDto
  ) {
    this.logger.log('update customer by code ' + customer_code);
    // this.logger.log({ ...updateCustomerDto });

    const customer = await this.customersService.getOneCustomer(customer_code);

    if (!customer) {
      throw new NotFoundException(`not found customer by ${customer_code} please re-check`);
    }

    if (updateCustomerDto.csttype === 'นิติบุคคล') {
      updateCustomerDto.cstbthd = null;
    }

    const updateCustomerJson: CustomerEntity = { ...customer, ...updateCustomerDto };

    try {
      const updateCustomer = await this.customersService.updateCustomerWithTransaction(
        customer_code,
        updateCustomerJson
      );
      return {
        message: 'update customer successfully',
        customer: updateCustomer,
      };
    } catch (error) {
      throw new CommonHttpException(error);
    }
  }

  @Put('/:customer_code/branches/:customer_branch_code')
  async updateCustomerBranch(
    @Param('customer_code') customerCode: string,
    @Param('customer_branch_code') customerBranchCode: string,
    @Body() updateCustomerBranchDto: UpdateCustomerBranchDto
  ) {
    this.logger.log(`update customer ${customerCode}  branch ${customerBranchCode}`);
    this.logger.log({ ...updateCustomerBranchDto });

    const [customer, customerBranch] = await Promise.all([
      this.customersService.getOneCustomer(customerCode),
      this.customersService.getOneBranchesWithCustomer(customerCode, customerBranchCode),
    ]);

    if (!customer) {
      throw new NotFoundException(`customer ${customerCode} not found`);
    }
    if (!customerBranch) {
      throw new NotFoundException(`customer branch ${customerBranchCode} not found`);
    }

    const dateDCFormat = DateHelper.getDateDC();

    const updateCustomerBranch: CustomerBranchEntity = {
      ...updateCustomerBranchDto,
      cstcode: customerBranch.cstcode,
      cstbcode: customerBranch.cstbcode,
      cstbupdate: dateDCFormat,
    };

    try {
      const customerBranchUpdate = await this.customersService.updateCustomerBranch(
        customer.cstcode,
        customerBranchCode,
        updateCustomerBranch
      );

      return {
        message: 'update customer branch success',
        customer_branch: customerBranchUpdate,
      };
    } catch (error) {
      throw new CommonHttpException(error);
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
      throw new CommonHttpException(error);
    }
  }

  @Delete('/:customer_code/branches/:customer_branch_code')
  async removeOneCustomerBranch(
    @Param('customer_code') customerCode: string,
    @Param('customer_branch_code') customerBranchCode: string
  ) {
    this.logger.log(
      `remove customer ${customerCode} and customer branch code ${customerBranchCode}`
    );
    try {
      const removeCustomerBranch = await this.customersService.removeOneCustomerBranch(
        customerCode,
        customerBranchCode
      );
      this.logger.log('Customer branch removed successfully');
      this.logger.log({ ...removeCustomerBranch });
      return {
        message: 'Customer branch removed successfully',
      };
    } catch (error) {
      throw new CommonHttpException(error);
    }
  }
}
