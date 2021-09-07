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

@Controller('bills')
export class BillsController {
  private logger = new Logger(BillsController.name);

  constructor(
    private billsService: BillsService,
    private itemsService: ItemsService,
  ) {
    this.logger.debug(getTimeTZAsiaBangkok());
    this.logger.debug(getDateBC());
  }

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

  // @Get('/return')
  // async getAllSaleBillReturn() {
  //   const headerBillReturn = await this.billsService.getAllReturnBill();
  //   return {
  //     bill_returns: headerBillReturn,
  //   };
  // }

  // @Get('/return/search')
  // async searchReturnSaleBill(
  //   @Query('rth_pid') rth_pid: string,
  //   @Query('rtno') rtno: string,
  // ) {
  //   if (rth_pid) {
  //     const headerBillReturn =
  //       await this.billsService.searchAllReturnBillByRthPid(+rth_pid);
  //     return {
  //       return_bills: headerBillReturn,
  //     };
  //   }

  //   if (rtno) {
  //     const headerBillReturn =
  //       await this.billsService.searchAllReturnBillByRtNo(rtno);
  //     return {
  //       return_bills: headerBillReturn,
  //     };
  //   }
  // }

  // @Get('/return/:rth_pid')
  // async getAOneSaleReturnBill(@Param('rth_pid') rth_pid: string) {
  //   const headerReturnBill = await this.billsService.getOneReturnBillByRthPid(
  //     +rth_pid,
  //   );

  //   return {
  //     return_bill: headerReturnBill,
  //   };
  // }

