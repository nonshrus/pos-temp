import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ItemPremium } from '../entities/item-premium.entity';
import { In, Repository } from 'typeorm';
import { ItemPremiumRate } from '../entities/item-premium-rate.entity';
import { CreatePremiumRateDto } from '../dto/create-premium-rate.dto';
import { WarehousesService } from 'src/modules/warehouses/warehouses.service';
import { ItemEntity } from 'src/modules/items/entities/item.entity';
import { CreateItemPremiumDto } from '../dto/create-item-premium.dto';

@Injectable()
export class ItemPremiumService {
  constructor(
    @InjectRepository(ItemPremium)
    private readonly itemPremiumRepository: Repository<ItemPremium>,
    @InjectRepository(ItemPremiumRate)
    private readonly itemPremiumRateRepository: Repository<ItemPremiumRate>,
    private warehouseservice: WarehousesService,
    @InjectRepository(ItemEntity)
    private readonly itemRepository: Repository<ItemEntity>
  ) {}
  async getRateBySequence() {
    try {
      const result = await this.itemPremiumRateRepository
        .createQueryBuilder('ipr')
        .select('ipr.seq', 'seq')
        .groupBy('ipr.seq')
        .orderBy('ipr.seq', 'ASC')
        .getRawMany();
      return {
        statusCode: 200,
        data: result,
      };
    } catch (error) {
      throw new BadRequestException(error.message || 'Get item premium rate failed');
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

      return { message: 'Upsert item premium rate success', statusCode: 200 };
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
      return {
        statusCode: 200,
        data: result,
      };
    } catch (error) {
      throw new BadRequestException(error.message || 'Get item premium rate failed');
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
      return {
        statusCode: 200,
        data: result,
      };
    } catch (error) {
      throw new BadRequestException(error.message || 'Get item premium rate failed');
    }
  }
  async getAllRate(
    query: {
      page: number;
      limit: number;
      filter: string;
      branch: string;
      search: string;
      seq: string;
    },
    skip: number
  ) {
    try {
      if (query.filter === 'branch') {
        const queryBuilder = this.itemPremiumRateRepository
          .createQueryBuilder('ipr')
          .select(['ipr.seq', 'ipr.warehouseCode', 'ipr.priceStart', 'ipr.priceEnd']);
        if (query.branch && query.branch !== 'all') {
          queryBuilder.where('ipr.warehouseCode = :branch', { branch: query.branch });
        }
        if (query.seq) {
          queryBuilder.andWhere('ipr.seq = :seq', { seq: query.seq });
        }
        const [data, total] = await queryBuilder.skip(skip).take(query.limit).getManyAndCount();
        const listwarehouse = data.map((item) => item.warehouseCode);
        const warehouseData = await this.warehouseservice.getAllwarehouseCodeAndName(listwarehouse);
        const finalData = data.map((item) => {
          const warehouse = warehouseData.find((wh) => wh.wmwhs === item.warehouseCode);
          return {
            ...item,
            warehouseName: warehouse ? warehouse.wmdesc : '',
          };
        });
        return {
          paging: {
            page: query.page,
            limit: query.limit,
            total: total,
          },
          data: finalData,
        };
      } else {
        const queryBuilder = this.itemPremiumRepository
          .createQueryBuilder('ip')
          .select(['ip.seq', 'ip.warehouseCode', 'ip.barcode', 'ip.qty']);
        if (query.search) {
          queryBuilder.where('ip.barcode LIKE :barcode', { barcode: `%${query.search}%` });
        }
        if (query.seq) {
          queryBuilder.andWhere('ip.seq = :seq', { seq: query.seq });
        }
        const [data, total] = await queryBuilder.skip(skip).take(query.limit).getManyAndCount();
        const listBarcode = data.map((item) => item.barcode);
        const listWarehouse = data
          .map((item) => item.warehouseCode)
          .reduce((acc, curr) => {
            if (!acc.includes(curr)) {
              acc.push(curr);
            }
            return acc;
          }, []);
        const warehouseData = await this.warehouseservice.getAllwarehouseCodeAndName(listWarehouse);
        const itemData = await this.itemRepository.find({
          where: { iprod: In(listBarcode) },
          select: ['iprod', 'idesc'],
        });
        const finalData = data.map((item) => {
          const itemInfo = itemData.find((it) => it.iprod === item.barcode);
          const warehouse = warehouseData.find((wh) => wh.wmwhs === item.warehouseCode);
          return {
            ...item,
            itemName: itemInfo ? itemInfo.idesc : '',
            warehouseName: warehouse ? warehouse.wmdesc : '',
          };
        });
        return {
          paging: {
            page: query.page,
            limit: query.limit,
            total: total,
          },
          data: finalData,
        };
      }
    } catch (error) {
      throw new BadRequestException(error.message || 'Get all item premium rate failed');
    }
  }

