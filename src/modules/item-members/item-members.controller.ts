import { Controller, Get, Param, Query } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { ItemMembersService } from './item-members.service';

@Controller('/warehouses')
export class ItemMembersController {
  constructor(private readonly itemMembersService: ItemMembersService) {}

  @Get('/:warehouse_code/items')
  async getAllItems(
    @Param('warehouse_code') warehouseCode: string,
    @Query('limit') limit: string,
    @Query('page') page: string,
  ) {
    const limitValue = parseInt(limit, 10) || 20;
    const pageValue = limitValue * ((parseInt(page, 10) || 1) - 1);
    const currentPage = parseInt(page, 10) || 1;
    const nextPage = currentPage + 1;
    const option: BaseOptionParam = {
      skip: pageValue,
      take: limitValue || 20,
    };
    const [items, count] = await Promise.all([
      this.itemMembersService.getAllItems(warehouseCode, option),
      this.itemMembersService.countItems(warehouseCode),
    ]);
    return {
      pagination: {
        limit: limitValue,
        page: currentPage,
        next_page: nextPage,
        total: count,
      },
      data: items,
    };
  }

  @Get('/:warehouse_code/products')
  async getAllProducts(
    @Param('warehouse_code') warehouseCode: string,
    @Query('limit') limit: string,
    @Query('page') page: string,
  ) {
    const limitValue = parseInt(limit, 10) || 20;
    const pageValue = limitValue * ((parseInt(page, 10) || 1) - 1);
    const currentPage = parseInt(page, 10) || 1;
    const nextPage = currentPage + 1;
    const option: BaseOptionParam = {
      skip: pageValue,
      take: limitValue || 20,
    };
    const [items, count] = await Promise.all([
      this.itemMembersService.getAllItems(warehouseCode, option),
      this.itemMembersService.countItems(warehouseCode),
    ]);
    return {
      pagination: {
        limit: limitValue,
        page: currentPage,
        next_page: nextPage,
        total: count,
      },
      data: items,
    };
  }
}
