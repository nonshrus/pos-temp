import { BadRequestException, Get, Query } from '@nestjs/common';
import { Controller, Logger, Param } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { QueryAllItems, QuerySearchItem } from './dto/request.dto';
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
  async getAllItems(@Query() query: QueryAllItems): Promise<ResAllItems> {
    const option: BaseOptionParam = { take: +query.limit || 100 };
    const [items] = await Promise.all([this.itemsService.getAllItems(option)]);

    return { items: items };
  }

  /**
   *
   * @param q ภาครวม
   * @param barcode บาร์โค๊ด
   * @param product_name ชื่อสินค้า
   * @returns JSON items
   */
  @Get('/search')
  async searchItem(@Query() query: QuerySearchItem): Promise<any> {
    const option: BaseOptionParam = {
      take: +query.limit || 20,
      skip: +query.offset || 0,
    };

    if (query?.q) {
      try {
        const searchItem = await this.itemsService.searchItem(query.q, option);
        return { items: searchItem };
      } catch (error) {
        this.logger.error(error);
      }
    }

    if (query?.barcode) {
      try {
        const searchItem = await this.itemsService.searchItemByBarcode(
          query.barcode,
          option,
        );
        return { items: searchItem };
      } catch (error) {
        this.logger.error(error);
      }
    }

    if (query?.product_name) {
      try {
        const searchItem = await this.itemsService.searchItemByProductName(
          query.product_name,
          option,
        );
        return { items: searchItem };
      } catch (error) {
        this.logger.error(error);
      }
    }

    throw new BadRequestException('Invalid wrong search query');
  }

  @Get('/:barcode')
  async getOneItem(@Param('barcode') barcode: string): Promise<any> {
    const item = await this.itemsService.getOneItem(barcode);
    return { item: item };
  }

  @Get('/:barcode/units')
  async getAllUnitByBarcode(@Param('barcode') barcode: string) {
    const units = await this.itemsService.getAllUnitByBarcode(barcode);
    return { units: units };
  }

  @Get('/:par_code/barcode')
  async getMultiBarcode(@Param('par_code') par_code: string): Promise<any> {
    const items = await this.itemBarcodeService.getMultiBarcodeByParcode(
      par_code,
    );
    return { items: items };
  }
}
