import { Controller, Get, Param } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { ItemGroupsService } from '../item-groups/item-groups.service';
import { ItemsService } from '../items/items.service';
import { ItemTypesService } from './item-types.service';

@Controller('item_types')
export class ItemTypesController {
  constructor(
    private itemTypesService: ItemTypesService,
    private itemGroupsService: ItemGroupsService,
    private itemsService: ItemsService,
  ) {}

  @Get('/')
  async getAllItemType() {
    const [types, countTypes] = await Promise.all([
      this.itemTypesService.getAllItemType(),
      this.itemTypesService.countAllItemType(),
    ]);

    return {
      total: countTypes,
      item_types: types,
    };
  }

  @Get('/:type_code')
  async getOneItemType(@Param('type_code') typeCode: string) {
    const [type] = await Promise.all([this.itemTypesService.getOneItemType(typeCode)]);

    return type;
  }

  @Get('/:type_code/groups')
  async getAllGroupByType(@Param('type_code') typeCode: string) {
    const [groups, countGroup] = await Promise.all([
      this.itemGroupsService.getAllGroupsByType(typeCode),
      this.itemGroupsService.countAllGroupByType(typeCode),
    ]);

    return { total: countGroup, data: groups };
  }

  @Get('/:type_code/items')
  async getAllItemsByType(
    @Param('type_code') typeCode: string,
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
      this.itemsService.getAllItemsByType(typeCode, option),
      this.itemsService.countAllItemsByType(typeCode, option),
    ]);

    return { total: count, data: items };
  }
}
