import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { Connection, QueryRunner, Repository } from 'typeorm';
import { DateHelper } from '../../helpers/date.helper';
import { ItemMember } from '../item-members/entities/item-member.entity';
import { ItemEntity } from '../items/entities/item.entity';
import { ItemBarcodeEntity } from '../items/entities/item-barcode.entity';
import { FilterOrderDto } from './dto';
import { CustomersService } from '../customers/customers.service';
import { CustomerCouponEntity } from '../customers/entities';
import { VatService } from './vat.service';
import { PromotionDateEntityV2 } from '../promotions/entities/promotion-date-v2.entity';
import { WarehousesService } from '../warehouses/warehouses.service';
import { UsersService } from '../users/users.service';
import { OrderReturnsService } from '../order-returns/order-returns.service';
import { ItemsService } from '../items/items.service';
import { BlHeaderHistoryEntity } from './entities/blh-acc.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { BlDetailHistoryEntity } from './entities/bld-acc.entity';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';

@Injectable()
export class OrderSalesHistoryService {
  private logger = new Logger(OrderSalesHistoryService.name);

  constructor(
    private readonly myposConnection: Connection,
    // private readonly runningService: RunningService,
    // private readonly blHeaderRepository: BlHeaderRepository,
    private readonly customersService: CustomersService,
    private readonly warehousesService: WarehousesService,
    private readonly usersService: UsersService,
    @InjectRepository(BlHeaderHistoryEntity)
    private readonly blHeaderHistoryRepository: Repository<BlHeaderHistoryEntity>
  ) {}

  async getAllOrders(page = 1, pageSize = 20) {
    const offset = (page - 1) * pageSize;
    const limit = pageSize;
    return this.blHeaderHistoryRepository.find({
      skip: offset,
      take: limit,
      // order: { soduedate: 'DESC' },
    });
  }

  async countAllOrders(filters?: FilterOrderDto) {
    const where: Partial<BlHeaderHistoryEntity> = {};
    if (filters?.status) {
      where.sostatus = filters?.status;
    }
    if (filters?.date) {
      where.sodate = DateHelper.getDateTimeFormat00(new Date(filters?.date));
    }
    if (filters?.warehouse_code) {
      where.sotowhs = filters?.warehouse_code;
    }
    if (filters?.pos_no) {
      where.soposno = filters?.pos_no;
    }
    if (filters?.username) {
      where.uname = filters?.username;
    }
    return this.blHeaderHistoryRepository.count({ where });
  }

  async getOrder(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const order = await queryBuilder.findOne(BlHeaderHistoryEntity, { where: { sono: orderNo } });

    if (!order) {
      throw new HttpException(`Not found order ${orderNo}`, HttpStatus.NOT_FOUND);
    }

    if (!order?.sobino?.startsWith('BI')) {
      order.sobino = null;
    }

    return order;
  }

  async getOrderAndItems(orderNo: string, queryRunner?: QueryRunner) {
    const [order, items] = await Promise.all([this.getOrder(orderNo), this.getOrderItems(orderNo)]);

    if (!order) {
      throw new HttpException(`Invalid order ${orderNo}`, HttpStatus.FORBIDDEN);
    }

    const [couponMember, customer, customerBranch] = await Promise.all([
      this.getCouponCustomer(order?.cstcode, order?.sono),
      this.customersService.getOneCustomer(order.cstcode),
      this.customersService.getOneBranchesWithCustomer(order.cstcode, order.cstbcode),
    ]);

    // this.logger.log('Get order and items ' + orderNo, { ...order });
    const coupon_member = couponMember;
    const customer_branch = customerBranch;
    return { ...order, customer, customer_branch, coupon_member, items: items };
  }

  async getOrderItems(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const items = await queryBuilder.find(BlDetailHistoryEntity, {
      relations: ['unit'],
      where: { sono: orderNo },
    });

    const itemHasProduct = await Promise.all(
      items.map(async (item) => {
        const barcode = item.iprod;
        const product = await this.getProduct(barcode);
        return { ...item, product: product };
      })
    );

    // this.logger.log('Get order items ' + orderNo);

    return itemHasProduct;
  }

