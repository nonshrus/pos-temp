import { Controller, Get, Param } from '@nestjs/common';
import { ItemGroupsService } from '../item-groups/item-groups.service';
import { ItemTypesService } from './item-types.service';

@Controller('item_types')
export class ItemTypesController {
  constructor(
    private itemTypesService: ItemTypesService,
    private itemGroupsService: ItemGroupsService,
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
}