  async deletePremiumRateByWarehouse(body: { warehouseCode: string[]; seq: string }) {
    try {
      let listWarehouse;
      if (body.warehouseCode[0] === 'all') {
        const warehouses = await this.warehouseservice.getAllWarehousesActive();
        listWarehouse = warehouses.map((item) => item.wmwhs);
      } else {
        listWarehouse = body.warehouseCode;
      }
      if (body.seq !== 'all') {
        await this.itemPremiumRepository
          .createQueryBuilder()
          .delete()
          .from(ItemPremium)
          .where('piwhs IN (:...warehouseCode)', { warehouseCode: listWarehouse })
          .andWhere('piprono = :seq', { seq: body.seq })
          .execute();
        await this.itemPremiumRateRepository
          .createQueryBuilder()
          .delete()
          .from(ItemPremiumRate)
          .where('pwhs IN (:...warehouseCode)', { warehouseCode: listWarehouse })
          .andWhere('pprono = :seq', { seq: body.seq })
          .execute();
        return { statusCode: 200, message: 'Delete premium rate by warehouse success' };
      } else {
        await this.itemPremiumRepository
          .createQueryBuilder()
          .delete()
          .from(ItemPremium)
          .where('piwhs IN (:...warehouseCode)', { warehouseCode: listWarehouse })
          .execute();
        await this.itemPremiumRateRepository
          .createQueryBuilder()
          .delete()
          .from(ItemPremiumRate)
          .where('pwhs IN (:...warehouseCode)', { warehouseCode: listWarehouse })
          .execute();
        return { statusCode: 200, message: 'Delete premium rate by warehouse success' };
      }
    } catch (error) {
      throw new BadRequestException(error.message || 'Delete premium rate by warehouse failed');
    }
  }

  async deleteItemsPremium(body: { warehouseCode: string[]; seq: string; barcode: string[] }) {
    try {
      let listWarehouse;
      if (body.warehouseCode[0] === 'all') {
        const warehouses = await this.warehouseservice.getAllWarehousesActive();
        listWarehouse = warehouses.map((item) => item.wmwhs);
      } else {
        listWarehouse = body.warehouseCode;
      }
      if (body.seq !== 'all') {
        if (body.barcode.length > 0) {
          await this.itemPremiumRepository
            .createQueryBuilder()
            .delete()
            .from(ItemPremium)
            .where('piwhs IN (:...warehouseCode)', { warehouseCode: listWarehouse })
            .andWhere('piprono = :seq', { seq: body.seq })
            .andWhere('pibarcode IN (:...barcode)', { barcode: body.barcode })
            .execute();
          return { statusCode: 200, message: 'Delete items premium success' };
        } else {
          await this.itemPremiumRepository
            .createQueryBuilder()
            .delete()
            .from(ItemPremium)
            .where('piwhs IN (:...warehouseCode)', { warehouseCode: listWarehouse })
            .andWhere('piprono = :seq', { seq: body.seq })
            .execute();
          return { statusCode: 200, message: 'Delete items premium success' };
        }
      } else {
        if (body.barcode.length > 0) {
          await this.itemPremiumRepository
            .createQueryBuilder()
            .delete()
            .from(ItemPremium)
            .where('piwhs IN (:...warehouseCode)', { warehouseCode: listWarehouse })
            .andWhere('pibarcode IN (:...barcode)', { barcode: body.barcode })
            .execute();
        } else {
          await this.itemPremiumRepository
            .createQueryBuilder()
            .delete()
            .from(ItemPremium)
            .where('piwhs IN (:...warehouseCode)', { warehouseCode: listWarehouse })
            .execute();
        }
        return { statusCode: 200, message: 'Delete items premium success' };
      }
    } catch (error) {
      throw new BadRequestException(error.message || 'Delete items premium failed');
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
        statusCode: 200,
        message: 'Upsert item premium success',
      };
    } catch (error) {
      throw new BadRequestException(error.message || 'Upsert item premium failed');
    }
  }
}
