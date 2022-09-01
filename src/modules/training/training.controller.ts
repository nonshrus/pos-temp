import { Body, ConflictException, NotFoundException, Param, Patch, Post, Put } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import { Controller, Get, Logger, Query, Delete } from '@nestjs/common';
import { TrainingService } from './training.service';

@Controller('training')
export class TrainingController {
  private logger = new Logger(TrainingController.name);

  constructor(private trainingService: TrainingService) { }

  @Delete('/')
  async restartTrainingDataBywarehouseCode(@Body() body: any) {
    if (body.warehouseCode != '991' ||
      body.warehouseCode != '992' ||
      body.warehouseCode != '993' ||
      body.warehouseCode != '994' ||
      body.warehouseCode != '995') {
      throw new ConflictException("can't restart other trining branch");
    }
    return await Promise.all([
      this.trainingService.deleteBlByWarehousrCode(body.warehouseCode),
      this.trainingService.deleteRtByWarehousrCode(body.warehouseCode),
      this.trainingService.deleteBiByWarehousrCode(body.warehouseCode),
      this.trainingService.deleteRunningOnlineByWarehousrCode(body.warehouseCode),
      this.trainingService.updateCreditByWarehouseCode(body.warehouseCode),
    ]);
  }

}

