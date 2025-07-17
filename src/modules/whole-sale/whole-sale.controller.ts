import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { WholesaleService } from './whole-sale.service';
import { FindWholesaleDto } from './dto/find-whole-sale.dto';
import { CreateWholesaleDto } from './dto/create-whole-sale.dto';
import { DeleteWholesaleDto } from './dto/delete-whole-sale.dto';

@Controller('whole-sale')
export class WholesaleController {
  constructor(private readonly wholesaleService: WholesaleService) {}

  @Get()
  async findAll(@Query() query: FindWholesaleDto) {
    return this.wholesaleService.findAll(query);
  }

  @Get(':warehouse_code/:barcode')
  async findOne(
    @Param('warehouse_code') warehouse_code: string,
    @Param('barcode') barcode: string,
    @Query('level') level: string
  ) {
    return this.wholesaleService.findOne(warehouse_code, barcode, level);
  }

  @Post()
  async createOrUpdate(@Body() createWholesaleDto: CreateWholesaleDto) {
    return this.wholesaleService.createOrUpdate(createWholesaleDto);
  }

  @Delete()
  async delete(@Body() deleteWholesaleDto: DeleteWholesaleDto) {
    return this.wholesaleService.delete(deleteWholesaleDto);
  }
}