  async getProduct(barcode: string) {
    return this.myposConnection.manager
      .createQueryBuilder(ItemEntity, 'item')
      .select(['iprod', 'untcode', 'ipunit3', 'iacst', 'idesc'])
      .leftJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
      .andWhere('item_barcode.barcode = :barcode', { barcode: barcode })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .getRawOne();
  }

  async getCouponCustomer(customerCode: string, orderNo: string) {
    const coupon = await this.myposConnection.manager.findOne(CustomerCouponEntity, {
      customer_code: customerCode,
      issue_bill: orderNo,
    });
    if (!coupon) {
      return;
    }
    const couponMemberResponse = {
      customer_code: coupon.customer_code,
      issue_bill: coupon.issue_bill,
      begin_date: coupon.begin_date,
      expire_date: coupon.expire_date,
      discount: coupon.discount,
      coupon_no: coupon.coupon_no,
    };
    return couponMemberResponse;
  }

  // async getProductPriceMember(warehouse: string, barcode: string) {}

  async getPriceDiscountOnlyMember(warehouseCode: string, barcode: string) {
    const priceDiscountOnlyMember = await this.myposConnection.manager.findOne(ItemMember, {
      where: {
        member_warehouse: warehouseCode,
        member_barcode: barcode,
      },
    });

    return priceDiscountOnlyMember;
  }

  async getPriceDiscountsOnlyMember(warehouseCode: string) {
    const priceDiscountOnlyMember = await this.myposConnection.manager.find(ItemMember, {
      where: {
        member_warehouse: warehouseCode,
      },
    });

    return priceDiscountOnlyMember;
  }

  async getProductForMember(barcode: string, warehouseCode: string, queryRunner?: QueryRunner) {
    const productOnlyMember = queryRunner
      ? await queryRunner.manager.findOne(ItemMember, {
          where: {
            member_warehouse: warehouseCode,
            member_barcode: barcode,
          },
        })
      : await this.myposConnection.manager.findOne(ItemMember, {
          where: {
            member_warehouse: warehouseCode,
            member_barcode: barcode,
          },
        });

    return productOnlyMember;
  }

  async getProductForMemberActive(
    barcode: string,
    warehouseCode: string,
    queryRunner?: QueryRunner
  ) {
    const isPromotionActive = queryRunner
      ? await queryRunner.manager.findOne(PromotionDateEntityV2, {
          where: { warehouse_code: warehouseCode },
        })
      : await this.myposConnection.manager.findOne(PromotionDateEntityV2, {
          where: { warehouse_code: warehouseCode },
        });

    if (!isPromotionActive) {
      return;
    }

    const productOnlyMember = queryRunner
      ? await queryRunner.manager.findOne(ItemMember, {
          where: {
            member_warehouse: warehouseCode,
            member_barcode: barcode,
          },
        })
      : await this.myposConnection.manager.findOne(ItemMember, {
          where: {
            member_warehouse: warehouseCode,
            member_barcode: barcode,
          },
        });

    return productOnlyMember;
  }

  async countOrder(
    filter: { warehouse_code?: string; username?: string; pos_no?: string; date?: string },
    queryRunner?: QueryRunner
  ) {
    const query = queryRunner
      ? queryRunner.manager
          .createQueryBuilder(BlHeaderHistoryEntity, 'items')
          .select('count(item.sono)', 'count')
      : this.blHeaderHistoryRepository
          .createQueryBuilder('item')
          .select('count(item.sono)', 'count');
    if (filter?.warehouse_code) {
      query.where('item.sotowhs = :sotowhs', { sotowhs: filter?.warehouse_code });
    }
    if (filter?.username) {
      query.andWhere('item.uname = :uname', { uname: filter?.username });
    }
    if (filter?.pos_no) {
      query.andWhere('item.soposno = :soposno', { soposno: filter?.pos_no });
    }
    if (filter?.date) {
      query.andWhere('DATE(item.sodate) = DATE(:datenow)', {
        datenow: filter?.date,
      });
    }

    const result = await query.getRawOne();
    return (result?.count && parseInt(result?.count)) || 0;
  }

