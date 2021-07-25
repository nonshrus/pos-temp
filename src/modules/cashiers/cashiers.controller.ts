import { Body, Param, Patch, Post, Put } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import { Controller, Get, Logger, Query } from '@nestjs/common';
import { CashiersService } from './cashiers.service';

@Controller('cashiers')
export class CashiersController {
  private logger = new Logger(CashiersController.name);

  constructor(private cashiersService: CashiersService) {}

  @Get('/')
  async getAllCashiers() {
    this.logger.log('get all warehouse 100 item');
    // const countAllCashier = await this.cashiersService.countAllCashiers();
    // const [allCashiers] = await Promise.all([
    //   this.cashiersService.getAllCashiers({ take: countAllCashier }),
    // ]);
    // return { total: countAllCashier, cashiers: allCashiers };
  }

  // @Get('/search')
  // async searchWarehouses(@Query('q') q: string) {
  //   this.logger.log('search query ' + q);
  //   const warehouses = await this.warehousesService.searchWarehouseByCodeOrName(
  //     q,
  //   );
  //   return { warehouses: warehouses };
  // }

  // @Get('/:warehouse_code')
  // async getOneWarehouses(@Param('warehouse_code') warehouse_code: string) {
  //   this.logger.log('get warehouse code ' + warehouse_code);
  //   if (warehouse_code.length !== 3) {
  //     throw new BadRequestException('warehouse code wrong');
  //   }
  //   const warehouse = await this.warehousesService.getOneWarehouse(
  //     warehouse_code,
  //   );
  //   return warehouse;
  // }

  // @Post('/')
  // async createWarehouse(@Body() body: any) {
  //   this.logger.log('create warehouse ' + JSON.stringify(body));
  // }

  // @Put('/')
  // async updateWarehouse(@Body() body: any) {
  //   this.logger.log('update warehouse ' + JSON.stringify(body));
  // }

  // @Patch('/active')
  // async updateActiveWarehouse(@Body() body: any) {
  //   this.logger.log('update active warehouse ' + JSON.stringify(body));
  // }
}
