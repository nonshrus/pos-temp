import { Controller, Get, Logger, Param, Query, BadRequestException } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { BillsService } from './bills.service';
import { ItemsService } from '../items/items.service';
import { getDateTimeTZAsiaBangkok, getDateTimeTZAsiaBangkok0 } from 'src/utils/date';

@Controller('bills')
export class BillsController {
  private logger = new Logger(BillsController.name);

  constructor(private billsService: BillsService, private itemsService: ItemsService) {}

  @Get('/search')
  async searchBlHeader(
    @Query('sono') sono: string,
    @Query('limit') limit: string,
    @Query('offset') offset: string,
  ) {
    this.logger.log('searchBlHeader');

    const option: BaseOptionParam = { take: +limit || 1, skip: +offset || 0 };
    if (sono) {
      const headers = await this.billsService.searchBlHeaderSono(sono, option);

      if (!headers) {
        return { message: 'search sono not found', bill: null };
      }

      const getChildsAndParcode = headers?.childs.map(async (child) => {
        const parcode = await this.itemsService.getParcodeItemByBarcode(child.iprod);

        return {
          ...child,
          item: parcode.item,
        };
      });

      const childs = await Promise.all(getChildsAndParcode);

      const item = { ...headers, childs };

      return { bill: item };
    }
    throw new BadRequestException('param wrong');
  }

  @Get('/warehouse/:warehouse_code/')
  async searchBlHeaderByWarehouseAndUname(
    @Param('warehouse_code') warehouse_code: string,
    @Query('uname') uname: string,
    @Query('posno') posno: string,
  ) {
    this.logger.log('searchBlHeaderByWarehouseAndUname');
    const countBlHeaders: any = await this.billsService.countBlHeaderByWHSAndCashier(
      warehouse_code,
      uname,
      posno,
    );
    return { bill: countBlHeaders };
  }

  @Get('/warehouse/:warehouse_code/new')
  async searchBlHeaderByWarehouse(
    @Param('warehouse_code') warehouse_code: string,
    @Query('uname') uname: string,
    @Query('posno') posno: string,
  ) {
    this.logger.log('searchBlHeaderByWarehouse');
    const newBlHeaders: any = await this.billsService.searchBlHeaderWarehouse(
      warehouse_code,
      uname,
      posno,
    );

    const transformDateTime = newBlHeaders.map(async (header) => {
      const getChildsAndParcode = header.childs.map(async (child) => {
        const parcode = await this.itemsService.getParcodeItemByBarcode(child.iprod);

        return {
          ...child,
          item: parcode.item,
        };
      });

      const items = await Promise.all(getChildsAndParcode);
      // items = { ...transformDateTime, childs };
      return {
        ...header,
        sodate: getDateTimeTZAsiaBangkok0(header.sodate),
        soduedate: getDateTimeTZAsiaBangkok(header.soduedate),
        items,
      };
    });

    const newTransformDateTime = await Promise.all(transformDateTime);

    const createBlHeader = newTransformDateTime;

    return { bill: createBlHeader };
  }
}
