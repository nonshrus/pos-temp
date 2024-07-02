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
    private warehousesRepository: Repository<WarehouseEntity>
  ) {}

  async getAllWarehouses(option: BaseOptionParam = { take: 100 }): Promise<WarehouseEntity[]> {
    return this.warehousesRepository.find(option);
  }

  async getAllWarehousesActive(): Promise<WarehouseEntity[]> {
    const warehouses = await this.warehousesRepository.find({ wmactive: 'Y' });
    const branchs = [];
    warehouses.forEach((obj) => {
      if (Number(obj.wmwhs) <= 999) {
        branchs.push(obj);
      }
    });
    return branchs;
  }

  async getOneWarehouse(warehouseCode: string): Promise<WarehouseEntity> {
    return this.warehousesRepository.findOne({ wmwhs: warehouseCode });
  }

  async getWarehouse(warehouseCode: string): Promise<WarehouseEntity> {
    return this.warehousesRepository
      .createQueryBuilder('whs')
      .select([
        'whs.wmwhs',
        'whs.wmdesc',
        'whs.wmadd_no',
        'whs.wmadd_alley',
        'whs.wmadd_street',
        'whs.wmadd_moo',
        'whs.tmbn_code',
        'whs.ampr_code',
        'whs.prvn_code',
        'whs.wmtelno',
        'whs.wmbrnno',
        'whs.wmbrnname',
        'whs.wmowntype',
        'whs.wmtype',
      ])
      .addSelect(['tambon.tmbn_code', 'tambon.tmbn_name', 'tambon.tmbn_zipcode'])
      .leftJoin('whs.tambon', 'tambon')
      .addSelect(['amphur.ampr_code', 'amphur.ampr_name'])
      .leftJoin('whs.amphur', 'amphur')
      .addSelect(['province.prvn_code', 'province.prvn_name'])
      .leftJoin('whs.province', 'province')
      .andWhere({ wmwhs: warehouseCode })
      .getOne();
  }

  async getWarehousePublic(warehouseCode: string): Promise<WarehouseEntity> {
    return this.warehousesRepository.findOne(
      { wmwhs: warehouseCode },
      {
        select: ['wmwhs', 'wmdesc', 'wmbrnno', 'wmbrnname'],
      }
    );
  }

  async searchWarehouseByCodeOrName(
    searchQuery: string,
    option: BaseOptionParam = { take: 10 }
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

  publicWarehouseInfo(warehouse: WarehouseEntity) {
    return {
      code: warehouse.wmwhs,
      name: warehouse.wmdesc,
    };
  }
}
