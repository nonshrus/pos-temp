import {
  Controller,
  Get,
  Body,
  Logger,
  Param,
  Post,
  Query,
  Put,
  BadRequestException,
} from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { BillsService } from './bills.service';
import { SaveBlHeaderDto } from './dto/save-bl-header-request.dto.js';
import { SaveBlDetailDto } from './dto/save-bl-detail-request.dto.js';
import { ItemsService } from '../items/items.service';

@Controller('bills')
export class BillsController {
  private logger = new Logger(BillsController.name);

  constructor(
    private billsService: BillsService,
    private ItemsService: ItemsService,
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
      // const childsIds = headers.childs.map((child) => child.iprod);
      // const c = await this.billsService.getAllBlDetailHasItem(sono);

      // await Promise.all([
      //   childsIds.map(async (child) => {
      //     const item = await this.ItemsService.getOneItem(child);
      //     if (item) {
      //       // this.logger.log(JSON.stringify(item));
      //       // const index = headers.childs.indexOf((c) => c.iprod === item.iprod);
      //       // let currentIndex = -1;
      //       headers.childs.find((c, i) => {
      //         // currentIndex = i;
      //         headers.childs[i].item = item;
      //         return c.iprod === item.iprod;
      //       });

      //       // this.logger.log(currentIndex);

      //       // if (currentIndex > -1) {
      //       //   headers.childs[currentIndex].item = item;
      //       // }
      //       // this.logger.log(index);
      //     }
      //     // headers.childs[index].item = item;
      //   }),
      // ]);

      return { bill: headers };
    }
    throw new BadRequestException('param wrong');
  }

  @Get('/:sotowhs/new')
  async searchBlHeaderByWarehouse(
    @Param('sotowhs') sotowhs: string,
  ) {
      const newBlHeaders = await this.billsService.searchBlHeaderWarehouse(sotowhs);
      return { bill: newBlHeaders };    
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

  // `${
  //   (date.getMonth()+1).toString().padStart(2, '0')}/${
  //     date.getDate().toString().padStart(2, '0')}/${
  //       date.getFullYear().toString().padStart(4, '0')} ${
  //         date.getHours().toString().padStart(2, '0')}:${
  //           date.getMinutes().toString().padStart(2, '0')}:${
  //             date.getSeconds().toString().padStart(2, '0')}`

  @Post('/')
  async saveBlHeader(@Body() saveBlHeaderDto: SaveBlHeaderDto) {
    const date = new Date();
    const dateFormat = `${
      date.getFullYear().toString().substring(2, 4) +
      (date.getMonth() + 1).toString().padStart(2, '0') +
      date.getDate().toString().padStart(2, '0')
    }`;
    const countBillToday = await this.billsService.getAllBlHeaderByWHSCode(
      saveBlHeaderDto.sotowhs,
    );
    const countBillTodayFormat = (parseInt(countBillToday) + 1)
      .toString()
      .padStart(4, '0');
    const whsCodeFormat = saveBlHeaderDto.sotowhs.toString().padStart(4, '0');
    saveBlHeaderDto.sono = `BL${whsCodeFormat}-${dateFormat}-${countBillTodayFormat}`;
    saveBlHeaderDto.sodate = date;
    saveBlHeaderDto.sotime = date;
    this.logger.log(' body ' + JSON.stringify(saveBlHeaderDto.sono));
    return this.billsService.saveBlHeader(saveBlHeaderDto);
  }

  @Put('/:blh_pid')
  async updateBlHeader(
    @Param('blh_pid') blh_pid: string,
    @Body() saveBlHeaderDto: SaveBlHeaderDto,
  ) {
    const date = new Date();
    if (saveBlHeaderDto.hasOwnProperty('sostatus') === true) {
      if (saveBlHeaderDto.sostatus == 'U') {
        saveBlHeaderDto.soclosetime = date;
      }
    }
    this.logger.log(' updateBlHeader ' + JSON.stringify(saveBlHeaderDto));
    return this.billsService.updateBlHeader(blh_pid, saveBlHeaderDto);
  }

  @Post('/detail')
  async saveBlDetail(@Body() saveBlDetailDto: SaveBlDetailDto) {
    const date = new Date();
    const countBillDetail = await this.billsService.getChildsBlHeader(
      saveBlDetailDto.blh_pid,
    );
    const countBillDetailFormat = (countBillDetail.length + 1)
      .toString()
      .padStart(3, '0');
    saveBlDetailDto.soserlno = countBillDetailFormat;
    saveBlDetailDto.soinserttime = date;
    this.logger.log(' saveBlDetailDto ' + JSON.stringify(saveBlDetailDto));
    return this.billsService.saveBlDetail(saveBlDetailDto);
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
