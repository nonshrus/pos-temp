import { Injectable } from '@nestjs/common';
import { ItemFreeRepository } from './repositories/item-free.repository';
import { ItemFreeBranchRepository } from './repositories/item-free-branch.repository';
import { CreateItemFreeDto } from './dto/create-item-free.dto';
import { Connection } from 'typeorm';

@Injectable()
export class ItemFreeService {
  constructor(
    private readonly myposConnection: Connection,
    private readonly itemFreeRepository: ItemFreeRepository,
    private readonly itemFreeBranchRepository: ItemFreeBranchRepository
  ) {}

  async createItemFreeDto(createItemFreeDto: CreateItemFreeDto) {
    try {
      if (createItemFreeDto.ifbwhs[0] === 'all') {
        const warehouses = await this.myposConnection.query(`
        SELECT wmwhs
        FROM warehouse
        WHERE wmwhs < 500 
          AND wmactive = 'Y' 
          AND wmwhs NOT IN ('WBT','WHC','WPT')
      `);
        createItemFreeDto.ifbwhs = warehouses.map((wh) => wh.wmwhs);
      }

      for (const warehouse of createItemFreeDto.ifbwhs) {
        const existing = await this.itemFreeBranchRepository
          .createQueryBuilder('ifb')
          .where('ifb.ifbwhs = :ifbwhs', { ifbwhs: warehouse })
          .getOne();

        if (existing) {
          if (existing.ifbstatus === 'false') {
            await this.itemFreeBranchRepository
              .createQueryBuilder()
              .update('item_free_branch')
              .set({
                ifbstatus: 'true',
                ifbamount: createItemFreeDto.ifbamount,
                ifbupdate: new Date(),
                ifbcreateby: createItemFreeDto.ifbcreateby,
              })
              .where('ifbwhs = :ifbwhs', { ifbwhs: warehouse })
              .execute();
          } else {
            await this.itemFreeBranchRepository
              .createQueryBuilder()
              .update('item_free_branch')
              .set({
                ifbamount: createItemFreeDto.ifbamount,
                ifbupdate: new Date(),
                ifbcreateby: createItemFreeDto.ifbcreateby,
              })
              .where('ifbwhs = :ifbwhs', { ifbwhs: warehouse })
              .execute();
          }
        } else {
          await this.itemFreeBranchRepository
            .createQueryBuilder()
            .insert()
            .into('item_free_branch')
            .values({
              ifbwhs: warehouse,
              ifbstatus: 'true',
              ifbamount: createItemFreeDto.ifbamount,
              ifbcreateby: createItemFreeDto.ifbcreateby,
              ifbupdate: new Date(),
              ifbcreate: new Date(),
            })
            .execute();
        }
      }
      return {
        status: 201,
        message: 'Item free branches created/updated successfully',
      };
    } catch (error) {
      throw new Error('Failed to create item free branches: ' + error.message);
    }
  }

  async createItemFree(createItemFreeDto: CreateItemFreeDto) {
    try {
      await this.myposConnection.transaction(async (manager) => {
        for (const whs of createItemFreeDto.ifbwhs) {
          const existing = await manager
            .createQueryBuilder('item_free_branch', 'ifb')
            .where('ifb.ifbwhs = :ifbwhs', { ifbwhs: whs })
            .andWhere('ifb.ifbstatus = :ifbstatus', { ifbstatus: 'true' })
            .getOne();

          if (existing) {
            for (const barcode of createItemFreeDto.ifbarcode) {
              const findItemFree = await manager
                .createQueryBuilder('item_free', 'if')
                .where('if.ifbarcode = :ifbarcode', { ifbarcode: barcode })
                .andWhere('if.ifwhs = :ifwhs', { ifwhs: whs })
                .getOne();

              if (!findItemFree) {
                await this.itemFreeRepository
                  .createQueryBuilder()
                  .insert()
                  .into('item_free')
                  .values({
                    ifbarcode: barcode,
                    ifwhs: whs,
                    ifcreateby: createItemFreeDto.ifbcreateby,
                    ifcreate: new Date(),
                    ifupdate: new Date(),
                  })
                  .execute();
              } else {
                continue;
              }
            }
          }
        }
      });

      return {
        status: 201,
        message: 'Item free records created successfully',
      };
    } catch (error) {
      throw new Error('Failed to create item free records: ' + error.message);
    }
  }

