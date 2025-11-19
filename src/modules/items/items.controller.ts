import { BadRequestException, Body, Get, HttpStatus, Post, Query } from '@nestjs/common';
import { Controller, Logger, Param } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { QueryAllItems, QuerySearchItem } from './dto/request.dto';
import { ResAllItems } from './dto/response.dto';
import { ItemsService } from './items.service';
import { Cnsup } from './dto/cnsup';

@Controller('items')
export class ItemsController {
  private logger = new Logger(ItemsController.name);

  constructor(private itemsService: ItemsService) {}

  @Get('/')
  async getAllItems(@Query() query: QueryAllItems): Promise<ResAllItems> {
    const option: BaseOptionParam = { take: +query.limit || 100 };
    const [items] = await Promise.all([this.itemsService.getAllItems(option)]);

    return { items: items };
  }

  @Get('/price-change-history/barcode/:barcode')
  async getItemPriceChangeHistory(@Param('barcode') barcode: string): Promise<any> {
    const [status, data] = await this.itemsService.getItemPriceChangeHistory(barcode);
    return {
      status: status,
      data: data,
    };
  }

  @Get('/info')
  async getAllItemsInformation(@Query() query: QueryAllItems): Promise<ResAllItems> {
    let initQuerySort = 'DESC';
    let initQuerySortField = 'iupdate';

    if (query?.order) {
      const order = query.order.split(':');
      initQuerySort = order[1].toUpperCase();
      initQuerySortField = order[0];
    }

    const option: BaseOptionParam = {
      take: parseInt(query?.limit) || 10,
      skip: parseInt(query?.offset) || 0,
      order: {
        ['item.' + initQuerySortField]: initQuerySort,
        'item.iprod': 'DESC',
      },
    };

    const [items] = await Promise.all([this.itemsService.getAllItemsInformation(option)]);

    return { items: items };
  }

  @Get('/info/search/')
  async searchItemInfo(@Query() query: QuerySearchItem): Promise<any> {
    let initQuerySort = 'DESC';
    let initQuerySortField = 'iupdate';

    if (query.order) {
      const order = query.order.split(':');
      initQuerySort = order[1].toUpperCase();
      initQuerySortField = order[0];
    }

    const option: BaseOptionParam = {
      take: parseInt(query.limit) || 10,
      skip: parseInt(query.offset) || 0,
      order: {
        ['item.' + initQuerySortField]: initQuerySort,
        'item.iprod': 'DESC',
      },
    };

    if (query?.q) {
      try {
        const searchItem = await this.itemsService.searchItemInfo(query.q, option);
        return { items: searchItem };
      } catch (error) {
        this.logger.error(error);
      }
    }

    // if (query?.barcode) {
    //   try {
    //     const searchItem = await this.itemsService.searchMultiItemByBarcode(query.barcode, option);

    //     const calculated = searchItem.map(async (prepareItem: any) => {
    //       const multiBarcode = await this.itemsService.getMultiBarcodeByParcode(
    //         prepareItem.parcode,
    //       );

    //       return {
    //         ...prepareItem,
    //         multi_barcode: multiBarcode,
    //       };
    //     });

    //     const s = await Promise.all(calculated);

    //     return { items: s };
    //   } catch (error) {
    //     this.logger.error(error);
    //   }
    // }

    // if (query?.product_name) {
    //   try {
    //     const searchItem = await this.itemsService.searchMultiItemByProductName(
    //       query.product_name,
    //       option,
    //     );

    //     const calculated = searchItem.map(async (prepareItem: any) => {
    //       const multiBarcode = await this.itemsService.getMultiBarcodeByParcode(
    //         prepareItem.parcode,
    //       );

    //       return {
    //         ...prepareItem,
    //         multi_barcode: multiBarcode,
    //       };
    //     });

    //     const s = await Promise.all(calculated);

    //     return { items: s };
    //   } catch (error) {
    //     this.logger.error(error);
    //   }
    // }

    throw new BadRequestException('Invalid wrong search query');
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
    const hasPageAndPageSize = parseInt(query?.page) > 0 && parseInt(query?.page_size) > 0;
    const pagination = {
      offset: hasPageAndPageSize
        ? (parseInt(query.page) - 1) * parseInt(query.page_size)
        : parseInt(query?.offset) || 0,
      limit: parseInt(query?.page_size || query?.limit) || 50,
    };

    const option: BaseOptionParam = {
      offset: pagination.offset,
      limit: pagination.limit,
    };

    if (query?.q) {
      try {
        const searchItem = await this.itemsService.searchItem(query.q, option);
        return { items: searchItem };
      } catch (error) {
        this.logger.error(error);
      }
    }

    if (query?.barcode && query?.product_name) {
      try {
        const searchItem = await this.itemsService.searchMultiItemByBarcodeOrName(
          query.barcode,
          query?.product_name,
          option
        );

        const calculated = searchItem.map(async (prepareItem: any) => {
          const multiBarcode = await this.itemsService.getMultiBarcodeByParcode(
            prepareItem.parcode
          );

          return {
            ...prepareItem,
            multi_barcode: multiBarcode,
          };
        });

        const s = await Promise.all(calculated);

        return { items: s };
      } catch (error) {
        this.logger.error(error);
      }
    }

    if (query?.barcode) {
      try {
        const searchItem = await this.itemsService.searchMultiItemByBarcode(query.barcode, option);

        const calculated = searchItem.map(async (prepareItem: any) => {
          const multiBarcode = await this.itemsService.getMultiBarcodeByParcode(
            prepareItem.parcode
          );

          return {
            ...prepareItem,
            multi_barcode: multiBarcode,
          };
        });

        const s = await Promise.all(calculated);

        return { items: s };
      } catch (error) {
        this.logger.error(error);
      }
    }

    if (query?.product_name) {
      try {
        const searchItem = await this.itemsService.searchMultiItemByProductName(
          query.product_name,
          option
        );

        const calculated = searchItem.map(async (prepareItem: any) => {
          const multiBarcode = await this.itemsService.getMultiBarcodeByParcode(
            prepareItem.parcode
          );

          return {
            ...prepareItem,
            multi_barcode: multiBarcode,
          };
        });

        const s = await Promise.all(calculated);

        return { items: s };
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
    const item = await this.itemsService.getParcodeByBarcode(barcode);
    let useBarcode = barcode;
    if (item) {
      useBarcode = item.parcode;
    }
    const units = await this.itemsService.getAllUnitByBarcode(useBarcode);
    return { units: units };
  }

  @Get('/:par_code/barcode')
  async getMultiBarcode(@Param('par_code') par_code: string): Promise<any> {
    const items = await this.itemsService.getMultiBarcodeByParcode(par_code);
    return { items: items };
  }

  @Get('/:whs/discount')
  async getLineDiscountByWhsCode(@Param('whs') whs: string): Promise<any> {
    const item = await this.itemsService.getLineDiscountByWhsCode(whs);
    return { item: item };
  }

  @Post('/cncsup')
  async updateCnsup(@Body() body: Cnsup[]): Promise<any> {
    return await this.itemsService.updateCnsup(body);
  }
}
