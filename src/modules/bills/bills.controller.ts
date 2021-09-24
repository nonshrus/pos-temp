import {
  Controller,
  Get,
  Body,
  Logger,
  Param,
  Post,
  Query,
  HttpCode,
  Put,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { BillsService } from './bills.service';
import { SaveBlHeaderDto } from './dto/save-bl-header-request.dto.js';
import { SaveBlDetailDto } from './dto/save-bl-detail-request.dto.js';
import { ItemsService } from '../items/items.service';
import {
  getDateBC,
  getDateTHFormatYYMMDD,
  getDateTimeTZAsiaBangkok,
  getDateTimeTZAsiaBangkok0,
  getTimeTZAsiaBangkok,
} from 'src/utils/date';
import { SaveListBlDetailDto } from './dto/save-list-bl-detail-request.dto';
import { CreateRTHeaderDto } from './dto/create-rt-header-request.dto';
import { UpdateRTHeaderDto } from './dto/update-rt-header-request.dto';
import { UpdateBlDetailDto } from './dto/update-bl-detail.dto';
import { UpdateBlHeaderDto } from './dto/update-bl-header.dto';
import { CreateBlDetailDto } from './dto/create-bl-detail.dto';

@Controller('bills')
export class BillsController {
  private logger = new Logger(BillsController.name);

  constructor(
    private billsService: BillsService,
    private itemsService: ItemsService,
  ) {}

  @Get('/')
  async getAllBlHeader(
    @Query('limit') limit: string,
    @Query('offset') offset: string,
  ) {
    const option: BaseOptionParam = { take: +limit || 100, skip: +offset || 0 };
    const billHeaders = await this.billsService.getAllBlHeader(option);
    return {
      bill_headers: billHeaders,
    };
  }

  @Get('/details')
  async getAllBlDetail(
    @Query('limit') limit: string,
    @Query('offset') offset: string,
  ) {
    const option: BaseOptionParam = { take: +limit || 100, skip: +offset || 0 };
    const details = await this.billsService.getAllBlDetail(option);
    return { bill_details: details };
  }

  @Get('/search')
  async searchBlHeader(
    @Query('sono') sono: string,
    @Query('limit') limit: string,
    @Query('offset') offset: string,
  ) {
    const option: BaseOptionParam = { take: +limit || 1, skip: +offset || 0 };
    if (sono) {
      const headers = await this.billsService.searchBlHeaderSono(sono, option);

      const getChildsAndParcode = headers.childs.map(async (child) => {
        const parcode = await this.itemsService.getParcodeItemByBarcode(
          child.iprod,
        );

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

  @Get('/:warehouse_code/')
  async searchBlHeaderByWarehouseAndUname(
    @Param('warehouse_code') warehouse_code: string,
    @Query('uname') uname: string,
  ) {
    const countBlHeaders: any =
      await this.billsService.countBlHeaderByWHSCodeAndUname(
        warehouse_code,
        uname,
      );
    return { bill: countBlHeaders };
  }

  @Get('/:warehouse_code/new')
  async searchBlHeaderByWarehouse(
    @Param('warehouse_code') warehouse_code: string,
    @Query('uname') uname: string,
  ) {
    const newBlHeaders: any = await this.billsService.searchBlHeaderWarehouse(
      warehouse_code,
      uname,
    );

    const transformDateTime = newBlHeaders.map(async (header) => {
      const getChildsAndParcode = header.childs.map(async (child) => {
        const parcode = await this.itemsService.getParcodeItemByBarcode(
          child.iprod,
        );

        return {
          ...child,
          item: parcode.item,
        };
      });

      const childs = await Promise.all(getChildsAndParcode);
      // items = { ...transformDateTime, childs };
      return {
        ...header,
        sodate: getDateTimeTZAsiaBangkok0(header.sodate),
        soduedate: getDateTimeTZAsiaBangkok(header.soduedate),
        childs,
      };
    });

    const newTransformDateTime = await Promise.all(transformDateTime);

    const createBlHeader = newTransformDateTime;

    return { bill: createBlHeader };
  }

  @Get('/details/:bld_pid')
  async getOneBlDetail(@Param('bld_pid') bld_pid: string) {
    const detail = await this.billsService.getOneBlDetail(+bld_pid);
    return detail;
  }

  @Get('/:blh_pid')
  async getOneBlHeader(@Param('blh_pid') blh_pid: string) {
    return this.billsService.getOneBlHeader(+blh_pid);
  }

  @Get('/:blh_pid/childs')
  async getChildsBlHeader(@Param('blh_pid') blh_pid: string) {
    const childsHeader = await this.billsService.getChildsBlHeader(+blh_pid);
    return {
      blh_pid: blh_pid,
      childs: childsHeader,
    };
  }

  @Post('/')
  @HttpCode(201)
  async saveBlHeader(@Body() saveBlHeaderDto: SaveBlHeaderDto) {
    this.logger.debug('saveBlHeader');
    this.logger.debug(saveBlHeaderDto);

    if (!saveBlHeaderDto.cstcode) {
      throw new BadRequestException('Invalid wrong cstcode not empty');
    }
    if (!saveBlHeaderDto.cstbcode) {
      throw new BadRequestException('Invalid wrong cstbcode not empty');
    }
    if (!saveBlHeaderDto.sotowhs) {
      throw new BadRequestException('Invalid wrong sotowhs not empty');
    }
    if (!saveBlHeaderDto.soflag) {
      throw new BadRequestException('Invalid wrong soflag not empty');
    }
    if (!saveBlHeaderDto.uname) {
      throw new BadRequestException('Invalid wrong uname not empty');
    }

    if (saveBlHeaderDto.uname.length !== 5) {
      throw new BadRequestException('Invalid wrong uname length invalid');
    }

    const dateFormat = getDateTHFormatYYMMDD();
    const countBillToday = await this.billsService.countBlHeaderByWHSCode(
      saveBlHeaderDto.sotowhs,
    );
    this.logger.debug(countBillToday);
    const countBillTodayFormat = (parseInt(countBillToday) + 1)
      .toString()
      .padStart(4, '0');
    const whsCodeFormat = saveBlHeaderDto.sotowhs.toString().padStart(3, '0');
    // !FIXME: ทำให้ pos no มาจากระบบ
    const posNo = saveBlHeaderDto.soposno;
    saveBlHeaderDto.sono = `BL${whsCodeFormat}${posNo}-${dateFormat}-${countBillTodayFormat}`;
    saveBlHeaderDto.sodate = getDateTimeTZAsiaBangkok0();
    saveBlHeaderDto.soduedate = getDateTimeTZAsiaBangkok();
    saveBlHeaderDto.sotime = getTimeTZAsiaBangkok();
    this.logger.log(' body ' + JSON.stringify(saveBlHeaderDto.sono));
    this.logger.debug(saveBlHeaderDto);
    try {
      await this.billsService.saveBlHeader(saveBlHeaderDto);

      return {
        message: 'create bl header success',
      };
    } catch (error) {
      throw new Error(error);
    }
    // return true;
  }

  // ! delicate 2021-09-07
  // @Post('/detail')
  // async saveBlDetail(@Body() saveBlDetailDto: SaveBlDetailDto) {
  //   const countBillDetail = await this.billsService.getChildsBlHeader(
  //     saveBlDetailDto.blh_pid,
  //   );
  //   const countBillDetailFormat = (countBillDetail.length + 1)
  //     .toString()
  //     .padStart(3, '0');

  //   saveBlDetailDto.soserlno = countBillDetailFormat;
  //   saveBlDetailDto.soinserttime = getTimeTZAsiaBangkok();
  //   this.logger.log(' saveBlDetailDto ' + JSON.stringify(saveBlDetailDto));
  //   await this.billsService.saveBlDetail(saveBlDetailDto);
  //   return true;
  // }

  // @Post('/details')
  // async createBlDetail(@Body() saveBlDetailDto: SaveBlDetailDto) {
  //   const countBillDetail = await this.billsService.getChildsBlHeader(
  //     saveBlDetailDto.blh_pid,
  //   );
  //   const countBillDetailFormat = (countBillDetail.length + 1)
  //     .toString()
  //     .padStart(3, '0');

  //   saveBlDetailDto.soserlno = countBillDetailFormat;
  //   saveBlDetailDto.soinserttime = getTimeTZAsiaBangkok();
  //   this.logger.log(' saveBlDetailDto ' + JSON.stringify(saveBlDetailDto));
  //   await this.billsService.saveBlDetail(saveBlDetailDto);
  //   return true;
  // }

  @Post('/:blh_pid/details')
  async createOrderSaleDetail(
    @Body() createBlDetailDto: CreateBlDetailDto,
    @Param('blh_pid') blh_pid: string,
  ) {
    this.logger.debug(createBlDetailDto);
    this.logger.debug(blh_pid);

    // สร้าง order sale details
    const { items, ...extendsDetails } = createBlDetailDto;

    if (items && items.length > 0) {
      createBlDetailDto.items.forEach((d) => {
        if (!d.iprod) {
          throw new BadRequestException('Invalid wrong iprod not empty');
        }
        if (!d.untcode) {
          throw new BadRequestException('Invalid wrong untcode not empty');
        }
        if (!d.untconv) {
          throw new BadRequestException('Invalid wrong untconv not empty');
        }
        if (!d.soqty) {
          throw new BadRequestException('Invalid wrong soqty not empty');
        }
        if (!d.sopricunit) {
          throw new BadRequestException('Invalid wrong sopricunit not empty');
        }
        if (!d.socstunit) {
          throw new BadRequestException('Invalid wrong socstunit not empty');
        }
      });

      try {
        const resCreateDetail =
          await this.billsService.createOrderSaleDetailItemsWithTransaction(
            +blh_pid,
            extendsDetails,
          );

        return { message: 'save detail success', orders: resCreateDetail };
      } catch (error) {
        this.logger.error(error);

        if (error.code === 400) {
          throw new BadRequestException('Wrong Param');
        }

        if (error.code === 404 || error.code === undefined) {
          throw new NotFoundException('Not Found');
        }

        throw new InternalServerErrorException('Something wrong');
      }
    } else {
      try {
        const resCreateDetail =
          await this.billsService.createOrderSaleDetailWithTransaction(
            +blh_pid,
            extendsDetails,
          );
        return {
          message: 'create detail success',
          order: resCreateDetail,
        };
      } catch (error) {
        this.logger.error(error);

        if (error.code === 400) {
          throw new BadRequestException('Wrong Param');
        }

        if (error.code === 404 || error.code === undefined) {
          throw new NotFoundException('Not Found');
        }

        throw new InternalServerErrorException('Something wrong');
      }
    }
  }

  @Post('/:blh_pid/returns')
  async createOrderReturn(
    @Param('blh_pid') blh_pid: string,
    @Body() createRtHeaderDto: CreateRTHeaderDto,
  ) {
    this.logger.log(blh_pid);

    if (isNaN(+blh_pid)) {
      throw new BadRequestException('Invalid wrong blh_pid not is number');
    }

    const itemIds = createRtHeaderDto.items.map((item) => item.iprod);

    try {
      const [saleOrderHeader, saleOrderChildren] = await Promise.all([
        this.billsService.getOneBlHeader(+blh_pid),
        this.billsService.getAllChildrenByListBarcode(+blh_pid, itemIds),
      ]);

      if (!saleOrderHeader) {
        throw new BadRequestException('Invalid wrong blh_pid');
      }

      const createNewRtHeader =
        await this.billsService.createOrderReturnWithTransaction(
          createRtHeaderDto,
          saleOrderHeader,
          saleOrderChildren,
        );

      return {
        msg: 'create bill return success',
        order_returns: createNewRtHeader,
      };
    } catch (error) {
      this.logger.error(error.code);

      if (error.code === 400) {
        throw new BadRequestException(error.message);
      }

      throw new InternalServerErrorException(error.message);
    }
  }

  // @Post('/tax_invoices')
  // async createTaxInvoices() {
  //   this.logger.log('create tax invoices success');
  //   return {
  //     message: 'create tax invoices success',
  //     tax_invoice: {},
  //   };
  // }

  @Put('/details/:order_sale_detail_id')
  async updateOrderSaleDetail(
    @Param('order_sale_detail_id') orderSaleDetailId: string,
    @Body() updateBlDetailDto: UpdateBlDetailDto,
  ) {
    const detailId: number = +orderSaleDetailId;

    this.logger.debug('update rt detail dto');
    this.logger.debug({ ...updateBlDetailDto });

    try {
      const update =
        await this.billsService.updateOrderSaleDetailWithTransaction(
          detailId,
          updateBlDetailDto,
        );

      return {
        message: 'Update Order sale detail success',
        order_item: update,
      };
    } catch (error) {
      this.logger.error(error);

      if (error.code === 400) {
        throw new BadRequestException('Wrong Param');
      }

      if (error.code === 404 || error.code === undefined) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    }
  }

  @Put('/:blh_pid')
  async updateOrderSale(
    @Param('blh_pid') blh_pid: string,
    @Body() updateBlHeaderDto: UpdateBlHeaderDto,
  ) {
    // if (updateBlHeaderDto.hasOwnProperty('sostatus') === true) {
    //   if (updateBlHeaderDto.sostatus == 'U') {
    //     updateBlHeaderDto.soclosetime = getTimeTZAsiaBangkok();
    //   }
    // }

    // updateBlHeaderDto.sodate = getDateTimeTZAsiaBangkok0();

    if (updateBlHeaderDto?.items) {
      updateBlHeaderDto.items.forEach((d) => {
        if (!d.bld_pid) {
          throw new BadRequestException('Invalid wrong bld_pid not empty');
        }
        // if (!d.iprod) {
        //   throw new BadRequestException('Invalid wrong iprod not empty');
        // }
        // if (!d.untcode) {
        //   throw new BadRequestException('Invalid wrong untcode not empty');
        // }
        // if (!d.untconv) {
        //   throw new BadRequestException('Invalid wrong untconv not empty');
        // }
        // if (!d.soqty) {
        //   throw new BadRequestException('Invalid wrong soqty not empty');
        // }
        // if (!d.sopricunit) {
        //   throw new BadRequestException('Invalid wrong sopricunit not empty');
        // }
        // if (!d.socstunit) {
        //   throw new BadRequestException('Invalid wrong socstunit not empty');
        // }
      });
    }

    // this.logger.log(' updateBlHeader ' + JSON.stringify(updateBlHeaderDto));
    try {
      const update = await this.billsService.updateOrderSaleWithTransaction(
        +blh_pid,
        updateBlHeaderDto,
      );

      return {
        message: 'update order sale success',
        order: update,
      };
    } catch (error) {
      this.logger.error(error);

      if (error.code === 400) {
        throw new BadRequestException('Wrong Param');
      }

      if (error.code === 404 || error.code === undefined) {
        throw new NotFoundException('Not Found');
      }

      throw new InternalServerErrorException('Something wrong');
    }
  }

  @Put('/:blh_pid/pre_payments')
  async prePayments(
    @Param('blh_pid') blh_pid: string,
    @Body() updateBlHeaderDto: UpdateBlHeaderDto,
  ) {
    updateBlHeaderDto.sostatus = 'U';

    try {
      const update = await this.billsService.prePaymentsWithTransaction(
        +blh_pid,
        updateBlHeaderDto,
      );

      return {
        message: 'pre payments order sale success',
        order: update,
      };
    } catch (error) {
      this.logger.error(error);

      if (error.code === 400) {
        throw new BadRequestException('Wrong Param');
      }

      if (error.code === 404 || error.code === undefined) {
        throw new NotFoundException('Not Found');
      }

      throw new InternalServerErrorException('Something wrong');
    }
  }

  @Put('/:blh_pid/payments')
  async payments(
    @Param('blh_pid') blh_pid: string,
    @Body() updateBlHeaderDto: UpdateBlHeaderDto,
  ) {
    try {
      const update = await this.billsService.paymentsWithTransaction(
        +blh_pid,
        updateBlHeaderDto,
      );

      return {
        message: 'payments order sale success',
        order: update,
      };
    } catch (error) {
      this.logger.error(error);

      if (error.code === 400) {
        throw new BadRequestException('Wrong Param');
      }

      if (error.code === 404 || error.code === undefined) {
        throw new NotFoundException('Not Found');
      }

      throw new InternalServerErrorException('Something wrong');
    }
  }
}
