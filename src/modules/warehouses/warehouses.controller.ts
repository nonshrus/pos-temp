import { Body, NotFoundException, Param, Patch, Post, Put } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import { Controller, Get, Logger, Query } from '@nestjs/common';
import { WarehousesService } from './warehouses.service';

@Controller('warehouses')
export class WarehousesController {
  private logger = new Logger(WarehousesController.name);

  constructor(private warehousesService: WarehousesService) {}

  @Get('/')
  async getAllWarehouses() {
    this.logger.log('get all warehouse 100 item');
    const countAllWarehouse = await this.warehousesService.countAllWarehouses();
    const [allWarehouses] = await Promise.all([
      this.warehousesService.getAllWarehouses({ take: countAllWarehouse }),
    ]);
    return { total: countAllWarehouse, data: allWarehouses };
  }

  @Get('/active')
  async getAllWarehousesActive() {
    this.logger.log('get all warehouse active 100 item');
    const allWarehouses = await this.warehousesService.getAllWarehousesActive();
    return { total: allWarehouses.length, data: allWarehouses };
  }

  @Get('/search')
  async searchWarehouses(@Query('q') q: string) {
    this.logger.log('search query ' + q);
    const warehouses = await this.warehousesService.searchWarehouseByCodeOrName(q);
    return { data: warehouses };
  }

  @Get('all/coupon')
  async getAllWarehousesForCoupon(
    @Query() query: { page: number; limit: number; status: string; warehouse_code: string }
  ) {
    return await this.warehousesService.getAllWarehousesForCoupon(query);
  }

  @Get('coupon/:warehouse_code')
  async getWarehouseCodesForCoupon(@Param('warehouse_code') warehouseCode: string) {
    return await this.warehousesService.getWarehouseCodesForCoupon(warehouseCode);
  }

  @Get('/:warehouse_code')
  async getOneWarehouses(@Param('warehouse_code') warehouse_code: string) {
    this.logger.log('get warehouse code ' + warehouse_code);
    if (warehouse_code.length !== 3) {
      throw new BadRequestException('warehouse code wrong');
    }
    const warehouse = await this.warehousesService.getWarehouse(warehouse_code);

    if (!warehouse) {
      throw new NotFoundException(`${warehouse_code} not found`);
    }
    return { data: warehouse };
  }

  @Post('/')
  async createWarehouse(@Body() body: any) {
    this.logger.log('create warehouse ' + JSON.stringify(body));
  }

  @Put('/')
  async updateWarehouse(@Body() body: any) {
    this.logger.log('update warehouse ' + JSON.stringify(body));
  }

  @Patch('/active')
  async updateActiveWarehouse(@Body() body: any) {
    this.logger.log('update active warehouse ' + JSON.stringify(body));
  }

  @Patch('coupon/update-status')
  async updateCouponStatusByWarehouseCode(
    @Body() body: { warehouse_code: string[]; coupon_status: string }
  ) {
    return await this.warehousesService.updateCouponStatusByWarehouseCode(
      body.warehouse_code,
      body.coupon_status
    );
  }
}
