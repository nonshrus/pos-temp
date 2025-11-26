import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { ItemPremiumService } from '../services/item-premium.service';
import { create } from 'domain';
import { CreatePremiumRateDto } from '../dto/create-premium-rate.dto';
import { CreateItemPremiumDto } from '../dto/create-item-premium.dto';

@Controller('item-premium')
export class ItemPremiumController {
  constructor(private readonly itemPremiumService: ItemPremiumService) {}
  @Post('create-rate')
  async createItemPremiumRate(@Body() createPremiumRateDto: CreatePremiumRateDto) {
    return this.itemPremiumService.createItemPremiumRate(createPremiumRateDto);
  }
  @Post('create/item-premium')
  async createItemPremium(@Body() createItemPremium: CreateItemPremiumDto) {
    return this.itemPremiumService.createItemPremium(createItemPremium);
  }
  @Get('seq')
  async getRateBySequence() {
    return this.itemPremiumService.getRateBySequence();
  }
  @Get('all')
  async getAllRate(
    @Query()
    query: {
      page: number;
      limit: number;
      filter: string;
      branch: string;
      search: string;
      seq: string;
    }
  ) {
    try {
      const page = query.page ? Number(query.page) : 1;
      const limit = query.limit ? Number(query.limit) : 20;
      const skip = (page - 1) * limit;
      query.page = page;
      query.limit = limit;
      const result = await this.itemPremiumService.getAllRate(query, skip);
      return result;
    } catch (error) {}
  }
  @Get('rate/warehouse')
  async getSequenceByWarehouseCode(@Query('warehouseCode') warehouseCode: string) {
    try {
      const result = await this.itemPremiumService.getSequenceByWarehouseCode(warehouseCode);
      return result;
    } catch (error) {
      throw error;
    }
  }
  @Get('rate/')
  async getRateByOneSequence(@Param('seq') seq: string) {
    try {
      const result = await this.itemPremiumService.getRateByOneSequence(seq);
      return result;
    } catch (error) {
      throw error;
    }
  }

  @Delete('delete/rate')
  async deletePremiumRateByWarehouse(
    @Body() body: { warehouseCode: string[]; seq: string; priceStart: number; priceEnd: number }
  ) {
    return this.itemPremiumService.deletePremiumRateByWarehouse(body);
  }

  @Delete('delete/items')
  async deleteItemsPremium(
    @Body()
    body: {
      warehouseCode: string[];
      seq: string;
      barcode: string[];
      priceStart: number;
      priceEnd: number;
    }
  ) {
    return this.itemPremiumService.deleteItemsPremium(body);
  }
}
