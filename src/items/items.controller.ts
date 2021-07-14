import { Get, Query } from '@nestjs/common';
import { Controller, Logger, Param } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { ResAllItems } from './dto/response.dto';
import { ItemEntity } from './entities/item.entity';
import { ItemsService } from './items.service';
import { ItemBarcodeService } from './services/item-barcode/item-barcode.service';

@Controller('items')
export class ItemsController {
  private logger = new Logger(ItemsController.name);

  constructor(
    private itemsService: ItemsService,
    private itemBarcodeService: ItemBarcodeService,
  ) {}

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

  @Get('/:masterBarcode/barcode')
  async getMultiBarcode(
    @Param('masterBarcode') masterBarcode: string,
  ): Promise<any> {
    const items = await this.itemBarcodeService.getMultiBarcodeByParcode(
      masterBarcode,
    );
    return { items: items };
  }

  @Get('/search/:barcode')
  async searchItemByBarcode(@Param('barcode') barcode: string): Promise<any> {
    const searchItem = await this.itemsService.searchItemByBarcode(barcode);
    return { items: searchItem };
  }
}
