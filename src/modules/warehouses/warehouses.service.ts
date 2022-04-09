import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { BaseOptionParam } from 'src/common/query';
import { Connection, Repository } from 'typeorm';
import { WarehouseEntity } from './entities/warehouse.entity';

@Injectable()
export class WarehousesService {
  private logger = new Logger(WarehousesService.name);

  constructor(
    private myposConnection: Connection,
    @InjectRepository(WarehouseEntity)
    private warehousesRepository: Repository<WarehouseEntity>,
  ) {}

  async getAllWarehouses(option: BaseOptionParam = { take: 100 }): Promise<WarehouseEntity[]> {
    return this.warehousesRepository.find(option);
  }

  async getOneWarehouse(warehouseCode: string): Promise<WarehouseEntity> {
    return this.warehousesRepository.findOne({ wmwhs: warehouseCode });
  }

  async getWarehousePublic(warehouseCode: string): Promise<WarehouseEntity> {
    return this.warehousesRepository.findOne(
      { wmwhs: warehouseCode },
      {
        select: ['wmwhs', 'wmdesc', 'wmbrnno', 'wmbrnname'],
      },
    );
  }

  async searchWarehouseByCodeOrName(
    searchQuery: string,
    option: BaseOptionParam = { take: 10 },
  ): Promise<any> {
    this.logger.log('search ' + searchQuery);
    const search = await this.warehousesRepository
      .createQueryBuilder('warehouse')
      .where('warehouse.wmwhs LIKE :wmwhs OR warehouse.wmdesc LIKE :wmdesc ', {
        wmwhs: '%' + searchQuery + '%',
        wmdesc: '%' + searchQuery + '%',
      })
      .take(option.take)
      .getMany();
    return search;
  }

  async countAllWarehouses(): Promise<number> {
    return this.warehousesRepository.count();
  }
}
