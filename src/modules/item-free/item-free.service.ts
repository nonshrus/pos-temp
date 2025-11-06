import { Delete, Injectable } from '@nestjs/common';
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
          await this.itemFreeBranchRepository
            .createQueryBuilder()
            .update('item_free_branch')
            .set({
              ifbstatus: createItemFreeDto.ifbstatus,
              ifbamount: createItemFreeDto.ifbamount,
              ifbupdate: new Date(),
              ifbcreateby: createItemFreeDto.ifbcreateby,
            })
            .where('ifbwhs = :ifbwhs', { ifbwhs: warehouse })
            .execute();
        } else {
          await this.itemFreeBranchRepository
            .createQueryBuilder()
            .insert()
            .into('item_free_branch')
            .values({
              ifbwhs: warehouse,
              ifbstatus: createItemFreeDto.ifbstatus,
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
      await this.myposConnection.transaction(async (manager) => {
        for (const whs of createItemFreeDto.ifbwhs) {
          const existing = await manager
            .createQueryBuilder('item_free_branch', 'ifb')
            .where('ifb.ifbwhs = :ifbwhs', { ifbwhs: whs })
            .getOne();

          if (existing) {
            for (const barcode of createItemFreeDto.ifbarcode) {
              const findItemFree = await manager
                .createQueryBuilder('item_free', 'if')
                .where('if.ifbarcode = :ifbarcode', { ifbarcode: barcode })
                .andWhere('if.ifwhs = :ifwhs', { ifwhs: whs })
                .getOne();

              if (!findItemFree) {
                const findItemName = await this.myposConnection.query(
                  `
                    SELECT idesc
                    FROM item
                    WHERE iprod = ?
                  `,
                  [barcode]
                );
                if (!findItemName || findItemName.length === 0) {
                  continue;
                }
                await this.itemFreeRepository
                  .createQueryBuilder()
                  .insert()
                  .into('item_free')
                  .values({
                    ifbarcode: barcode,
                    ifdesc: findItemName[0].idesc,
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

  async updateItemFreeStatus(updateItemFreeDto: CreateItemFreeDto) {
    try {
      if (updateItemFreeDto.ifbwhs[0] === 'all') {
        const warehouses = await this.myposConnection.query(`
        SELECT wmwhs
        FROM warehouse
        WHERE wmwhs < 500 
          AND wmactive = 'Y' 
          AND wmwhs NOT IN ('WBT','WHC','WPT')
      `);
        updateItemFreeDto.ifbwhs = warehouses.map((wh) => wh.wmwhs);
      }
      const updatedAt = new Date();
      await this.itemFreeBranchRepository
        .createQueryBuilder()
        .update('item_free_branch')
        .set({
          ifbstatus: updateItemFreeDto.ifbstatus,
          ifbupdate: updatedAt,
          ifbcreateby: updateItemFreeDto.ifbcreateby,
        })
        .where('ifbwhs IN (:...whs)', { whs: updateItemFreeDto.ifbwhs })
        .execute();
      return {
        status: 200,
        message: 'Item free branches updated status successfully',
      };
    } catch (error) {
      throw new Error('Failed to update item free records: ' + error.message);
    }
  }

  async findAllWarehouses(isCreatedBranch: string) {
    try {
      let query = this.itemFreeBranchRepository
        .createQueryBuilder('ifb')
        .select(['ifb.ifbwhs AS code']);

      if (isCreatedBranch === 'true') {
        query = query.where('ifb.ifbstatus IN (:...status)', { status: ['true', 'false'] });
      } else if (isCreatedBranch === 'false') {
        const warehouse = await this.itemFreeBranchRepository
          .createQueryBuilder('ifb')
          .select(['ifb.ifbwhs AS code'])
          .getRawMany();

        const codes = warehouse.map((w) => `'${w.code}'`).join(',');
        const allWarehouses = await this.myposConnection.query(`
            SELECT wmwhs AS code, wmdesc AS name
            FROM warehouse
            WHERE wmwhs NOT IN (${codes || "''"})
              AND wmwhs < 500
              AND wmactive = 'Y'
              AND wmwhs NOT IN ('WBT','WHC','WPT')
          `);

        return {
          status: 200,
          data: allWarehouses,
        };
      } else {
        const allWarehouses = await this.myposConnection.query(`
            SELECT wmwhs AS code, wmdesc AS name
            FROM warehouse
            WHERE wmwhs < 500
              AND wmactive = 'Y'
              AND wmwhs NOT IN ('WBT','WHC','WPT')
          `);

        return {
          status: 200,
          data: allWarehouses,
        };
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
        WHERE wmwhs IN (?) AND wmactive = 'Y'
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

  async findIsCheckPrice(branch: string, price: string) {
    try {
      const result = await this.itemFreeBranchRepository
        .createQueryBuilder('ifb')
        .where('ifb.ifbwhs = :branch', { branch })
        .andWhere('ifb.ifbamount >= :price', { price: Number(price) })
        .andWhere('ifb.ifbstatus = :status', { status: 'true' })
        .getOne();
      if (result) return { status: 200, isCheckPrice: true };
      else return { status: 200, isCheckPrice: false };
    } catch (error) {
      throw new Error('Failed to retrieve is check price: ' + error.message);
    }
  }

  async findItemFree(
    query: {
      page: number;
      limit: number;
      search: string;
      branch: string;
      filter: string;
      status: string;
    },
    skip: number
  ) {
    if (query.filter === 'branch') {
      const qb = this.itemFreeBranchRepository
        .createQueryBuilder('ifb')
        .select(['ifb.ifbwhs', 'ifb.ifbstatus', 'ifb.ifbamount']);

      if (query.branch && query.branch !== 'all') {
        const branches = query.branch.split(',');
        qb.where('ifb.ifbwhs IN (:...branches)', { branches });
      }

      if (query.status) {
        qb.andWhere('ifb.ifbstatus = :status', { status: query.status });
      }

      const existing = await qb.limit(query.limit).offset(skip).getMany();

      if (existing.length === 0) {
        return {
          paging: { page: query.page, limit: query.limit, total: 0 },
          data: [],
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
        data: result,
      };
    } else {
      const qb = this.itemFreeRepository.createQueryBuilder('if');

      if (query.branch && query.branch !== 'all') {
        const branches = query.branch.split(',');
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

      const data = await qb.limit(query.limit).offset(skip).getMany();

      if (data.length === 0) {
        return {
          paging: { page: query.page, limit: query.limit, total: 0 },
          data: [],
        };
      }

      const getNames = await this.myposConnection.query(
        `
        SELECT wmwhs AS code, wmdesc AS name
        FROM warehouse
        WHERE wmwhs IN (?)
        `,
        [data.map((e) => e.ifwhs)]
      );

      const result = data.map((e) => {
        const warehouse = getNames.find((w) => w.code === e.ifwhs);
        const code = e.ifwhs;
        delete e.ifwhs;
        return {
          ifbwhs: code,
          ifbwname: warehouse ? warehouse.name : null,
          ...e,
        };
      });

      return {
        paging: {
          page: query.page,
          limit: query.limit,
          total: await this.itemFreeRepository.count(),
        },
        data: result,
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
