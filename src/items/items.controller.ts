import { Get, Query } from '@nestjs/common';
import { Controller, Logger, Param } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { ResAllItems } from './dto/response.dto';
import { ItemEntity } from './entities/item.entity';
import { ItemsService } from './items.service';

@Controller('items')
export class ItemsController {
  private logger = new Logger(ItemsController.name);

  constructor(private itemsService: ItemsService) {}

  @Get('/')
  async getAllItems(@Query('limit') limit: string): Promise<ResAllItems> {
    const option: BaseOptionParam = { take: +limit || 100 };
    const [items] = await Promise.all([this.itemsService.getAllItems(option)]);

    return { items: items };
  }

  @Get('/:barcode')
  async getOneItem(@Param('barcode') barcode: string): Promise<ItemEntity> {
    return this.itemsService.getOneItem(barcode);
  }
}