  async getOrdersWithItemsPublic(
    page: number,
    pageSize: number,
    filters: FilterOrderDto = {
      status: 'N',
      date: DateHelper.getDateFormat(),
    }
  ) {
    const offset = (page - 1) * pageSize;
    const limit = pageSize;
    const query = this.myposConnection.manager.createQueryBuilder(BlHeaderHistoryEntity, 'order');
    if (filters?.status) {
      query.where({ sostatus: filters?.status });
    }
    if (filters?.date) {
      query.andWhere({ sodate: DateHelper.getDateTimeFormat00(new Date(filters?.date)) });
    }
    if (filters?.warehouse_code) {
      query.andWhere({ sotowhs: filters?.warehouse_code });
    }
    if (filters?.pos_no) {
      query.andWhere({ soposno: filters?.pos_no });
    }
    if (filters?.username) {
      query.andWhere({ uname: filters?.username });
    }

    query.skip(offset);
    query.limit(limit);
    query.orderBy('soduedate', 'ASC');

    const orders = await query.getMany();

    const results = await Promise.all(
      orders.map(async (order) => {
        const [items, customer, customerBranch, warehouse, user] = await Promise.all([
          this.getOrderItems(order.sono),
          this.customersService.getOneCustomerPublic(order.cstcode),
          this.customersService.getOneBranchesWithCustomerPublic(order.cstcode, order.cstbcode),
          this.warehousesService.getWarehousePublic(order.sotowhs),
          this.usersService.getUserPublic(order.uname),
        ]);
        return {
          ...order,
          user: user,
          warehouse: warehouse,
          customer,
          customer_branch: customerBranch,
          items: items,
        };
      })
    );

    return results;
  }

  async searchBlHeaderWarehouse(warehouseCode: string, uname: string, posno: string) {
    const currentDate = DateHelper.getDateTimeFormat();
    this.logger.log('search blHeader by warehouse code ' + warehouseCode);
    this.logger.debug(currentDate);
    const bills = await this.myposConnection
      .createQueryBuilder(BlHeaderHistoryEntity, 'blh')
      .leftJoin('blh.user', 'u')
      .addSelect('u.uname')
      .addSelect('u.ufname')
      .addSelect('u.uwhs')
      .leftJoin('blh.warehouse', 'w')
      .addSelect('w.wmwhs')
      .addSelect('w.wmdesc')
      .addSelect('w.wmbrnno')
      .addSelect('w.wmbrnname')
      .leftJoin('blh.customer', 'cus')
      .addSelect('cus.title_code')
      .addSelect('cus.cstcode')
      .addSelect('cus.cstname')
      .addSelect('cus.csttype')
      .leftJoin('blh.childs', 'c')
      .addSelect('c.bld_pid')
      .addSelect('c.blh_pid')
      .addSelect('c.iprod')
      .addSelect('c.soserlno')
      .addSelect('c.soqty')
      .addSelect('c.sopricunit')
      .addSelect('c.sopricdisc')
      .addSelect('c.solineamt')
      .addSelect('c.socstunit')
      .addSelect('c.untcode')
      .leftJoinAndSelect('c.unit', 'unit')
      .addSelect('c.soqty')
      .addSelect('c.untconv')
      .addSelect('c.qty')
      .addSelect('c.soretflag')
      .addSelect('c.retqty')
      .addSelect('c.solinetype')
      .addSelect('c.soinserttime')
      .addSelect('c.socanceltime')
      .leftJoin('c.item', 'i')
      .addSelect('i.iprod')
      .addSelect('i.idesc')
      .where('blh.sotowhs = :warehouse_code', { warehouse_code: warehouseCode })
      .andWhere('blh.uname = :uname', { uname: uname })
      .andWhere('blh.soposno = :soposno', { soposno: posno })
      .andWhere('blh.sostatus = "N"')
      .andWhere('DATE(blh.sodate) = DATE(:current_date)', {
        current_date: currentDate,
      })
      .orderBy('blh.blh_pid, c.bld_pid', 'ASC')
      .getMany();
    return bills;
  }
}
