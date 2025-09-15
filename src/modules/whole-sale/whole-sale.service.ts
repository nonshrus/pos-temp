import { Injectable } from '@nestjs/common';
import { WholesaleRepository } from './repositories/whole-sale.repository';
import { FindWholesaleDto } from './dto/find-whole-sale.dto';
import { CreateWholesaleDto } from './dto/create-whole-sale.dto';
import { UnitRepository } from '../items/repositories/unit.repository';
import { ItemBarcodeRepository } from '../items/repositories/item-barcode.repository';
import { WarehouseRepository } from '../warehouses/repositories/warehouse.repository';
import { CreateWholesaleInterface } from './interfaces/create-whole-sale.interface';
import { DeleteWholesaleDto } from './dto/delete-whole-sale.dto';
import { InjectConnection } from '@nestjs/typeorm';
import { Connection } from 'typeorm';
import { ItemUnitRepository } from '../items/repositories/item-unit.repository';
import { ItemRepository } from '../items/repositories/item.repository';

@Injectable()
export class WholesaleService {
  constructor(
    private wholesaleRepository: WholesaleRepository,
    private readonly unitRepository: UnitRepository,
    private readonly itemBarcodeRepository: ItemBarcodeRepository,
    private readonly warehouseRepository: WarehouseRepository,
    private readonly itemUnitRepository: ItemUnitRepository,
    private readonly itemRepository: ItemRepository,
    @InjectConnection('wms_tj') private readonly wmsTJConnection: Connection
  ) {}

  async getWarehouseByDm(dm: string) {
    const result = (await this.wmsTJConnection.query(`
    SELECT code FROM retail_structure WHERE dm = '${dm}'
    `)) as {
      code: string;
    }[];
    return result || [];
  }

  async getWarehouseByRm(rm: string) {
    const result = (await this.wmsTJConnection.query(`
    SELECT code FROM retail_structure WHERE rm = '${rm}'
    `)) as {
      code: string;
    }[];
    return result || [];
  }

