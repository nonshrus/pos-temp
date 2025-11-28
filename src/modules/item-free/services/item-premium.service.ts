import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ItemPremium } from '../entities/item-premium.entity';
import { Connection, In, Repository } from 'typeorm';
import { ItemPremiumRate } from '../entities/item-premium-rate.entity';
import { CreatePremiumRateDto } from '../dto/create-premium-rate.dto';
import { WarehousesService } from 'src/modules/warehouses/warehouses.service';
import { ItemEntity } from 'src/modules/items/entities/item.entity';
import { CreateItemPremiumDto } from '../dto/create-item-premium.dto';
import { find } from 'rxjs';

@Injectable()
export class ItemPremiumService {
  constructor(
    @InjectRepository(ItemPremium)
    private readonly itemPremiumRepository: Repository<ItemPremium>,
    @InjectRepository(ItemPremiumRate)
    private readonly itemPremiumRateRepository: Repository<ItemPremiumRate>,
    private warehouseservice: WarehousesService,
    @InjectRepository(ItemEntity)
    private readonly itemRepository: Repository<ItemEntity>,
    private readonly myposConnection: Connection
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
  async createItemPremiumRate(body: CreatePremiumRateDto) {
    const { warehouseCode, seq, priceStart, priceEnd } = body;

    const listWarehouse =
      warehouseCode[0] === 'all'
        ? (await this.warehouseservice.getAllWarehousesActive()).map((w) => w.wmwhs)
        : warehouseCode;

    // 🔍 1) หา record เดิมตาม warehouse ทั้งหมด
    const existingList = await this.itemPremiumRateRepository.find({
      where: {
        warehouseCode: In(listWarehouse),
        seq,
      },
    });

    // 🧠 flag ว่ามีบาง warehouse เป็น update
    const existingWarehouses = existingList.map((x) => x.warehouseCode);

    // 🔍 2) เช็คว่าทับช่วงของ seq อื่นหรือไม่
    const overlaps = await this.itemPremiumRateRepository
      .createQueryBuilder('ipr')
      .where('ipr.warehouseCode IN (:...listWarehouse)', { listWarehouse })
      .andWhere(':start <= ipr.priceEnd AND :end >= ipr.priceStart', {
        start: priceStart,
        end: priceEnd,
      })
      .andWhere('ipr.seq != :seq', { seq }) // exclude seq เดิม
      .getMany();

    if (overlaps.length > 0) {
      throw new BadRequestException('Overlapping price ranges found');
    }

    // 🛠 3) UPDATE เฉพาะ warehouse ที่มีอยู่ก่อนแล้ว
    for (const record of existingList) {
      record.priceStart = priceStart;
      record.priceEnd = priceEnd;
      await this.itemPremiumRateRepository.save(record);

      return {
        statusCode: 200,
        message: 'Upsert premium rate success',
      };
    }

    // 🆕 4) CREATE เฉพาะ warehouse ที่ยังไม่มี record
    const newWarehouses = listWarehouse.filter((w) => !existingWarehouses.includes(w));

    if (newWarehouses.length > 0) {
      const newRows = newWarehouses.map((w) => ({
        warehouseCode: w,
        seq,
        priceStart,
        priceEnd,
      }));

      await this.itemPremiumRateRepository.save(this.itemPremiumRateRepository.create(newRows));
    }

    return {
      statusCode: 200,
      message: 'Upsert premium rate success',
    };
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
        if (query.seq && query.seq !== 'all') {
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
          .leftJoinAndSelect('ip.rates', 'ipr');
        if (query.branch && query.branch !== 'all') {
          queryBuilder.where('ipr.warehouseCode = :branch', { branch: query.branch });
        }
        if (query.search) {
          queryBuilder.where('ip.barcode LIKE :barcode', { barcode: `%${query.search}%` });
        }
        if (query.seq && query.seq !== 'all') {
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
            warehouseCode: item.warehouseCode,
            seq: item.seq,
            barcode: item.barcode,
            qty: item.qty,
            itemName: itemInfo ? itemInfo.idesc : '',
            warehouseName: warehouse ? warehouse.wmdesc : '',
            priceStart: item.rates.length > 0 ? item.rates[0].priceStart : null,
            priceEnd: item.rates.length > 0 ? item.rates[0].priceEnd : null,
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

  async deletePremiumRateByWarehouse(body: {
    warehouseCode: string[];
    seq: string;
    priceStart: number;
    priceEnd: number;
  }) {
    const queryRunner = this.myposConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      let listWarehouse;
      if (body.warehouseCode[0] === 'all') {
        const warehouses = await this.warehouseservice.getAllWarehousesActive();
        listWarehouse = warehouses.map((item) => item.wmwhs);
      } else {
        listWarehouse = body.warehouseCode;
      }

      if (body.seq !== 'all') {
        await queryRunner.manager
          .createQueryBuilder()
          .delete()
          .from(ItemPremium)
          .where('piwhs IN (:...warehouseCode)', { warehouseCode: listWarehouse })
          .andWhere('piprono = :seq', { seq: body.seq })
          .execute();

        if (body.priceStart && body.priceEnd && body.priceStart > 0 && body.priceEnd > 0) {
          await queryRunner.manager
            .createQueryBuilder()
            .delete()
            .from(ItemPremiumRate)
            .where('pwhs IN (:...warehouseCode)', { warehouseCode: listWarehouse })
            .andWhere('pprono = :seq', { seq: body.seq })
            .andWhere('priceStart = :priceStart', { priceStart: body.priceStart })
            .andWhere('priceEnd = :priceEnd', { priceEnd: body.priceEnd })
            .execute();
        } else {
          await queryRunner.manager
            .createQueryBuilder()
            .delete()
            .from(ItemPremiumRate)
            .where('pwhs IN (:...warehouseCode)', { warehouseCode: listWarehouse })
            .andWhere('pprono = :seq', { seq: body.seq })
            .execute();
        }
      } else {
        await queryRunner.manager
          .createQueryBuilder()
          .delete()
          .from(ItemPremium)
          .where('piwhs IN (:...warehouseCode)', { warehouseCode: listWarehouse })
          .execute();

        if (body.priceStart && body.priceEnd && body.priceStart > 0 && body.priceEnd > 0) {
          await queryRunner.manager
            .createQueryBuilder()
            .delete()
            .from(ItemPremiumRate)
            .where('warehouseCode IN (:...warehouseCode)', { warehouseCode: listWarehouse })
            .andWhere('priceStart = :priceStart', { priceStart: body.priceStart })
            .andWhere('priceEnd = :priceEnd', { priceEnd: body.priceEnd })
            .execute();
        } else {
          await queryRunner.manager
            .createQueryBuilder()
            .delete()
            .from(ItemPremiumRate)
            .where('warehouseCode IN (:...warehouseCode)', { warehouseCode: listWarehouse })
            .execute();
        }
      }

      await queryRunner.commitTransaction();

      return {
        statusCode: 200,
        message: 'Delete premium rate by warehouse success',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new BadRequestException(error.message || 'Delete premium rate by warehouse failed');
    } finally {
      await queryRunner.release();
    }
  }

  async deleteItemsPremium(body: {
    warehouseCode: string[];
    seq: string;
    barcode: string[];
    priceStart: number;
    priceEnd: number;
  }) {
    try {
      let listWarehouse;
      if (body.warehouseCode[0] === 'all') {
        const warehouses = await this.warehouseservice.getAllWarehousesActive();
        listWarehouse = warehouses.map((item) => item.wmwhs);
      } else {
        listWarehouse = body.warehouseCode;
      }
      const where: any = {
        warehouseCode: In(listWarehouse),
        // priceStart: body.priceStart,
        // priceEnd: body.priceEnd,
      };
      if (body.seq && body.seq.toLowerCase() !== 'all') {
        where.seq = body.seq;
      }
      if (body.priceStart && body.priceStart > 0 && body.priceEnd && body.priceEnd > 0) {
        where.priceStart = body.priceStart;
        where.priceEnd = body.priceEnd;
      }
      const filterRange = await this.itemPremiumRateRepository.find({
        where,
      });
      if (!filterRange || filterRange.length === 0) {
        throw new BadRequestException('No premium rate found for the given criteria');
      }
      listWarehouse = filterRange.map((wh) => wh.warehouseCode);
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

      const filterRange = await this.itemPremiumRateRepository.find({
        where: {
          seq: data.seq,
          warehouseCode: In(selectedWarehouses),
          priceStart: data.priceStart,
          priceEnd: data.priceEnd,
        },
      });

      const allValues = filterRange.flatMap((warehouse) =>
        data.items.map((item) => ({
          warehouseCode: warehouse.warehouseCode,
          seq: data.seq,
          barcode: item.barcode,
          qty: item.qty,
        }))
      );

      const existed = await this.itemPremiumRepository.find({
        where: allValues.map((v) => ({
          warehouseCode: v.warehouseCode,
          barcode: v.barcode,
        })),
      });

      const existedKeys = new Set(existed.map((e) => `${e.warehouseCode}|${e.barcode}`));

      const duplicateItems = allValues.filter((v) =>
        existedKeys.has(`${v.warehouseCode}|${v.barcode}`)
      );
      const barcodeList = [...new Set(duplicateItems.map((item) => item.barcode))];
      const warehouseList = [...new Set(duplicateItems.map((item) => item.warehouseCode))];
      const warehouseData = await this.warehouseservice.getAllwarehouseCodeAndName(warehouseList);
      const itemData = await this.itemRepository.find({
        where: { iprod: In(barcodeList) },
        select: ['iprod', 'idesc'],
      });

      const newItems = allValues.filter((v) => !existedKeys.has(`${v.warehouseCode}|${v.barcode}`));

      if (newItems.length > 0) {
        await this.itemPremiumRepository
          .createQueryBuilder()
          .insert()
          .into('item_premium')
          .values(newItems)
          .execute();
      }
      const result = duplicateItems.map((d) => ({
        warehouseCode: d.warehouseCode,
        warehouseName: warehouseData.find((wh) => wh.wmwhs === d.warehouseCode).wmdesc,
        itemName: itemData.find((it) => it.iprod === d.barcode).idesc,
        seq: existed.find((e) => e.warehouseCode === d.warehouseCode && e.barcode === d.barcode)
          .seq,
        barcode: d.barcode,
      }));
      return {
        statusCode: 200,
        message: 'Insert completed with duplicate check',
        items: result,
      };
    } catch (error) {
      throw new BadRequestException(error.message || 'Create item premium failed');
    }
  }
}
