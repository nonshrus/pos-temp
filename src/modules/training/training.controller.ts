import { Body, ConflictException, Controller, Logger, Delete, HttpException } from '@nestjs/common';
import { TrainingService } from './training.service';

@Controller('training')
export class TrainingController {
  private logger = new Logger(TrainingController.name);

  constructor(private trainingService: TrainingService) { }

  @Delete('/')
  async restartTrainingDataBywarehouseCode(@Body() body: { warehouse_code?: string }) {
    if (process.env.MODE !== 'DEV') {
      throw new HttpException('Not Dev mode', 403);
    }
    const backlist = ['991', '992', '993', '994', '995'];
    const warehouseCode = body['warehouse_code'];
    const allowWarehouseCode = !backlist.includes(warehouseCode);

    if (allowWarehouseCode) {
      throw new ConflictException("can't restart other trining branch");
    }

    try {
      await Promise.all([
        this.trainingService.deleteBlByWarehousrCode(warehouseCode),
        this.trainingService.deleteRtByWarehousrCode(warehouseCode),
        this.trainingService.deleteBiByWarehousrCode(warehouseCode),
        this.trainingService.deleteWhsddByWarehousrCode(warehouseCode),
        this.trainingService.deleteWhsddccfdByWarehousrCode(warehouseCode),
        this.trainingService.deleteWhsddccfhByWarehousrCode(warehouseCode),
        this.trainingService.deleteWhsddshsryByWarehousrCode(warehouseCode),
        this.trainingService.deleteRunningOnlineByWarehousrCode(warehouseCode),
        this.trainingService.updateCreditByWarehouseCode(warehouseCode),
      ]);

      return {
        message: `Clean warehouse ${warehouseCode} information Completed`,
      };
    } catch (error) {
      const statusCode = error.code || error.status;

      throw new HttpException(error.message, statusCode);
    }
  }
}
