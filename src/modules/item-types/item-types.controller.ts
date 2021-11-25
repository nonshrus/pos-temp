import { Controller, Get } from '@nestjs/common';
import { ItemTypesService } from './item-types.service';

@Controller('item_types')
export class ItemTypesController {
  constructor(private itemTypesService: ItemTypesService) {}

  @Get('/')
  async getAllItemType() {
    const types = await this.itemTypesService.getAllItemType();

    return {
      item_types: types,
    };
  }
}
