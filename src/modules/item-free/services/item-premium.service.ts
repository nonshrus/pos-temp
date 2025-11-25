import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ItemPremium } from '../entities/item-premium.entity';
import { Repository } from 'typeorm';
import { ItemPremiumRate } from '../entities/item-premium-rate.entity';
import { CreatePremiumRateDto } from '../dto/create-premium-rate.dto';
import { WarehousesService } from 'src/modules/warehouses/warehouses.service';
import { CreateItemPremiumDto } from '../dto/create-item-premium.dto';

@Injectable()
export class ItemPremiumService {
  constructor(
    @InjectRepository(ItemPremium)
    private readonly itemPremiumRepository: Repository<ItemPremium>,
    @InjectRepository(ItemPremiumRate)
    private readonly itemPremiumRateRepository: Repository<ItemPremiumRate>,
    private warehouseservice: WarehousesService
  ) {}
  async getRateBySequence() {
    try {
      const result = await this.itemPremiumRateRepository
        .createQueryBuilder('ipr')
        .select('ipr.seq', 'seq')
        .groupBy('ipr.seq')
        .orderBy('ipr.seq', 'ASC')
        .getRawMany();
      return { data: result };
    } catch (error) {
      throw error;
    }
  }
  async createItemPremiumRate(data: CreatePremiumRateDto) {
    try {
      const listWarehouse =
        data.warehouseCode[0]?.toLowerCase() === 'all'
          ? (await this.warehouseservice.getAllWarehousesActive()).map((w) => w.wmwhs)
          : data.warehouseCode;

      await this.itemPremiumRateRepository
        .createQueryBuilder()
        .insert()
        .into('item_premium_rate')
        .values(
          listWarehouse.map((warehouseCode) => ({
            warehouseCode,
            seq: data.seq,
            priceStart: data.priceStart,
            priceEnd: data.priceEnd,
          }))
        )
        .orUpdate(['pfamt', 'ptamt'], ['warehouseCode', 'seq'])
        .execute();

      return { message: 'Upsert item premium rate success' };
    } catch (error) {
      throw new BadRequestException(error.message || 'Upsert item premium rate failed');
    }
  }

  async getSequenceByWarehouseCode(warehouseCode: string) {
    try {
      let listWarehouse;
      if (warehouseCode.toLowerCase() === 'all') {
        const warehouses = await this.warehouseservice.getAllWarehousesActive();
        listWarehouse = warehouses.map((item) => item.wmwhs);
      } else {
        listWarehouse = warehouseCode.split(',');
      }
      const result = await this.itemPremiumRateRepository
        .createQueryBuilder('ipr')
        .select('ipr.seq', 'seq')
        // .addSelect('ipr.warehouseCode', 'warehouseCode')
        .addSelect('ipr.priceStart', 'priceStart')
        .addSelect('ipr.priceEnd', 'priceEnd')
        .where('ipr.warehouseCode IN (:...listWarehouse)', { listWarehouse })
        .groupBy('ipr.seq')
        .addGroupBy('ipr.priceStart')
        .addGroupBy('ipr.priceEnd')
        .orderBy('ipr.seq', 'ASC')
        .getRawMany();
      // const data = result.map((item) => ({
      //   seq: item.seq,
      //   priceStart: item.priceStart,
      //   priceEnd: item.priceEnd,
      // }));
      return { data: result };
    } catch (error) {
      throw error;
    }
  }

  async getRateByOneSequence(seq: string) {
    try {
      const result = await this.itemPremiumRateRepository
        .createQueryBuilder('ipr')
        .select('ipr.seq', 'seq')
        .addSelect('MIN(ipr.warehouseCode)', 'warehouseCode')
        .addSelect('ipr.priceStart', 'priceStart')
        .addSelect('ipr.priceEnd', 'priceEnd')
        .where('ipr.seq = :seq', { seq })
        .groupBy('ipr.seq')
        .addGroupBy('ipr.priceStart')
        .addGroupBy('ipr.priceEnd')
        .orderBy('ipr.seq', 'ASC')
        .getRawMany();
      return { data: result };
    } catch (error) {
      throw error;
    }
  }

  async createItemPremium(data: CreateItemPremiumDto) {
    try {
      const selectedWarehouses =
        data.branch[0]?.toLowerCase() === 'all'
          ? (await this.warehouseservice.getAllWarehousesActive()).map((w) => w.wmwhs)
          : data.branch;

      const values = selectedWarehouses.flatMap((whs) =>
        data.items.map((item) => ({
          warehouseCode: whs,
          seq: data.seq,
          barcode: item.barcode,
          qty: item.qty,
        }))
      );

      await this.itemPremiumRepository
        .createQueryBuilder()
        .insert()
        .into('item_premium')
        .values(values)
        .orUpdate(['piqty'], ['piwhs', 'piprono', 'pibarcode'])
        .execute();

      return {
        status: 200,
        message: 'Upsert item premium success',
      };
    } catch (error) {
      throw new BadRequestException(error.message || 'Upsert item premium failed');
    }
  }
}
