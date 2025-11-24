import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { BaseOptionParam } from 'src/common/query';
import { Connection, In, Repository } from 'typeorm';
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
  async getAllwarehouseCodeAndName(warehouseCode: string[]): Promise<WarehouseEntity[]> {
    return this.warehousesRepository.find({
      where: { wmwhs: In(warehouseCode) },
      select: ['wmwhs', 'wmdesc'],
    });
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

  async getAllWarehousesForCoupon(query: {
    page: number;
    limit: number;
    status: string;
    warehouse_code: string;
  }) {
    try {
      const qb = this.warehousesRepository.createQueryBuilder('warehouse');

      // qb.where('warehouse.wmwhs < 500');
      qb.where('warehouse.wmwhs NOT IN (:...excludedCodes)', {
        excludedCodes: [/* '999', */ '991', 'WBT', 'WHC', 'WPT'],
      });
      qb.andWhere('warehouse.wmactive = :active', { active: 'Y' });

      if (query.status && query.status !== 'all') {
        qb.andWhere('warehouse.wmiscoupon = :status', { status: query.status });
      }

      if (query.warehouse_code && query.warehouse_code !== 'all') {
        qb.andWhere('warehouse.wmwhs IN (:...warehouse_code)', {
          warehouse_code: query.warehouse_code.split(','),
        });
      }
      const total = await qb.getCount();
      const data = await qb
        .select([
          'warehouse.wmwhs as code',
          'warehouse.wmdesc as name',
          'warehouse.wmiscoupon as coupon_status',
        ])
        .skip(Number(query.page - 1) * Number(query.limit))
        .take(query.limit)
        .getRawMany();

      return {
        paging: {
          page: query.page,
          limit: query.limit,
          total: total,
        },
        data: data,
      };
    } catch (error) {
      throw new Error(error);
    }
  }

  async getWarehouseCodesForCoupon(warehouseCode: string) {
    try {
      const warehouse = await this.warehousesRepository.findOne({
        where: { wmwhs: warehouseCode },
        select: ['wmwhs', 'wmdesc', 'wmiscoupon'],
      });
      if (!warehouse) {
        return {
          status: HttpStatus.NOT_FOUND,
          data: {},
        };
      }
      return {
        status: HttpStatus.OK,
        data: {
          code: warehouse.wmwhs,
          name: warehouse.wmdesc,
          coupon_status: warehouse.wmiscoupon,
        },
      };
    } catch (error) {
      throw new Error(error);
    }
  }

  async updateCouponStatusByWarehouseCode(warehouseCodes: string[], couponStatus: string) {
    try {
      if (warehouseCodes[0] === 'all') {
        const warehouseCodeExits = await this.warehousesRepository
          .createQueryBuilder('warehouse')
          // .where(`warehouse.wmwhs < 500`)
          .where('warehouse.wmwhs NOT IN (:...excludedCodes)', {
            excludedCodes: [/* '999', */ '991', 'WBT', 'WHC', 'WPT'],
          })
          .andWhere('warehouse.wmactive = :active', { active: 'Y' })
          .getMany();

        warehouseCodes = warehouseCodeExits.map((wh) => wh.wmwhs);
      }

      const result = await this.warehousesRepository
        .createQueryBuilder()
        .update(WarehouseEntity)
        .set({ wmiscoupon: couponStatus })
        .where('wmwhs IN (:...warehouseCodes)', { warehouseCodes })
        .execute();

      if (result.affected === 0) {
        return {
          status: HttpStatus.NOT_FOUND,
          message: 'No warehouses were updated',
        };
      }
      return {
        status: HttpStatus.OK,
        message: 'Coupon status updated successfully',
      };
    } catch (error) {
      throw new Error(error);
    }
  }
}
