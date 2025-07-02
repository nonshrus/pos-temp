import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { BurnpointService } from './burnpoint.service';
import { CreateBurnpointDto } from './dto/create-burnpoint.dto';
import { UpdateBurnpointDto } from './dto/update-burnpoint.dto';
import { Item } from './interfaces/item.interface';

@Controller('burnpoint')
export class BurnpointController {
  constructor(private readonly burnpointService: BurnpointService) {}

  @Post()
  create(@Body() createBurnpointDto: CreateBurnpointDto) {
    return this.burnpointService.create(createBurnpointDto);
  }

  @Get('/:warehouse_code/product')
  async findAll(@Param('warehouse_code') warehouseCode: string) {
    return this.burnpointService.findProductByWarehouseCode(warehouseCode);
  }

  @Get(':customer/point')
  findOne(@Param('customer') customer: string) {
    return this.burnpointService.findCustomerPoint(customer);
  }

  @Post(':customer/update')
  update(@Param('customer') customer: string, @Body() body: UpdateBurnpointDto) {
    console.log(body.items);
    return this.burnpointService.updatePointCustomer(body.items, customer);
  }
}
