import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Logger,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CustomersService } from './customers.service';

@Controller('customers')
export class CustomersController {
  private logger = new Logger(CustomersController.name);

  constructor(private customersService: CustomersService) {}

  @Get('/')
  async getAllCustomers(@Query('limit') limit: string) {
    this.logger.log('get all customer 100 item');
    const countAllCustomer = 20;
    // const countAllCustomer = await this.customersService.countAllCustomers();
    const [allCustomers] = await Promise.all([
      this.customersService.getAllCustomers({ take: countAllCustomer }),
    ]);
    return { total: countAllCustomer, customers: allCustomers };
  }

  @Get('/search')
  async searchWarehouses(@Query('q') q: string) {
    this.logger.log('search query ' + q);
    const customers = await this.customersService.searchCustomers(q);
    return { customers: customers };
  }

  @Get('/:customer_code')
  async getOneCustomer(@Param('customer_code') customer_code: string) {
    this.logger.log('get customer code ' + customer_code);
    if (customer_code.length === 0) {
      throw new BadRequestException('warehouse code wrong');
    }
    const customer = await this.customersService.getOneCustomer(customer_code);
    return customer;
  }

  @Post('/')
  async createCustomer(@Body() body: any) {
    this.logger.log('create customer ' + JSON.stringify(body));
  }

  @Put('/')
  async updateCustomer(@Body() body: any) {
    this.logger.log('update customer ' + JSON.stringify(body));
  }
}
