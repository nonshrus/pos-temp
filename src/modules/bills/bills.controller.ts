import { Controller, Get, Body, Logger, Param, Post, Query } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { BillsService } from './bills.service';
import { SaveBlHeaderDto } from './dto/save-bl-header-request.dto.js';

@Controller('bills')
export class BillsController {
  private logger = new Logger(BillsController.name);

  constructor(private billsService: BillsService) {}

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
  async saveBlHeader(
    @Body() saveBlHeaderDto: SaveBlHeaderDto,
  ) {
    const date = new Date();
    const dateFormat = `${date.getFullYear().toString().substring(2, 4)+(date.getMonth()+1).toString().padStart(2, '0')+date.getDate().toString().padStart(2, '0')}`
    const countBillToday = await this.billsService.getAllBlHeaderByWHSCode(saveBlHeaderDto.sotowhs)
    const countBillTodayFormat = countBillToday.toString().padStart(4, '0')
    const whsCodeFormat = saveBlHeaderDto.sotowhs.toString().padStart(4, '0')
    saveBlHeaderDto.sono = `BL${whsCodeFormat}-${dateFormat}-${countBillTodayFormat}`
    saveBlHeaderDto.sodate = date
    
    this.logger.log(
      ' body ' + JSON.stringify(saveBlHeaderDto.sono),
    );
    // return this.billsService.saveBlHeader(
    //   saveBlHeaderDto,
    // );
  }
}
