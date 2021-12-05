import { Controller, Get, Param } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { ItemsService } from '../items/items.service';

@Controller('item_brands')
export class ItemBrandsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Get('/:brand_code/items')
  async getAllItemsByBrand(
    @Param('brand_code') brandCode: string,
    query: { limit?: string; offset?: string; order?: string },
  ) {
    let initQuerySort = 'DESC';
    let initQuerySortField = 'iupdate';

    if (query?.order) {
      const order = query.order.split(':');
      initQuerySort = order[1].toUpperCase();
      initQuerySortField = order[0];
    }

    const option: BaseOptionParam = {
      take: parseInt(query?.limit) || 20,
      skip: parseInt(query?.offset) || 0,
      order: {
        [`item.${initQuerySortField}`]: initQuerySort,
        'item.iprod': 'DESC',
      },
    };

    const [items, count] = await Promise.all([
      this.itemsService.getAllItemsByBrand(brandCode, option),
      this.itemsService.countAllItemsByBrand(brandCode, option),
    ]);

    return { total: count, data: items };
  }
}
