import { Body, Controller, Get, Logger, Post, Query } from '@nestjs/common';
import { GetAllRunningQuery } from './dto/get-all-running-query.dto';
import { RunningService } from './running.service';

@Controller('running')
export class RunningController {
  private logger = new Logger(RunningController.name);

  constructor(private runningService: RunningService) {}

  @Get('/')
  async getAllRunning(@Query() getAllRunningQuery: GetAllRunningQuery) {
    const running = await this.runningService.getAllRunning(getAllRunningQuery);
    return {
      data: running,
    };
  }

  @Get('/get')
  async getOneRunning(
    @Query('warehouse_code') warehouseCode: string,
    @Query('pos_no') posNo: string,
    @Query('running_type') runningType: string,
  ) {
    const running = await this.runningService.getOneRunning(warehouseCode, posNo, runningType);
    return {
      data: running,
    };
  }

  @Get('/new')
  async getNewRunningNo(
    @Query('warehouse_code') warehouseCode: string,
    @Query('pos_no') posNo: string,
    @Query('running_type') runningType: string,
  ) {
    const running = await this.runningService.getRunningNo(warehouseCode, posNo, runningType);
    return {
      data: running,
    };
  }
}
