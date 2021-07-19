import { Controller, Get, Logger, Param, Query } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { BillsService } from './bills.service';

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
}