  async findAllWarehouses(isCreatedBranch: string) {
    try {
      let query = this.itemFreeBranchRepository
        .createQueryBuilder('ifb')
        .select(['ifb.ifbwhs AS code']);

      if (isCreatedBranch === 'true') {
        query = query.where('ifb.ifbstatus = :status', { status: 'true' });
      } else if (isCreatedBranch === 'false') {
        query = query.where('ifb.ifbstatus = :status', { status: 'false' });
      }

      const warehouses = await query.getRawMany(); // ใช้ getRawMany เพราะ select alias
      const codes = warehouses.map((w) => w.code);

      if (codes.length === 0) {
        return { status: 200, data: [] };
      }

      const findNameWarehouses = await this.myposConnection.query(
        `
        SELECT wmwhs AS code, wmdesc AS name
        FROM warehouse
        WHERE wmwhs IN (?)
      `,
        [codes]
      );

      return {
        status: 200,
        data: findNameWarehouses,
      };
    } catch (error) {
      throw new Error('Failed to retrieve warehouses: ' + error.message);
    }
  }

  async findItemFree(
    query: {
      page: number;
      limit: number;
      search: string;
      branch: string | string[];
      filter: string;
    },
    skip: number
  ) {
    if (query.filter === 'branch') {
      const qb = this.itemFreeBranchRepository
        .createQueryBuilder('ifb')
        .select(['ifb.ifwhs', 'ifb.ifbstatus', 'ifb.ifbamount']);

      if (query.branch && query.branch !== 'all') {
        const branches = Array.isArray(query.branch) ? query.branch : [query.branch];
        qb.where('ifb.ifwhs IN (:...branches)', { branches });
      }

      const existing = await qb.limit(query.limit).offset(skip).getMany();

      if (existing.length === 0) {
        return {
          paging: { page: query.page, limit: query.limit, total: 0 },
          data: { item_free_branch: [] },
        };
      }

      const getNames = await this.myposConnection.query(
        `
      SELECT wmwhs AS code, wmdesc AS name
      FROM warehouse
      WHERE wmwhs IN (?)
    `,
        [existing.map((e) => e.ifbwhs)]
      );

      const result = existing.map((e) => {
        const warehouse = getNames.find((w) => w.code === e.ifbwhs);
        return {
          ifbwhs: e.ifbwhs,
          ifbwname: warehouse ? warehouse.name : null,
          ifbstatus: e.ifbstatus,
          ifbamount: e.ifbamount,
        };
      });

      return {
        paging: {
          page: query.page,
          limit: query.limit,
          total: await this.itemFreeBranchRepository.count(),
        },
        data: {
          item_free_branch: result,
        },
      };
    } else {
      const qb = this.itemFreeRepository.createQueryBuilder('if');

      if (query.branch && query.branch !== 'all') {
        const branches = Array.isArray(query.branch) ? query.branch : [query.branch];
        qb.where('if.ifwhs IN (:...branches)', { branches });
      }

      if (query.search) {
        if (!isNaN(Number(query.search))) {
          qb.andWhere('if.ifbarcode LIKE :search', {
            search: `%${query.search}%`,
          });
        } else {
          qb.andWhere('if.ifdesc LIKE :search', { search: `%${query.search}%` });
        }
      }

      const [data, total] = await qb.limit(query.limit).offset(skip).getManyAndCount();

      return {
        paging: {
          page: query.page,
          limit: query.limit,
          total,
        },
        data: {
          item_free: data,
        },
      };
    }
  }

  async findItemParcodeByBarcode(barcode: string) {
    try {
      const item = await this.myposConnection.query(
        `
        SELECT iprod as barcode,idesc as name
        FROM item
        LEFT JOIN item_barcode as itb on item.iprod = itb.parcode
        WHERE itb.barcode = ?
      `,
        [barcode]
      );

      if (item.length === 0) {
        return { status: 404, message: 'Item not found' };
      }
      return { status: 200, data: item[0] };
    } catch (error) {
      throw new Error('Failed to retrieve item parcode: ' + error.message);
    }
  }

  async removeItemFree(body: { ifwhs: string[]; ifbarcode: string[] }) {
    try {
      await this.myposConnection.transaction(async (manager) => {
        let warehouses = body.ifwhs;

        if (warehouses[0] === 'all') {
          const results = await this.itemFreeBranchRepository
            .createQueryBuilder('ifb')
            .select('ifb.ifbwhs', 'ifbwhs')
            .getRawMany();
          warehouses = results.map((r) => r.ifbwhs);
        }

        if (body.ifbarcode[0] === 'all') {
          await manager
            .createQueryBuilder()
            .delete()
            .from('item_free')
            .where('ifwhs IN (:...warehouses)', { warehouses })
            .execute();
          return;
        }

        await manager
          .createQueryBuilder()
          .delete()
          .from('item_free')
          .where('ifwhs IN (:...warehouses)', { warehouses })
          .andWhere('ifbarcode IN (:...barcodes)', {
            barcodes: body.ifbarcode,
          })
          .execute();
      });

      return {
        status: 200,
        message: 'Item free records removed successfully',
      };
    } catch (error) {
      throw new Error(`Failed to remove item free records: ${error.message}`);
    }
  }
}
