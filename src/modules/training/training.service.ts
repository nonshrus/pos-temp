// import { Injectable, Logger } from '@nestjs/common';
// import { InjectRepository } from '@nestjs/typeorm';
// import { BaseOptionParam } from 'src/common/query';
// import { Connection, Repository } from 'typeorm';
// import { WarehouseEntity } from './entities/warehouse.entity';

// @Injectable()
// export class WarehousesService {
//   private logger = new Logger(WarehousesService.name);

//   constructor(
//     private myposConnection: Connection,
//     @InjectRepository(WarehouseEntity)
//     private warehousesRepository: Repository<WarehouseEntity>,
//   ) {}

//   async deleteBlHeaderAndDetailByWarehousrCode(option: BaseOptionParam = { take: 100 }): Promise<WarehouseEntity[]> {
//     return  this.cashierHeaderRepository
//     .createQueryBuilder()
//     .delete()
//     .from(CashierHeaderEntity)
//     .where('ccfhwhs = :ccfhwhs', { ccfhwhs: cashierHeaderDto.ccfhwhs })
//     .andWhere('ccfhyyyy = :yyyy', { yyyy: getYear() })
//     .andWhere('ccfhmm = :mm', { mm: getMonth() })
//     .andWhere('ccfhdd = :dd', { dd: getDate() })
//     .andWhere('ccfhuid = :ccfhuid', {
//       ccfhuid: cashierHeaderDto.ccfhuid,
//     })
//     .andWhere('ccfhcashno = :ccfhcashno', {
//       ccfhcashno: cashierHeaderDto.ccfhcashno,
//     })
//     .execute();
//   }

//   async deleteBiHeaderAndDetailByWarehousrCode(warehouseCode: string): Promise<WarehouseEntity> {
//     return this.warehousesRepository.findOne({ wmwhs: warehouseCode });
//   }

//   async deleteRtHeaderAndDetailByWarehousrCode(warehouseCode: string): Promise<WarehouseEntity> {
//     return this.warehousesRepository.findOne({ wmwhs: warehouseCode });
//   }

//   async deleteRunningOnlineByWarehousrCode(warehouseCode: string): Promise<WarehouseEntity> {
//     return this.warehousesRepository.findOne({ wmwhs: warehouseCode });
//   }

//   async updateCreditByWarehousrCode(warehouseCode: string): Promise<WarehouseEntity> {
//     return this.warehousesRepository.findOne({ wmwhs: warehouseCode });
//   }

  
// }