  async findAll(query: FindWholesaleDto) {
    const { search, warehouse_code, dm, rm, wholesale_state, barcode, level } = query;

    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 20;

    const queryBuilder = this.wholesaleRepository.createQueryBuilder('w');
    if (barcode) {
      queryBuilder.andWhere('w.barcode = :barcode', { barcode });
    }

    if (level && level !== 'A') {
      queryBuilder.andWhere('w.level = :level', { level });
    }

    if (warehouse_code) {
      queryBuilder.andWhere('w.warehouse_code = :warehouse_code', { warehouse_code });
    } else if (dm) {
      const result = await this.getWarehouseByDm(dm);
      const warehouseCodes = result.map((item) => item.code);
      if (warehouseCodes.length > 0) {
        queryBuilder.andWhere('w.warehouse_code IN (:...warehouseCodes)', {
          warehouseCodes,
        });
      }
    } else if (rm) {
      const result = await this.getWarehouseByRm(rm);
      const warehouseCodes = result.map((item) => item.code);
      if (warehouseCodes.length > 0) {
        queryBuilder.andWhere('w.warehouse_code IN (:...warehouseCodes)', {
          warehouseCodes,
        });
      }
    }

    if (wholesale_state && wholesale_state !== 'A') {
      queryBuilder.andWhere('w.wholesale_state = :wholesale_state', { wholesale_state });
    }

    if (search) {
      const [field, value] = search.split(':');
      if (field && value) {
        const allowedFields = ['barcode', 'unit_code', 'warehouse_code', 'created_by'];
        if (allowedFields.includes(field)) {
          queryBuilder.andWhere(`w.${field} LIKE :searchValue`, {
            searchValue: `%${value}%`,
          });
        }
      }
    }

    const offset = (page - 1) * limit;
    queryBuilder.skip(offset).take(limit);

    queryBuilder.orderBy('w.created_date', 'DESC');

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      paging: {
        page: Number(page),
        limit: Number(limit),
        total,
      },
      data: data,
    };
  }

  async findOne(warehouse_code: string, barcode: string, level?: string) {
    const queryBuilder = this.wholesaleRepository
      .createQueryBuilder('w')
      .where('w.warehouse_code = :warehouse_code', { warehouse_code })
      .andWhere('w.barcode = :barcode', { barcode });

    if (level && level !== 'A') {
      queryBuilder.andWhere('w.level = :level', { level });
      const wholesale = await queryBuilder.getOne();

      if (!wholesale) {
        return { statusCode: 404, message: 'not found' };
      }

      const [item, itemUnit] = await Promise.all([
        this.itemRepository
          .createQueryBuilder('i')
          .select('i.idesc')
          .where('i.iprod = :iprod', { iprod: barcode })
          .getOne(),
        this.itemUnitRepository
          .createQueryBuilder('iu')
          .select('iu.untdesc')
          .where('iu.untcode = :untcode', { untcode: wholesale.unit_code })
          .getOne(),
      ]);

      if (!item) return { statusCode: 404, message: 'item not found' };
      if (!itemUnit) return { statusCode: 404, message: 'unit not found' };

      return {
        data: { ...wholesale, name: item.idesc, unit_desc: itemUnit.untdesc },
      };
    } else {
      const wholesales = await queryBuilder.getMany();
      if (!wholesales || wholesales.length === 0) {
        return { statusCode: 404, message: 'not found' };
      }

      const unitCodes = wholesales.map((w) => w.unit_code);
      const [item, itemUnits] = await Promise.all([
        this.itemRepository
          .createQueryBuilder('i')
          .select('i.idesc')
          .where('i.iprod = :iprod', { iprod: barcode })
          .getOne(),
        this.itemUnitRepository
          .createQueryBuilder('iu')
          .select(['iu.untcode', 'iu.untdesc'])
          .where('iu.untcode IN (:...unitCodes)', { unitCodes })
          .getMany(),
      ]);

      const unitDescMap = new Map(itemUnits.map((u) => [u.untcode, u.untdesc]));

      const results = wholesales.map((wholesale) => ({
        ...wholesale,
        name: item ? item.idesc : '',
        unit_desc: unitDescMap.get(wholesale.unit_code) || '',
      }));

      return { data: results };
    }
  }

  async getUnitInfoByBarcode(barcode: string) {
    try {
      const itemBarcode = await this.itemBarcodeRepository
        .createQueryBuilder('ib')
        .select('ib.parcode')
        .where('ib.barcode = :barcode', { barcode })
        .andWhere('ib.baractive = :active', { active: 'Y' })
        .getOne();

      if (!itemBarcode) {
        return {
          statusCode: 404,
          message: 'barcode not found',
        };
      }

      const unitInfo = await this.unitRepository
        .createQueryBuilder('u')
        .select(['u.untcode as unit_code', 'u.unitconv as unit_conv', 'u.unitp1 as price'])
        .where('u.iprod = :iprod', { iprod: itemBarcode.parcode })
        .andWhere('u.unitactive = :active', { active: 'Y' })
        .andWhere('u.unitseq = 1')
        .getRawOne();

      if (!unitInfo) {
        return {
          statusCode: 404,
          message: 'unit not found',
        };
      }

      return {
        statusCode: 200,
        data: unitInfo,
      };
    } catch (error) {
      return {
        statusCode: 404,
        message: 'failed to get unit info',
        error: error.message,
      };
    }
  }

  async getAllActiveWarehouses() {
    return this.warehouseRepository
      .createQueryBuilder('w')
      .select(['w.wmwhs'])
      .where('w.wmactive = :active', { active: 'Y' })
      .getMany();
  }

  async getWarehousesByCodes(codes: string[]) {
    return this.warehouseRepository
      .createQueryBuilder('w')
      .select(['w.wmwhs as code, w.wmdesc as name'])
      .where('w.wmactive = :active', { active: 'Y' })
      .andWhere('w.wmwhs IN (:...codes)', { codes })
      .getRawMany();
  }

  async createOrUpdate(createWholesaleDto: CreateWholesaleDto) {
    const { qty, barcode, level, price, wholesale_state, created_by } = createWholesaleDto;
    let { warehouse_code } = createWholesaleDto;

    try {
      if (!['1', '2'].includes(level)) {
        return {
          statusCode: 404,
          message: 'level not found',
        };
      }

      if (warehouse_code.includes('A')) {
        const activeWarehouses = await this.getAllActiveWarehouses();
        const activeWarehouseCodes = activeWarehouses.map((wh) => wh.wmwhs);
        warehouse_code = activeWarehouseCodes;
      }

      const unitResponse = await this.getUnitInfoByBarcode(barcode);

      if (unitResponse.statusCode !== 200) {
        return unitResponse;
      }

      const { unit_code, unit_conv } = unitResponse.data;

      let warehousesWithoutLevel1 = [];
      if (level === '2') {
        const level1Records = await this.wholesaleRepository
          .createQueryBuilder('w')
          .select(['w.warehouse_code'])
          .where('w.barcode = :barcode', { barcode })
          .andWhere('w.warehouse_code IN (:...warehouse_codes)', {
            warehouse_codes: warehouse_code,
          })
          .andWhere('w.level = :level', { level: '1' })
          .getMany();

        const level1WarehouseCodes = level1Records.map((record) => record.warehouse_code);
        warehousesWithoutLevel1 = warehouse_code.filter(
          (code) => !level1WarehouseCodes.includes(code)
        );
      }

      const existingRecords = await this.wholesaleRepository
        .createQueryBuilder('w')
        .select(['w.warehouse_code'])
        .where('w.barcode = :barcode', { barcode })
        .andWhere('w.warehouse_code IN (:...warehouse_codes)', { warehouse_codes: warehouse_code })
        .andWhere('w.level = :level', { level })
        .getMany();

      const existingWarehouseCodes = existingRecords.map((record) => record.warehouse_code);

      let processableWarehouses = warehouse_code;
      if (level === '2' && warehousesWithoutLevel1.length > 0) {
        processableWarehouses = warehouse_code.filter(
          (code) => !warehousesWithoutLevel1.includes(code)
        );
      }

      const processableExisting = existingWarehouseCodes.filter((code) =>
        processableWarehouses.includes(code)
      );

      const processableNew = processableWarehouses.filter(
        (code) => !existingWarehouseCodes.includes(code)
      );

      if (processableExisting.length > 0) {
        const updateData: CreateWholesaleInterface = {
          unit_code,
          unit_conv,
          price,
          created_by,
          created_date: new Date(),
        };

        if (qty) {
          updateData.qty = qty;
        }

        if (wholesale_state) {
          updateData.wholesale_state = wholesale_state;
        }

        await this.wholesaleRepository
          .createQueryBuilder()
          .update()
          .set(updateData)
          .where('barcode = :barcode', { barcode })
          .andWhere('warehouse_code IN (:...warehouse_codes)', {
            warehouse_codes: processableExisting,
          })
          .andWhere('level = :level', { level })
          .execute();
      }

      if (processableNew.length > 0) {
        const insertValues = processableNew.map((warehouse_code) => ({
          barcode,
          warehouse_code,
          level,
          qty,
          unit_code,
          unit_conv,
          price,
          wholesale_state,
          created_by,
          created_date: new Date(),
        }));

        await this.wholesaleRepository.createQueryBuilder().insert().values(insertValues).execute();
      }

      if (level === '2' && warehousesWithoutLevel1.length > 0) {
        const errorWarehouseDetails = await this.getWarehousesByCodes(warehousesWithoutLevel1);
        return {
          statusCode: 200,
          message: 'some warehouse not have state 1',
          error_warehouse_list: errorWarehouseDetails,
        };
      }

      return {
        statusCode: 200,
        message: 'create success',
      };
    } catch (error) {
      return {
        statusCode: 500,
        message: 'create failed',
        error: error.message,
      };
    }
  }

  async delete(deleteWholesaleDto: DeleteWholesaleDto) {
    const { barcode, warehouse_code, level } = deleteWholesaleDto;

    try {
      if (level === '1') {
        const level2CheckQuery = this.wholesaleRepository
          .createQueryBuilder('w')
          .select(['w.warehouse_code', 'w.barcode'])
          .where('w.level = :level', { level: '2' });

        if (warehouse_code)
          level2CheckQuery.andWhere('w.warehouse_code = :warehouse_code', { warehouse_code });
        if (barcode) level2CheckQuery.andWhere('w.barcode = :barcode', { barcode });

        const existingLevel2 = await level2CheckQuery.getMany();

        if (existingLevel2.length > 0) {
          const errorWarehouses = [...new Set(existingLevel2.map((r) => r.warehouse_code))];
          const errorBarcodes = [...new Set(existingLevel2.map((r) => r.barcode))];
          const errorWarehouseDetails = await this.getWarehousesByCodes(errorWarehouses);
          return {
            statusCode: 404,
            message: 'cannot delete level 1 while level 2 exists',
            error_warehouse_list: errorWarehouseDetails,
            error_barcode_list: errorBarcodes,
          };
        }
      }

      if (!warehouse_code && !barcode) {
        return { statusCode: 400, message: 'barcode or warehouse_code is required' };
      }

      const deleteQuery = this.wholesaleRepository
        .createQueryBuilder()
        .delete()
        .where('level = :level', { level });

      if (warehouse_code)
        deleteQuery.andWhere('warehouse_code = :warehouse_code', { warehouse_code });
      if (barcode) deleteQuery.andWhere('barcode = :barcode', { barcode });

      const result = await deleteQuery.execute();

      if (result.affected === 0) {
        return { statusCode: 404, message: 'not found' };
      }

      return { statusCode: 200, message: 'delete success' };
    } catch (error) {
      return { statusCode: 500, message: 'delete failed', error: error.message };
    }
  }
}
