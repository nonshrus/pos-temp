import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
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
}