  @Get('/:warehouse_code/new')
  async searchBlHeaderByWarehouse(
    @Param('warehouse_code') warehouse_code: string,
  ) {
    const newBlHeaders: any = await this.billsService.searchBlHeaderWarehouse(
      warehouse_code,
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
    const posNo = 1;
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

  @Post('/:blh_pid/details')
  async saveListBlDetail(
    @Body() saveListBlDetailDto: SaveListBlDetailDto,
    @Param('blh_pid') blh_pid: string,
  ) {
    this.logger.debug(saveListBlDetailDto);
    this.logger.debug(blh_pid);
    const [blHeader, blChilds] = await Promise.all([
      this.billsService.getOneBlHeader(+blh_pid),
      this.billsService.getChildsBlHeader(+blh_pid),
    ]);

    this.logger.debug(JSON.stringify(blChilds));

    // const blChildMap = blChilds.reduce(function (map, obj) {
    //   map[`${obj.sono}-${obj.iprod}-${obj.soserlno}`] = obj;
    //   return map;
    // }, {});

    // this.logger.debug(blChildMap);

    saveListBlDetailDto.list.forEach((d) => {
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
    /*
  @Column({ default: 0.0 })
  sopricunit?: number; //		numeric(8,2)	null default 0.00,		-- ราคาขาย/หน่วยขาย
  @Column({ default: 0.0 })
  sopricdisc?: number; //		numeric(8,2)	null default 0.00,		-- ส่วนลด/หน่วยขาย
  @Column({ default: 0.0 })
  solineamt?: number; //		numeric(10,2)	null default 0.00,		-- มูลค่าสินค้า (soqty * sopricunit)
  socstunit?: number; //		numeric(8,2)	null default 0.00,		-- ต้นทุนเฉลี่ย/หน่วยหลัก
  qty?: number; //			numeric(10,2)	null default 0.00,		-- จำนวนตามหน่วยนับหลัก (soqty * untconv)
    */

    const prepareListToSave = saveListBlDetailDto.list.map((d, index) => ({
      ...d,
      blh_pid: +blh_pid,
      sono: blHeader.sono,
      qty: d.soqty * d.untconv,
      solineamt: d.soqty * d.sopricunit,
      soserlno: (index + 1).toString().padStart(3, '0') || d.soserlno,
      soinserttime: getTimeTZAsiaBangkok() || d.soinserttime,
    }));
    this.logger.debug(JSON.stringify(prepareListToSave));

    // const newDataBlChildMap = prepareListToSave.reduce(function (map, obj) {
    //   map[`${obj.sono}-${obj.iprod}-${obj.soserlno}`] = obj;
    //   return map;
    // }, {});

    // this.logger.debug(newDataBlChildMap);

    // if (blChilds.length > 0) {
    //   // blChildMap;
    //   Object.keys(blChilds).forEach((d) => this.logger.debug(d));
    // }

    /*
    soamount: number; //  		numeric(12,2) 	null default 0.00,	-- มูลค่ารวม

    @Column({ default: 0.0 })
    sodisc: number; //  		numeric(8,2) 	null default 0.00,	-- มูลค่าส่วนลดรวม = (sodisc_bill + sodisc_score)
    @Column({ default: 0.0 })
    sodisc_bill: number; //		numeric(8,2) 	null default 0.00,	-- มูลค่าส่วนลด_ท้ายบิล
    @Column({ default: 0.0 })
    sodisc_score: number; //	numeric(8,2) 	null default 0.00,	-- มูลค่าส่วนลด_แต้ม

    */
    blHeader.soamount = prepareListToSave.reduce(
      (sum, d) => d.solineamt + sum,
      0.0,
    );
    // !FIXME ยังไม่มีคะแนนมาเกี่ยวข้อง
    blHeader.sodisc_bill = 0.0;
    blHeader.sodisc_score = 0.0;
    blHeader.sodisc = blHeader.sodisc_bill + blHeader.sodisc_score;
    // blHeader.sodate = getDateTimeTZAsiaBangkok0TypeDate();

    this.logger.debug(JSON.stringify(blHeader));
    try {
      await this.billsService.saveListBlDetail(prepareListToSave);
      await this.billsService.saveBlHeader(blHeader);

      return { message: 'save detail success' };
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error);
      throw new Error(error);
    }
  }

  @Post('/:blh_pid/returns')
  @HttpCode(201)
  async createReturnBill(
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
        await this.billsService.createReturnBillWithTransaction(
          createRtHeaderDto,
          saleOrderHeader,
          saleOrderChildren,
        );

      return {
        msg: 'create bill return success',
        // items: items,
        order_returns: createNewRtHeader,
        // return: createNewRtHeader,
        // createRtHeaderDto,
        // newRtDetail,
      };
    } catch (error) {
      this.logger.error(error.code);

      if (error.code === 400) {
        throw new BadRequestException(error.message);
      }

      throw new InternalServerErrorException(error.message);
    }
  }

  @Put('/details/:order_sale_detail_id')
  async updateOrderSaleDetail(
    @Param('order_sale_detail_id') orderSaleDetailId: string,
    @Body() updateBlDetailDto: UpdateBlDetailDto,
  ) {
    const detailId: number = +orderSaleDetailId;

    this.logger.debug('update rt detail dto');
    this.logger.debug({ ...updateBlDetailDto });

    try {
      const update = await this.billsService.updateOrderSaleDetail(
        detailId,
        updateBlDetailDto,
      );

      return update;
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

  @Put('/:blh_pid')
  async updateBlHeader(
    @Param('blh_pid') blh_pid: string,
    @Body() saveBlHeaderDto: SaveBlHeaderDto,
  ) {
    // const date = new Date();
    if (saveBlHeaderDto.hasOwnProperty('sostatus') === true) {
      if (saveBlHeaderDto.sostatus == 'U') {
        saveBlHeaderDto.soclosetime = getTimeTZAsiaBangkok();
      }
    }
    saveBlHeaderDto.sodate = getDateTimeTZAsiaBangkok0();
    this.logger.log(' updateBlHeader ' + JSON.stringify(saveBlHeaderDto));
    return await this.billsService.updateBlHeader(blh_pid, saveBlHeaderDto);
  }

  // @Put('/:blh_pid/return/:rth_pid')
  // async updateReturnBill(
  //   @Param('blh_pid') blh_pid: string,
  //   @Param('rth_pid') rth_pid: string,
  //   @Body() updateRtHeaderDto: UpdateRTHeaderDto,
  // ) {
  //   this.logger.log(`update sale order return at blh_pid ${blh_pid}`);
  //   this.logger.log(`update sale order return at rth_pid ${rth_pid}`);

  //   if (isNaN(+blh_pid)) {
  //     throw new BadRequestException('Invalid wrong blh_pid not is number');
  //   }

  //   if (isNaN(+rth_pid)) {
  //     throw new BadRequestException('Invalid wrong rth_pid not is number');
  //   }

  //   try {
  //     const update = await this.billsService.updateReturnBillWithTransaction(
  //       +blh_pid,
  //       +rth_pid,
  //       updateRtHeaderDto,
  //     );
  //     return {
  //       message: 'update return bill success',
  //       update,
  //     };
  //   } catch (error) {
  //     this.logger.error(error.code);
  //     this.logger.error(error.message);

  //     if (error.code === 'ER_DUP_ENTRY') {
  //       throw new InternalServerErrorException('Dupclicate');
  //     }

  //     if (error.code === 400) {
  //       throw new BadRequestException('Invalid wrong');
  //     }

  //     throw new InternalServerErrorException('Somgthing wrong');
  //   }
  // }

  @Post('/detail')
  async saveBlDetail(@Body() saveBlDetailDto: SaveBlDetailDto) {
    const countBillDetail = await this.billsService.getChildsBlHeader(
      saveBlDetailDto.blh_pid,
    );
    const countBillDetailFormat = (countBillDetail.length + 1)
      .toString()
      .padStart(3, '0');

    saveBlDetailDto.soserlno = countBillDetailFormat;
    saveBlDetailDto.soinserttime = getTimeTZAsiaBangkok();
    this.logger.log(' saveBlDetailDto ' + JSON.stringify(saveBlDetailDto));
    await this.billsService.saveBlDetail(saveBlDetailDto);
    return true;
  }

  @Put('/detail/:bld_pid')
  async updateBlDetail(
    @Param('bld_pid') bld_pid: string,
    @Body() updateBlDetailDto: SaveBlDetailDto,
  ) {
    this.logger.log(' updateBlDetail ' + JSON.stringify(updateBlDetailDto));
    // return this.billsService.saveBlHeader(
    //   saveBlHeaderDto,
    // );
  }
}
