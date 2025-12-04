import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  Between,
  Connection,
  EntityManager,
  In,
  LessThanOrEqual,
  Like,
  MoreThanOrEqual,
  Not,
  QueryRunner,
} from 'typeorm';
import { DateHelper } from '../../helpers/date.helper';
import { BlDetailEntity } from '../bills/entities/bl-detail.entity';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { ItemMember } from '../item-members/entities/item-member.entity';
import { ItemEntity } from '../items/entities/item.entity';
import { ItemBarcodeEntity } from '../items/entities/item-barcode.entity';
import { RunningService } from '../running/running.service';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { CustomerEntity } from '../customers/entities/customer.entity';
import { ItemLineDiscountEntity } from '../items/entities/item-line-discount.entity';
import { NumberHelper } from '../../helpers/number.helper';
import {
  UpdateOrderItemDto,
  CreateSaleOrderDto,
  UpdateSaleOrderDto,
  CreateSaleOrderItemDto,
  CreateReturnDto,
  DiscountOrderDto,
  FilterOrderDto,
} from './dto';
import { RtHeaderEntity, RtDetailEntity } from '../order-returns/entities';
import { CustomersService } from '../customers/customers.service';
import { CustomerCouponEntity } from '../customers/entities';
import { VatService } from './vat.service';
import { DiscountBillPeriodEntity } from '../coupons/entities/discount-bill-period.entity';
import { PromotionDateEntityV2 } from '../promotions/entities/promotion-date-v2.entity';
import { WarehousesService } from '../warehouses/warehouses.service';
import { UsersService } from '../users/users.service';
import { OrderReturnsService } from '../order-returns/order-returns.service';
import { ItemsService } from '../items/items.service';
import { OrderSalesHistoryService } from './order-sales-history.service';
import { CustomerCouponsService } from '../customers/customer-coupons.service';
import { DiscountBillsService } from './discount-bills.service';
import { CustomerScoresService } from '../customers/customer-scores.service';
import { PaymentsService } from '../payments/payments.service';
import { PaymentOrderDto } from '../payments/dto';
import { SaleCheckingService } from './sale-checking.service';
import { BlHeaderHistoryEntity } from './entities/blh-acc.entity';
import { BlDetailHistoryEntity } from './entities/bld-acc.entity';
import { OrdersItemsService } from './services/orders-items.service';
import { OrdersItemsHelper } from './helpers/orders-items.helper';
import { CouponConfigEntity } from '../coupons/entities/coupon-config.entity';
import { BillBuffetEntity } from './entities/bill-buffet.entity';
import { ItemFreeBranchRepository } from '../item-free/repositories/item-free-branch.repository';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm/index.js';
import { ItemPremiumRate } from '../item-free/entities/item-premium-rate.entity';
import { ItemPremium } from '../item-free/entities/item-premium.entity';
@Injectable()
export class OrderSalesService {
  private logger = new Logger(OrderSalesService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly runningService: RunningService,
    private readonly blHeaderRepository: BlHeaderRepository,
    private readonly customersService: CustomersService,
    private readonly warehousesService: WarehousesService,
    private readonly usersService: UsersService,
    private readonly orderReturnService: OrderReturnsService,
    private readonly vatService: VatService,
    private readonly itemsService: ItemsService,
    private readonly orderSalesHistoryService: OrderSalesHistoryService,
    private readonly customerScoresService: CustomerScoresService,
    private readonly customerCouponsService: CustomerCouponsService,
    private readonly paymentsService: PaymentsService,
    private readonly discountBillsService: DiscountBillsService,
    private readonly saleCheckingService: SaleCheckingService,
    private readonly ordersItemsHelper: OrdersItemsHelper,
    private readonly itemFreeBranchRepository: ItemFreeBranchRepository,
    @InjectRepository(ItemPremium)
    private readonly itemPremiumRepository: Repository<ItemPremium>,
    @InjectRepository(ItemPremiumRate)
    private readonly itemPremiumRateRepository: Repository<ItemPremiumRate>
  ) {}

  async getAllOrders(page = 1, pageSize = 20) {
    const offset = (page - 1) * pageSize;
    const limit = pageSize;
    return this.blHeaderRepository.find({
      skip: offset,
      take: limit,
      // order: { soduedate: 'DESC' },
    });
  }

  async countAllOrders(filters?: FilterOrderDto) {
    const where: Partial<BlHeaderEntity> = {};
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
    return this.blHeaderRepository.count({ where });
  }

  async getOrder(orderNo: string, queryRunner?: QueryRunner) {
    // this.logger.log(`Get order ${orderNo}`);
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const order = await queryBuilder.findOne(BlHeaderEntity, { where: { sono: orderNo } });
    if (!order) {
      const order = await this.orderSalesHistoryService.getOrder(orderNo, queryRunner);
      return order;
    }

    if (!order?.sobino?.startsWith('BI')) {
      order.sobino = null;
    }

    return order;
  }

  async getCheckCanGiftCoupon(memberCode: string) {
    const currentDate = DateHelper.getDateFormat();

    const [couponEvent] = await Promise.all([
      this.myposConnection.manager.findOne(CouponConfigEntity, {
        begin_date: LessThanOrEqual(currentDate),
        expire_date: MoreThanOrEqual(currentDate),
      }),
    ]);
    let canGiftCoupon = true;
    if (couponEvent) {
      const order = await this.myposConnection.manager.find(BlHeaderEntity, {
        where: { cstcode: memberCode, sostatus: 'U', sodate: `${currentDate} 00:00:00` },
      });

      const gifted = order.some((order) => Number(order.sonetamt) > Number(couponEvent.min_buy));
      canGiftCoupon = !gifted;
    }

    return canGiftCoupon;
  }

  async getOrderInDate(
    startDate: Date,
    endDate: Date,
    memberCode: string,
    queryRunner?: QueryRunner
  ) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const source = await queryBuilder.find(BlHeaderEntity, {
      where: {
        cstcode: memberCode,
        sodate: Between(startDate, endDate),
      },
      order: {
        sodate: 'DESC',
      },
    });
    return source[0];
  }

  async getOrderAndItems(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const [order, items, buffet] = await Promise.all([
      this.getOrder(orderNo, queryRunner),
      this.getOrderItems(orderNo, queryRunner),
      queryBuilder.find(BillBuffetEntity, { where: { no: orderNo } }),
    ]);
    const { discountList, totalDiscount } = items.reduce(
      (acc, i) => {
        if (i.sopricdisc && Number(i.sopricdisc) > 0) {
          const productName = i?.product?.idesc ? i?.product?.idesc : i?.item?.idesc;
          const discountAmount = +i.sopricdisc * +i.soqty;
          acc.discountList.push({
            discountQty: Number(i.soqty).toFixed(2),
            discount: Number(i.sopricdisc).toFixed(2),
            discountMessage: `ส่วนลด ${productName}`,
            discountAmount: discountAmount.toFixed(2),
          });
          acc.totalDiscount += discountAmount;
        }
        return acc;
      },
      {
        discountList: [] as {
          discountQty: string;
          discountMessage: string;
          discount: string;
          discountAmount: string;
        }[],
        totalDiscount: 0,
      }
    );
    this.logger.log('11Get order and items ' + orderNo);
    if (!order) {
      const history = await this.orderSalesHistoryService.getOrderAndItems(orderNo, queryRunner);
      return history;
    }

    const customerCode = order?.cstcode;
    const customerBranchCode = order?.cstbcode;

    const [couponMember, customer, customerBranch] = await Promise.all([
      this.getCouponCustomer(customerCode, orderNo, queryRunner),
      this.customersService.getOneCustomer(customerCode, queryRunner),
      this.customersService.getOneBranchesWithCustomer(
        customerCode,
        customerBranchCode,
        queryRunner
      ),
    ]);
    this.logger.log('Get order and items ' + orderNo);
    const coupon_member = couponMember;
    const customer_branch = customerBranch;
    return {
      ...order,
      buffet,
      customer,
      customer_branch,
      coupon_member,
      items: items,
      discount: discountList,
      total_discount: totalDiscount.toFixed(2),
    };
  }
  async getOrderAndItem(orderNo: string, barcode: string, queryRunner?: QueryRunner) {
    const [order, items] = await Promise.all([
      this.getOrder(orderNo, queryRunner),
      this.getOrderItems(orderNo, queryRunner),
    ]);
    if (!order) {
      const history = await this.orderSalesHistoryService.getOrderAndItems(orderNo, queryRunner);
      return history;
    }

    const customerCode = order?.cstcode;
    const customerBranchCode = order?.cstbcode;

    const [couponMember, customer, customerBranch] = await Promise.all([
      this.getCouponCustomer(customerCode, orderNo, queryRunner),
      this.customersService.getOneCustomer(customerCode, queryRunner),
      this.customersService.getOneBranchesWithCustomer(
        customerCode,
        customerBranchCode,
        queryRunner
      ),
    ]);
    const finalItem = [];
    for (const item of items) {
      if (item.iprod === barcode) {
        finalItem.push(item);
      }
    }
    const coupon_member = couponMember;
    const customer_branch = customerBranch;
    return { ...order, customer, customer_branch, coupon_member, items: finalItem };
  }

  async getOrderItems(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const items = await queryBuilder.find(BlDetailEntity, {
      relations: ['unit'],
      where: { sono: orderNo },
    });

    if (items.length === 0) {
      const history = await this.orderSalesHistoryService.getOrderItems(orderNo, queryRunner);
      return history;
    }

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

  async getOrderNew(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;

    const order = await queryBuilder.findOne(BlHeaderEntity, { sono: orderNo, blh_link: 'N' });
    // if (!order) {
    //   order = await queryBuilder.findOne(BlHeaderHistoryEntity, { sono: orderNo });
    // }

    if (!order) {
      throw new HttpException(`Order ${orderNo} Not found`, HttpStatus.NOT_FOUND);
    }

    if (!order?.sobino?.startsWith('BI')) {
      order.sobino = null;
    }

    return order;
  }

  async getOrderItemsNew(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const where = {
      sono: orderNo,
      bld_link: 'N',
    };

    let items = await queryBuilder.find(BlDetailEntity, {
      where: where,
    });

    if (items.length < 1) {
      items = await queryBuilder.find(BlDetailHistoryEntity, {
        where: where,
      });
    }

    return items;
  }

  async getOrderCompleted(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const order = await queryBuilder.findOne(BlHeaderEntity, {
      where: { sono: orderNo, sostatus: 'U', blh_link: 'U' },
    });

    if (!order) {
      const orderHistory = await queryBuilder.findOne(BlHeaderHistoryEntity, {
        where: { sono: orderNo, sostatus: 'U', blh_link: 'U' },
      });

      return orderHistory;
    }

    return order;
  }

  async getOrderItemsCompleted(orderNo: string, noItems: string[], queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const where = {
      sono: orderNo,
      solinetype: Not('C'),
      bld_link: 'U',
      soserlno: In(noItems),
    };

    const items = await queryBuilder.find(BlDetailEntity, {
      where: where,
    });

    if (items.length < 1) {
      const items = await queryBuilder.find(BlDetailHistoryEntity, {
        where: where,
      });

      return items;
    }

    return items;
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

  async getCouponCustomer(customerCode: string, orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const coupon = await queryBuilder.findOne(CustomerCouponEntity, {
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
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const isPromotionActive = await queryBuilder.findOne(PromotionDateEntityV2, {
      where: { warehouse_code: warehouseCode },
    });

    // this.logger.log(
    //   `Check Product ${barcode} is Promotion for member ${
    //     isPromotionActive ? 'Promotion' : ' Not Promotion'
    //   }`,
    // );
    if (!isPromotionActive) {
      return;
    }

    const productOnlyMember = await queryBuilder.findOne(ItemMember, {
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
          .createQueryBuilder(BlHeaderEntity, 'items')
          .select('count(item.sono)', 'count')
      : this.blHeaderRepository.createQueryBuilder('item').select('count(item.sono)', 'count');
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
    const query = this.myposConnection.manager.createQueryBuilder(BlHeaderEntity, 'order');
    if (filters?.status) {
      query.where({ sostatus: filters?.status });
    }
    if (filters?.date) {
      const date = DateHelper.getDateTimeFormat00(new Date(filters?.date));
      query.andWhere({ sodate: date });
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
      .createQueryBuilder(BlHeaderEntity, 'blh')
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

  async createOrder(createSaleOrderDto: CreateSaleOrderDto) {
    const { username, warehouse_code, pos_no, flag, customer_code, customer_branch_code } =
      createSaleOrderDto;
    try {
      const dateFormat = DateHelper.getDateFormatYYMMDD();
      const whsCodeFormat = warehouse_code;

      const runningType = 'BL';
      const runningNo = await this.runningService.getRunningNo(warehouse_code, pos_no, runningType);
      if (!runningNo) {
        throw new ForbiddenException(`Can't generate next no`);
      }
      const runningNoFormat = NumberHelper.numberFormatPrefix0000(parseInt(runningNo));

      const customerGuest = '0000';
      const customerBranch = '00000';
      const soFlag = 'P';

      const order = new BlHeaderEntity();

      order.sono = `BL${whsCodeFormat}${pos_no}-${dateFormat}-${runningNoFormat}`;
      order.sodate = DateHelper.getDateTimeFormat00();
      order.soduedate = DateHelper.getDateTimeFormat();
      order.sotime = DateHelper.getTime();

      order.uname = username;
      order.cstcode = customer_code || customerGuest;
      order.cstbcode = customer_branch_code || customerBranch;
      order.soflag = flag || soFlag;
      order.sotowhs = warehouse_code;
      order.soposno = pos_no;
      const createdOrder = await this.blHeaderRepository.insert(order);
      const response = await this.blHeaderRepository.findOne({ sono: order.sono });

      return response;
    } catch (error) {
      this.logger.error(error);
      if (error.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('duplicate id');
      }

      if (error.code === 'ER_SP_DOES_NOT_EXIST') {
        throw new InternalServerErrorException(`document_running is wrong`);
      }

      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 403) {
        throw new ForbiddenException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    }
  }

  async updateOrder(orderNo: string, body: UpdateSaleOrderDto) {
    this.logger.log(`--> Starting process <-- Update Order ${orderNo}`);
    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const foundOrder = await queryRunner.manager.findOne(BlHeaderEntity, {
        where: { sono: orderNo },
      });
      if (!foundOrder) {
        throw new HttpException('Order ' + orderNo + ' is wrong', HttpStatus.FORBIDDEN);
      }
      await this.checkOrderCompleted(foundOrder.sono);
      const {
        username,
        warehouse_code,
        pos_no,
        flag,
        customer_code,
        customer_branch_code,
        remark,
      } = body;

      // step 1: Update Header
      const paramsToUpdate: Partial<BlHeaderEntity> = {};
      if (username) paramsToUpdate.uname = username;
      if (flag) paramsToUpdate.soflag = flag;
      if (customer_code) paramsToUpdate.cstcode = customer_code;
      if (customer_branch_code) paramsToUpdate.cstbcode = customer_branch_code;
      if (pos_no) paramsToUpdate.soposno = pos_no.toString();
      if (warehouse_code) paramsToUpdate.sotowhs = warehouse_code;
      if (remark) paramsToUpdate.soremark = remark;

      if (Object.keys(paramsToUpdate).length > 0) {
        await queryRunner.manager
          .createQueryBuilder()
          .update(BlHeaderEntity)
          .set(paramsToUpdate)
          .where('sono = :order_no', { order_no: orderNo })
          .execute();
        this.logger.log(`Update Order exit successfully `);
      }

      // this.logger.log(`Update Order ${orderNo} successfully `);

      // FIXME: 2. After customer change checking discount for customer member
      if (customer_code) {
        this.logger.log(`Update Order ${orderNo} has update customer ${customer_code}`);
        const queryHeader = queryRunner.manager.findOne(BlHeaderEntity, {
          where: { sono: orderNo },
        });
        const queryOrderItems = queryRunner.manager.find(BlDetailEntity, {
          where: { sono: orderNo },
        });
        const [foundOrder, foundOrderItems] = await Promise.all([queryHeader, queryOrderItems]);

        let nextTotalAmount = 0;
        let sumItemsPrice = 0;
        let sumItemsDiscount = 0;
        // Calculate item in order
        for (const foundOrderItem of foundOrderItems) {
          const barcode = foundOrderItem.iprod;
          const saleQty = foundOrderItem.soqty;
          let lineType = foundOrderItem.solinetype;

          const queryCustomer = queryRunner.manager.findOne(CustomerEntity, {
            where: {
              cstcode: customer_code,
            },
          });
          const [FoundProductOnlyMember, foundCustomer] = await Promise.all([
            this.getProductForMemberActive(barcode, foundOrder.sotowhs),
            queryCustomer,
          ]);
          if (['N', 'J'].includes(lineType)) {
            const foundBarcode = await this.myposConnection.query(
              `SELECT parcode FROM item_barcode WHERE barcode = ? and baractive = 'Y' LIMIT 1`,
              [barcode]
            );
            const foundProduct = await this.myposConnection.query(
              `SELECT ipunit3 FROM item WHERE iprod = ? and iactive = 'Y' LIMIT 1`,
              [foundBarcode[0].parcode]
            );
            const foundUnit = await this.myposConnection.query(
              `SELECT iprod, untcode, unitconv, unitp3 , unitp6 FROM unit WHERE iprod = ? AND unitconv <= ? AND unitconv > 0 ORDER BY unitconv DESC`,
              [foundBarcode[0].parcode || barcode, saleQty]
            );
            let discount = 0;
            if (foundUnit) {
              discount =
                customer_code === '0000'
                  ? foundUnit[0].unitp3
                  : foundUnit[0].unitp6 !== undefined &&
                    foundUnit[0].unitp6 !== null &&
                    Number(foundUnit[0].unitp6) > 0 &&
                    Number(foundUnit[0].unitp6) < Number(foundUnit[0].unitp3)
                  ? foundUnit[0].unitp6
                  : foundUnit[0].unitp3;
              foundOrderItem.sopricunit = foundProduct[0].ipunit3;
            }
            foundOrderItem.sopricdisc = NumberHelper.numberFormat2digit(
              foundProduct[0].ipunit3 - discount
            );
          }

          const price = foundOrderItem.sopricunit;
          const currentDiscount = foundOrderItem.sopricdisc;

          // Customer checking
          const customerCode = foundCustomer?.cstcode;
          const guestCustomer = '0000' || '00000';
          const isCustomerMember = (foundCustomer && customerCode !== guestCustomer) || false;
          if (isCustomerMember) {
            this.logger.log(`Customer ${customer_code} is member`);
          } else {
            this.logger.log(`Customer ${customer_code} is not member`);
          }

          // Product member Checking
          const isProductForMember =
            FoundProductOnlyMember?.member_barcode === barcode ? true : false;
          // 120 - (120  * (8.33/ 100))
          const discountPercent = parseFloat(FoundProductOnlyMember?.member_discount) || 0.0;
          const discountAmount =
            discountPercent >= 1 &&
            this.calculateDiscountPercentToBath(parseFloat(price), discountPercent);

          const priceDiscountOnlyMember =
            (isCustomerMember &&
              isProductForMember &&
              NumberHelper.numberFormat2digit(discountAmount)) ||
            '0.00';

          let priceDiscount =
            NumberHelper.numberFormat2digit(parseFloat(currentDiscount)) || '0.00';

          if (lineType !== 'C') {
            if (isCustomerMember && isProductForMember) {
              lineType = 'H';
              priceDiscount = priceDiscountOnlyMember;
            } else {
              if (lineType === 'H') {
                lineType = 'N';
                priceDiscount = '0.00';
              } else if (lineType === 'J') {
                lineType = 'J';
                priceDiscount = priceDiscount;
              }
            }
          }

          // Param To Update Item
          const paramsToUpdateItem: Partial<BlDetailEntity> = {
            sopricunit: NumberHelper.numberFormat2digit(parseFloat(price)),
            sopricdisc: NumberHelper.numberFormat2digit(Math.abs(Number(priceDiscount))),
            solinetype: lineType,
          };
          paramsToUpdateItem.sopricamt =
            NumberHelper.numberFormat2digit(
              this.sumItemTotalPrice({ ...foundOrderItem, ...paramsToUpdateItem })
            ) || '0.00';
          paramsToUpdateItem.sodiscamt =
            NumberHelper.numberFormat2digit(
              this.sumItemTotalDiscount({ ...foundOrderItem, ...paramsToUpdateItem })
            ) || '0.00';
          paramsToUpdateItem.solineamt =
            NumberHelper.numberFormat2digit(
              this.sumItemAmount({ ...foundOrderItem, ...paramsToUpdateItem })
            ) || '0.00';
          paramsToUpdateItem.qty =
            NumberHelper.numberFormat2digit(
              this.sumItemQty({ ...foundOrderItem, ...paramsToUpdateItem })
            ) || '0.00';

          nextTotalAmount += parseFloat(paramsToUpdateItem.solineamt);
          sumItemsPrice += parseFloat(paramsToUpdateItem.sopricamt);
          sumItemsDiscount += parseFloat(paramsToUpdateItem.sodiscamt);

          await queryRunner.manager.update(
            BlDetailEntity,
            {
              sono: foundOrderItem.sono,
              iprod: foundOrderItem.iprod,
              soserlno: foundOrderItem.soserlno,
            },
            paramsToUpdateItem
          );
        }
        // Update last soamount
        await this.updateSumItemsTotalPriceToOrder(orderNo, sumItemsPrice, queryRunner);
        await this.updateSumItemsTotalDiscountToOrder(orderNo, sumItemsDiscount, queryRunner);
        await this.updateSummaryAmountToOrder(orderNo, nextTotalAmount, queryRunner);

        const isCustomerMember = await this.customersService.isCustomerMember(
          customer_code,
          queryRunner
        );
        if (isCustomerMember) {
          // Last Score Available
          await this.updateLastScoreFromCustomerToOrder(orderNo, customer_code, queryRunner);
          // New Score For this order
          await this.customerScoresService.newCustomerScore(orderNo, customer_code, queryRunner);
        } else {
          await this.customerScoresService.clearCustomerScore(orderNo, queryRunner);
        }

        await this.updateTotalSummaryToOrder(orderNo, queryRunner);

        const responseSummaryOrder = await this.getOrderAndItems(orderNo, queryRunner);
        await queryRunner.commitTransaction();

        return responseSummaryOrder;
      }

      const responseSummaryOrder = await this.getOrderAndItems(orderNo, queryRunner);
      await queryRunner.commitTransaction();

      return responseSummaryOrder;
    } catch (error) {
      console.log(error);
      this.logger.error(error);
      if (error.status === 403) {
        throw new ForbiddenException(error.message);
      }
      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }
      await queryRunner.rollbackTransaction();
      console.log(error);
      throw new InternalServerErrorException('Something wrong');
    } finally {
      this.logger.log(`--> end process <-- Update Order ${orderNo}`);
      queryRunner.release();
    }
  }

  /*
  -- "N"= สินค้าที่ขายปกติ
  -- "J"= สินค้าราคาขั้นบันได packsize
  -- "B"= สินค้าบุฟเฟต์
  -- "D"= สินค้าลดราคา
  -- "E"= สินค้าแลกซื้อ
  -- "S"= สินค้าชุด/จับคู่
  -- "C"= สินค้ายกเลิก  (*** ไม่โอนให้ Odoo ***)
  */

  // !: replace
  // async updateOrderItem(orderNo: string, seqNo: string, updateOrderItem: UpdateOrderItemDto) {
  //   this.logger.log('--> start process <-- Update order item');
  //   this.logger.log(`Update item ${seqNo} on order ${orderNo}`);
  //   const queryRunner = this.myposConnection.createQueryRunner();
  //   try {
  //     await queryRunner.connect();
  //     await queryRunner.startTransaction();

  //     const [foundOrder, foundOrderItem] = await Promise.all([
  //       queryRunner.manager.findOne(BlHeaderEntity, {
  //         where: { sono: orderNo },
  //       }),
  //       queryRunner.manager.findOne(BlDetailEntity, {
  //         where: { sono: orderNo, soserlno: seqNo },
  //       }),
  //     ]);

  //     if (!foundOrder) {
  //       throw new BadRequestException(`Update Order ${orderNo} is wrong`);
  //     }

  //     if (!foundOrderItem) {
  //       throw new BadRequestException(`Update Order item ${seqNo} is wrong`);
  //     }

  //     await this.checkOrderItemCompleted(orderNo, seqNo);

  //     if (updateOrderItem?.sale_qty) {
  //       this.checkLimitQty(orderNo, parseFloat(updateOrderItem.sale_qty));
  //     }

  //     const lineType = updateOrderItem?.line_type.toUpperCase();
  //     const warehouseCode = foundOrder.sotowhs;
  //     const barcode = foundOrderItem.iprod;

  //     const updateParam: Partial<BlDetailEntity> = {
  //       solinetype: lineType,
  //     };

  //     let lineNetAmount = 0;
  //     let productPrice = parseFloat(foundOrderItem.sopricunit); // ราคาขาย/หน่วยขาย
  //     // this.logger.log(`Product Price ${productPrice}`);

  //     const saleQtyNumber = updateOrderItem?.sale_qty
  //       ? parseFloat(updateOrderItem.sale_qty)
  //       : parseFloat(foundOrderItem.soqty);
  //     // this.logger.log(`Sale qty value ${saleQtyNumber}`);

  //     const unitConversionNumber = updateOrderItem?.unit_conversion
  //       ? parseFloat(updateOrderItem.unit_conversion)
  //       : parseFloat(foundOrderItem.untconv);

  //     // this.logger.log(`Unit conversion value ${unitConversionNumber}`);

  //     const lineDiscountNumber = updateOrderItem?.price_discount
  //       ? parseFloat(updateOrderItem?.price_discount)
  //       : parseFloat(foundOrderItem.sopricdisc);
  //     // this.logger.log(`Item discount ${lineDiscountNumber}`);

  //     const itemQtyNumber = saleQtyNumber * unitConversionNumber;

  //     // status cancel
  //     if (lineType === 'C') {
  //       const initDiscount = '0.00';
  //       const updateParam: Partial<BlDetailEntity> = {
  //         bldstatus: 'C',
  //         solinetype: 'C',
  //         socanceltime: DateHelper.getTime(),
  //         soqty: '0.00',

  //         // sopricdisc: NumberHelper.numberFormat2digit(parseFloat(initDiscount)) || initDiscount,
  //         // untconv: '1.00',
  //         qty: '0.00',
  //         solineamt: '0.00',
  //       };

  //       // const seqNoToUpdates = [];

  //       // "S"= สินค้าชุด/จับคู่
  //       if (foundOrderItem.solinetype === 'S') {
  //         this.logger.log(`Start Set item ${foundOrderItem.iprod}`);

  //         const cancelToUpdate = await this.updateOrderItemTypeSet(
  //           orderNo,
  //           seqNo,
  //           updateParam,
  //           queryRunner
  //         );
  //         const response = cancelToUpdate;

  //         await queryRunner.commitTransaction();
  //         return response;

  //         // end promotion S
  //       } else {
  //         await this.cancelOrderItem(orderNo, seqNo, queryRunner);
  //       }

  //       const response = await queryRunner.manager.findOne(BlDetailEntity, {
  //         sono: orderNo,
  //         iprod: foundOrderItem.iprod,
  //         soserlno: seqNo,
  //       });

  //       await queryRunner.commitTransaction();
  //       return response;
  //     }

  //     if (lineType === 'S') {
  //       this.logger.log(`Start Set item ${foundOrderItem.iprod} To update`);

  //       // calculate current line amount change sale qty
  //       const unitConversionValue = updateOrderItem?.unit_conversion
  //         ? parseFloat(updateOrderItem.unit_conversion)
  //         : parseFloat(foundOrderItem.untconv);
  //       this.logger.log(`Unit conversion value ${unitConversionValue}`);
  //       const saleQtyValue = updateOrderItem?.sale_qty
  //         ? parseFloat(updateOrderItem?.sale_qty)
  //         : parseFloat(foundOrderItem.soqty);
  //       this.logger.log(`Sale qty value ${saleQtyValue}`);
  //       // const lineAmountValue = parseFloat(foundOrderItem.sopricunit);
  //       // this.logger.log(`Line Amount ${lineAmountValue}`);
  //       // const lineDiscountValue = updateOrderItem?.price_discount
  //       //   ? parseFloat(updateOrderItem?.price_discount)
  //       //   : parseFloat(foundOrderItem.sopricdisc);

  //       // const qty = saleQtyValue * unitConversionValue;
  //       // const lineNetAmount = (lineAmountValue - lineDiscountValue) * qty;
  //       const updateParam: Partial<BlDetailEntity> = {
  //         solinetype: lineType,
  //         soqty: NumberHelper.numberFormat2digit(saleQtyValue),
  //         // sopricdisc: NumberHelper.numberFormat2digit(lineDiscountValue),
  //         untconv: NumberHelper.numberFormat2digit(unitConversionValue) || '1.00',
  //         // qty: NumberHelper.numberFormat2digit(qty) || '0.00',
  //         // solineamt: NumberHelper.numberFormat2digit(lineNetAmount) || '0.00',
  //       };

  //       const toUpdate = await this.updateOrderItemTypeSet(
  //         orderNo,
  //         seqNo,
  //         updateParam,
  //         queryRunner
  //       );

  //       const response = toUpdate;

  //       await queryRunner.commitTransaction();
  //       return response;

  //       // end promotion S
  //     }

  //     // TODO: this
  //     if (lineType === 'D') {
  //       // this.logger.log(`Start Discount item ${barcode}`);
  //       const priceOfTypeD = await this.getPricePromotionTypeD(
  //         barcode,
  //         warehouseCode,
  //         saleQtyNumber
  //       );

  //       productPrice = priceOfTypeD;
  //       // this.logger.log(`End Discount item ${barcode}`);
  //     }

  //     // TODO 1 : Change (productPrice - lineDiscountNumber) * itemQtyNumber
  //     // TODO 2 : To Use (productPrice * itemQtyNumber) - lineDiscountNumber;
  //     // this.logger.log(
  //     //   `Product Price ${productPrice} Discout ${lineDiscountNumber} Sale Qty ${saleQtyNumber} `
  //     // );
  //     lineNetAmount = (productPrice - lineDiscountNumber) * itemQtyNumber;
  //     // this.logger.log(
  //     //   `After Product Price ${productPrice} Discout ${lineDiscountNumber} Sale Qty ${saleQtyNumber} `
  //     // );

  //     updateParam.soqty = NumberHelper.numberFormat2digit(saleQtyNumber);
  //     updateParam.sopricunit = NumberHelper.numberFormat2digit(productPrice);
  //     updateParam.sopricdisc = NumberHelper.numberFormat2digit(lineDiscountNumber);
  //     updateParam.untconv = NumberHelper.numberFormat2digit(unitConversionNumber) || '1.00';
  //     updateParam.qty = NumberHelper.numberFormat2digit(itemQtyNumber) || '0.00';
  //     updateParam.solineamt = NumberHelper.numberFormat2digit(lineNetAmount) || '0.00';

  //     // Update Order Item
  //     await queryRunner.manager.update(
  //       BlDetailEntity,
  //       { sono: orderNo, iprod: foundOrderItem.iprod, soserlno: seqNo },
  //       updateParam
  //     );
  //     // this.logger.log(`Update Order Item ${foundOrderItem.iprod}/${seqNo} completed`);
  //     // state promotion
  //     const promotionAllowedLineTypes = ['B', 'M', 'P', 'X'];
  //     const isLinePromotion = promotionAllowedLineTypes.includes(lineType) && warehouseCode;

  //     if (isLinePromotion) {
  //       // this.logger.log(`Item  ${foundOrderItem.iprod}/${seqNo} discount promotion`);
  //       // this.logger.log(`rebalance credit promotion limit`);
  //       if (updateOrderItem?.price_discount) {
  //         await this.rebalanceCreditPromation(
  //           warehouseCode,
  //           lineType,
  //           updateOrderItem?.price_discount,
  //           queryRunner
  //         );
  //       }
  //     }
  //     // Update Balance Amount To Order
  //     const newSoLineAmount = lineNetAmount;
  //     const oldTotalAmount = parseFloat(foundOrder.soamount) - parseFloat(foundOrderItem.solineamt);
  //     const nextTotalAmount = oldTotalAmount + newSoLineAmount;

  //     await this.updateSummaryAmountToOrder(orderNo, nextTotalAmount, queryRunner);
  //     await this.updateTotalSummaryToOrder(orderNo, queryRunner);

  //     const response = await queryRunner.manager.findOne(BlDetailEntity, {
  //       sono: orderNo,
  //       iprod: foundOrderItem.iprod,
  //       soserlno: seqNo,
  //     });

  //     await queryRunner.commitTransaction();
  //     return response;
  //   } catch (error) {
  //     this.logger.error(error);

  //     await queryRunner.rollbackTransaction();

  //     if (error.status === 400) {
  //       throw new BadRequestException(error.message);
  //     }

  //     if (error.status === 403) {
  //       throw new ForbiddenException(error.message);
  //     }

  //     if (error.status === 404) {
  //       throw new NotFoundException(error.message);
  //     }

  //     throw new InternalServerErrorException('Something wrong');
  //   } finally {
  //     this.logger.log('--> end process <-- Update order item');
  //     await queryRunner.release();
  //   }
  // }

  async getPricePromotionTypeD(barcode: string, warehouseCode: string, saleQty: number) {
    this.logger.log(`Start Discount item ${barcode}`);
    const foundProductDiscountSequences = await this.itemsService.getAllDiscountByPromotion(
      barcode,
      warehouseCode
    );

    if (!foundProductDiscountSequences || foundProductDiscountSequences.length === 0) {
      throw new ForbiddenException(`Promotion Discount  for ${barcode} not found`);
    }

    // this.logger.log({ ...foundProductDiscountSequences });
    const maxPrice =
      foundProductDiscountSequences[foundProductDiscountSequences.length - 1].idprice;

    const newPriceDiscount = foundProductDiscountSequences.find(
      (discount) => saleQty >= discount.idfqty && saleQty <= discount.idtqty
    );

    if (!newPriceDiscount) {
      // throw new ForbiddenException(
      //   `Promotion Discount  for ${barcode} over limit ${saleQtyNumber}`,
      // );
      const price = maxPrice;
      const priceNumber = parseFloat(price.toString());
      this.logger.log(`Promotion Discount for ${barcode} sale qty ${saleQty} price ${priceNumber}`);
      return priceNumber;
    }

    const price = newPriceDiscount.idprice;
    const priceNumber = parseFloat(price.toString());
    this.logger.log(`Promotion Discount for ${barcode} sale qty ${saleQty} price ${priceNumber}`);
    return priceNumber;
  }

  async summaryOrderV2(orderNo: string) {
    this.logger.log(`Order: ${orderNo} --> start process <-- Summary order`);
    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [foundOrder, foundOrderItems] = await Promise.all([
        queryRunner.manager.findOne(BlHeaderEntity, {
          where: { sono: orderNo, blh_link: 'N' },
        }),
        queryRunner.manager.find(BlDetailEntity, {
          where: { sono: orderNo },
        }),
      ]);

      if (!foundOrder || !foundOrderItems || foundOrderItems.length < 1) {
        throw new HttpException(`Order: ${orderNo} not correct`, HttpStatus.BAD_REQUEST);
      }

      const customerCode = foundOrder.cstcode;

      const [isOrderCouponUsed] = await Promise.all([
        this.customerCouponsService.isOrderCouponUsed(orderNo, queryRunner),
        this.checkOrderCompleted(foundOrder.sono),
      ]);

      if (isOrderCouponUsed) {
        const [configMinBuy, checkCouponMinBuy] = await Promise.all([
          this.customerCouponsService.getConfigMinBuy(),
          this.customerCouponsService.checkCouponMinBuy(orderNo, queryRunner),
          // this.customerCouponsService.getOrderCouponUsed(orderNo, customerCode, queryRunner),
        ]);

        if (!checkCouponMinBuy) {
          // const discountToOrder = '0.00';
          // const orderUpdated = await this.updateDiscountToOrder(
          //   orderNo,
          //   parseFloat(discountToOrder),
          //   queryRunner
          // );

          // await this.customerCouponsService.clearCustomerCoupon(
          //   orderNo,
          //   customerCode,
          //   couponUsed.coupon_no,
          //   queryRunner
          // );

          // await this.customerScoresService.newCustomerScore(orderNo, customerCode, queryRunner);

          // remark = 'COUPON'
          // await this.changeOrderRemark(orderNo, 'COUPON CANCEL', queryRunner);

          throw new ForbiddenException(
            `Order ${orderNo} coupon used but net amount ${foundOrder.sonetamt} < ${configMinBuy}`
          );
        }
      }
      const itemConvert = await this.convertTypeItems(foundOrderItems, foundOrder.cstcode);
      const formatItemsBuffetRaw = await this.combindItemBuffet(
        itemConvert.filter(
          (item) => ['N', 'Q'].includes(item.solinetype) && Number(item.soqty) % 1 === 0
        )
      );
      const formatItemsBuffet = formatItemsBuffetRaw as BlDetailEntity[];
      const nBarcodes = new Set(
        formatItemsBuffet
          .filter((i: BlDetailEntity) => ['N', 'Q'].includes(i.solinetype))
          .map((i: BlDetailEntity) => i.iprod)
      );
      const itemsToConvert = [
        ...formatItemsBuffet,
        ...itemConvert.filter(
          (item) =>
            item.solinetype !== 'Q' &&
            (item.solinetype !== 'N' || !nBarcodes.has(item.iprod) || Number(item.soqty) % 1 !== 0)
        ),
      ];
      const summaryItemsMap = new Map<string, BlDetailEntity>();
      itemsToConvert.forEach((item) => {
        const key = `${item.solinetype}_${item.iprod}_${
          Number(item.sopricunit) - Number(item.sopricdisc)
        }`;
        if (summaryItemsMap.has(key) && item.solinetype !== 'C') {
          const exist = summaryItemsMap.get(key)!;

          exist.soqty = NumberHelper.numberFormat2digit(Number(exist.soqty) + Number(item.soqty));
          exist.qty = NumberHelper.numberFormat2digit(Number(exist.soqty) + Number(item.untconv));
          exist.solineamt = NumberHelper.numberFormat2digit(
            Number(exist.solineamt) + Number(item.solineamt)
          );
          exist.sopricamt = NumberHelper.numberFormat2digit(
            Number(exist.sopricamt) + Number(item.sopricamt)
          );
          exist.sodiscamt = (Number(exist.sodiscamt) + Number(item.sodiscamt)).toLocaleString();
        } else {
          summaryItemsMap.set(key, { ...item });
        }
      });

      const summaryItems = Array.from(summaryItemsMap.values());
      const newItems = this.combindItemTypeV2(summaryItems);

      await this.deleteItemsByOrderNo(orderNo, queryRunner);
      await queryRunner.manager.save(BlDetailEntity, newItems);

      const itemsOnlyActive = await this.getItemsOnlyActive(orderNo, queryRunner);
      const itemsOnlyActiveToSumSoline = [...itemsOnlyActive];
      const nextTotalAmount = itemsOnlyActiveToSumSoline.reduce(
        (sum, d) => parseFloat(d.solineamt) + sum,
        0.0
      );
      const nextTotalItemPrice = itemsOnlyActiveToSumSoline.reduce(
        (sum, d) => parseFloat(d.sopricamt) + sum,
        0.0
      );
      const nextTotalItemDiscout = itemsOnlyActiveToSumSoline.reduce(
        (sum, d) => parseFloat(d.sodiscamt) + sum,
        0.0
      );

      await this.updateSumItemsTotalPriceToOrder(
        orderNo,
        Number(NumberHelper.numberFormat2digit(nextTotalItemPrice)),
        queryRunner
      );
      await this.updateSumItemsTotalDiscountToOrder(
        orderNo,
        Number(NumberHelper.numberFormat2digit(nextTotalItemDiscout)),
        queryRunner
      );
      await this.updateSummaryAmountToOrder(
        orderNo,
        Number(NumberHelper.numberFormat2digit(nextTotalAmount)),
        queryRunner
      );
      await this.customerScoresService.newCustomerScore(orderNo, customerCode, queryRunner);
      await this.updateTotalSummaryToOrder(orderNo, queryRunner);

      const responseSummaryOrder = await this.getOrderAndItems(orderNo, queryRunner);

      await queryRunner.commitTransaction();

      return responseSummaryOrder;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      if (error.status === 403) {
        throw new ForbiddenException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      await queryRunner.release();
      this.logger.log(`Order: ${orderNo} --> end process <-- Summary order`);
    }
  }

  async getItemsOnlyActive(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const items = await queryBuilder.find(BlDetailEntity, {
      where: {
        sono: orderNo,
        solinetype: Not(In(['C'])),
      },
    });

    return items;
  }
  // ! delicated combindItemType use combindItemTypeV2
  combindItemType(items: BlDetailEntity[]) {
    const barcodeCompleted: string[] = [];
    const barcodeCompletedV2 = { [items[0].iprod]: items[0].solinetype };

    const notCombindItems: BlDetailEntity[] = [];
    const combindItems: BlDetailEntity[] = [];
    const combindItemsTypeSet: BlDetailEntity[] = [];

    let nextSeqNo = 0;

    items.forEach((oldItem) => {
      if (barcodeCompleted.includes(oldItem.iprod)) return;

      barcodeCompleted.push(oldItem.iprod);

      const itemsFilterBarcode = items.filter((item) => oldItem.iprod === item.iprod);
      const itemsFilterType = itemsFilterBarcode.map((item) => item.solinetype);
      const allTypeOfBarcode = [...new Set(itemsFilterType)];

      // N S H  รวม แต่  M B P D จะไม่เอาไปรวม
      const typesAllowedCombind = ['N', 'S', 'H', 'J', 'W'];

      allTypeOfBarcode.forEach((type) => {
        const itemsSameTypes = itemsFilterBarcode.filter((i) => i.solinetype === type);

        if (!typesAllowedCombind.includes(type)) {
          nextSeqNo += 1;
          const barcode = oldItem.iprod;

          itemsSameTypes.forEach((itemSame) => {
            const newItem = itemSame;
            newItem.soserlno = NumberHelper.numberFormatPrefix000(nextSeqNo);
            const saleQty = newItem.soqty;
            this.logger.log(`barcode ${barcode} type ${type} qty ${saleQty} not combind items`);

            notCombindItems.push(newItem);
          });
          return;
        }

        if (type === 'S') {
          nextSeqNo += 1;

          const newItem = itemsSameTypes[0];
          const barcode = oldItem.iprod;

          const saleQty: number = itemsSameTypes.reduce((sum, i) => sum + parseFloat(i.soqty), 0.0);

          const qty = saleQty * parseFloat(newItem.untconv);
          const productPrice = parseFloat(newItem.sopricunit);
          const productDiscount = Math.abs(parseFloat(newItem.sopricdisc));
          const lineAmount = saleQty * productPrice - saleQty * productDiscount;

          this.logger.log(`barcode ${barcode} type ${type} qty ${saleQty} combind items type set`);

          newItem.soserlno = NumberHelper.numberFormatPrefix000(nextSeqNo);
          newItem.soqty = NumberHelper.numberFormat2digit(saleQty);
          newItem.qty = NumberHelper.numberFormat2digit(qty);
          newItem.solineamt = NumberHelper.numberFormat2digit(lineAmount);

          // Add New Items
          combindItemsTypeSet.push(newItem);
          return;
        }

        nextSeqNo += 1;

        const newItem = itemsSameTypes[0];
        const barcode = oldItem.iprod;

        const saleQty: number = itemsSameTypes.reduce((sum, i) => sum + parseFloat(i.soqty), 0.0);

        const qty = saleQty * parseFloat(newItem.untconv);
        const productPrice = parseFloat(newItem.sopricunit);
        const productDiscount = Math.abs(parseFloat(newItem.sopricdisc));
        const lineAmount = saleQty * productPrice - saleQty * productDiscount;

        this.logger.log(`barcode ${barcode} type ${type} qty ${saleQty} combind items`);

        newItem.soserlno = NumberHelper.numberFormatPrefix000(nextSeqNo);
        newItem.soqty = NumberHelper.numberFormat2digit(saleQty);
        newItem.qty = NumberHelper.numberFormat2digit(qty);
        newItem.solineamt = NumberHelper.numberFormat2digit(lineAmount);

        // Add New Items
        combindItems.push(newItem);
      });
    });

    nextSeqNo = 0;
    const newItems = [];
    this.logger.log('combindItems');
    combindItems.forEach((combindItem) => {
      nextSeqNo += 1;

      const newItem = combindItem;
      const barcode = newItem.iprod;
      const type = newItem.solinetype;
      const saleQty = newItem.soqty;

      this.logger.log(`re seq no barcode ${barcode} type ${type} qty ${saleQty} seq ${nextSeqNo}`);

      newItem.soserlno = NumberHelper.numberFormatPrefix000(nextSeqNo);
      newItems.push(newItem);
    });
    this.logger.log('notCombindItems');
    notCombindItems.forEach((combindItem) => {
      nextSeqNo += 1;

      const newItem = combindItem;
      const barcode = newItem.iprod;
      const type = newItem.solinetype;
      const saleQty = newItem.soqty;

      this.logger.log(`re seq no barcode ${barcode} type ${type} qty ${saleQty} seq ${nextSeqNo}`);

      newItem.soserlno = NumberHelper.numberFormatPrefix000(nextSeqNo);
      newItems.push(newItem);
    });
    this.logger.log('combind type set');
    combindItemsTypeSet.forEach((combindItem) => {
      nextSeqNo += 1;

      const newItem = combindItem;
      const barcode = newItem.iprod;
      const type = newItem.solinetype;
      const saleQty = newItem.soqty;

      this.logger.log(`re seq no barcode ${barcode} type ${type} qty ${saleQty} seq ${nextSeqNo}`);

      newItem.soserlno = NumberHelper.numberFormatPrefix000(nextSeqNo);
      newItems.push(newItem);
    });
    this.logger.log('newItems');
    return newItems;
  }

  private createSetNewItemsRecursive(
    items: BlDetailEntity[],
    index = 0,
    result: BlDetailEntity[] = []
  ): BlDetailEntity[] {
    if (index >= items.length) return result;
    const item = items[index];
    const qty = Number(item.soqty);
    const addItems = (count: number, arr: BlDetailEntity[] = []): BlDetailEntity[] => {
      if (count <= 0) return arr;
      arr.push({
        ...item,
        qty: NumberHelper.numberFormat2digit(1 * Number(item.untconv)),
        soqty: NumberHelper.numberFormat2digit(1),
        solineamt:
          NumberHelper.numberFormat2digit(Number(item.sopricunit) - Number(item.sopricdisc)) ||
          '0.00',
        sopricamt: NumberHelper.numberFormat2digit(Number(item.sopricunit)) || '0.00',
        sodiscamt: NumberHelper.numberFormat2digit(Number(item.sopricdisc)) || '0.00',
      });
      return addItems(count - 1, arr);
    };
    return this.createSetNewItemsRecursive(items, index + 1, result.concat(addItems(qty)));
  }

  async combindItemBuffet(items: BlDetailEntity[]) {
    try {
      let setNewItems: BlDetailEntity[] = this.createSetNewItemsRecursive(items);
      const setBuffetItems = [];
      setNewItems.forEach((el) => {
        if (el.solinetype === 'Q') {
          el.solinetype = 'N';
          el.sopricdisc = '0';
        }
      });

      for (const item of setNewItems) {
        const itemPrice = Number(item.sopricunit);
        const warehouse = item.sono.slice(2, 5);

        const rawResults = (await this.myposConnection.query(`
        SELECT
          bh.hwmwhs AS warehouse,
          bh.hseqno AS seq,
          bh.hproname AS pro_name,
          bh.hprounitpset AS total_sets,
          bd.bbarcode AS barcode,
          bd.bpunit3 AS price_unit_3
        FROM item_buff_header AS bh
        JOIN item_buff_detail AS bd 
          ON bd.bwmwhs = bh.hwmwhs AND bd.bseqno = bh.hseqno
        WHERE bh.hwmwhs = '${warehouse}'
          AND (bh.hwmwhs, bh.hseqno) IN (
            SELECT bwmwhs, bseqno
            FROM item_buff_detail
            WHERE bwmwhs = '${warehouse}' AND bbarcode = '${item.iprod}'
          )
        `)) as {
          warehouse: string;
          seq: string;
          pro_name: string;
          total_sets: number;
          barcode: string;
          price_unit_3: string;
        }[];

        if (rawResults.length === 0) continue;
        const grouped = rawResults.reduce(
          (acc, curr) => {
            const key = `${curr.warehouse}-${curr.seq}`;
            if (!acc[key]) {
              // const avgPrice =
              //   curr.set_price % curr.total_sets !== 0
              //     ? (curr.set_price / curr.total_sets).toString().split('.')
              //     : [curr.set_price / curr.total_sets, '00'];
              // const convertAvg = Number(
              //   avgPrice[0] + '.' + (avgPrice[1].toString().slice(0, 2) || '00')
              // );
              acc[key] = {
                warehouse: curr.warehouse || '',
                seq: curr.seq || '',
                pro_name: curr.pro_name || '',
                total_sets: curr.total_sets || 0,
                set_price: 0,
                // avg_price: convertAvg,
                avg_price: 0,
                remainder: 0,
                // remainder:
                //   convertAvg * Number(curr.total_sets) === Number(curr.set_price)
                //     ? 0
                //     : (curr.set_price % curr.total_sets) / 100,
                barcode: [],
              };
            }
            acc[key].barcode.push(curr.barcode.trim());
            return acc;
          },
          {} as Record<
            string,
            {
              warehouse: string;
              seq: string;
              pro_name: string;
              total_sets: number;
              set_price: number;
              avg_price: number;
              remainder: number;
              barcode: string[];
            }
          >
        );

        const resultArray = Object.values(grouped);
        resultArray.sort((a, b) => Number(a.seq) - Number(b.seq));
        const selectedBuffetSet = resultArray[0];

        //คำนวนราคาขั้นบันได
        let totalQty = 0;
        const foundItem = setNewItems.filter((i) => selectedBuffetSet.barcode.includes(i.iprod));
        foundItem.map((i) => (totalQty += Number(i.soqty)));
        const qtyItem = Math.floor(totalQty / selectedBuffetSet.total_sets);
        const itemBuffetStep = await this.myposConnection.query(
          `
          SELECT *
          FROM item_buff_header_step
          WHERE hswmwhs = ?
            AND hsseqno = ?
            AND ? BETWEEN hsfrqty AND hstoqty
          ORDER BY hsstepno ASC
          `,
          [selectedBuffetSet.warehouse, selectedBuffetSet.seq, qtyItem]
        );
        if (itemBuffetStep.length === 0) continue;
        selectedBuffetSet.set_price = Math.floor(
          Number(itemBuffetStep[0].hsprice || 0) * Number(selectedBuffetSet.total_sets)
        );
        const avgPrice =
          selectedBuffetSet.set_price % selectedBuffetSet.total_sets !== 0
            ? (selectedBuffetSet.set_price / selectedBuffetSet.total_sets).toString().split('.')
            : [selectedBuffetSet.set_price / selectedBuffetSet.total_sets, '00'];
        const convertAvg = Number(avgPrice[0] + '.' + (avgPrice[1].toString().slice(0, 2) || '00'));
        selectedBuffetSet.avg_price = convertAvg;
        selectedBuffetSet.remainder =
          convertAvg * Number(selectedBuffetSet.total_sets) === Number(selectedBuffetSet.set_price)
            ? 0
            : (selectedBuffetSet.set_price % selectedBuffetSet.total_sets) / 100;

        const matchedSet = setBuffetItems.find(
          (buffet) =>
            buffet.seq === selectedBuffetSet.seq &&
            buffet.warehouse === selectedBuffetSet.warehouse &&
            buffet.barcode.includes(item.iprod) &&
            Number(buffet.total_sets) >= Number(buffet.count) + Number(item.soqty)
        );

        if (matchedSet) {
          const existingCheck = matchedSet.check.find((c) => c.barcode === item.iprod);
          if (existingCheck) {
            existingCheck.qty += Number(item.soqty);
          } else {
            matchedSet.check.push({
              barcode: item.iprod,
              qty: Number(item.soqty),
            });
          }

          matchedSet.count += Number(item.soqty);
          matchedSet.price += itemPrice;
          matchedSet.discount = (matchedSet.price - Number(matchedSet.set_price || 0)).toFixed(2);
          continue;
        }

        setBuffetItems.push({
          ...selectedBuffetSet,
          no: item.sono,
          check: [
            {
              barcode: item.iprod,
              qty: Number(item.soqty),
            },
          ],
          count: Number(item.soqty),
          price: Number(item.sopricunit),
          discount: Math.abs(
            Number(item.sopricunit) - Number(selectedBuffetSet.set_price || 0)
          ).toFixed(2),
        });
      }

      setBuffetItems
        .filter((i) => Number(i.total_sets) === Number(i.count))
        .forEach((item) => {
          item.check.forEach((checkItem) => {
            for (let k = 0; k < checkItem.qty; k++) {
              const findItem = setNewItems.find(
                (m) => m.iprod === checkItem.barcode && m.solinetype === 'N'
              );
              if (findItem) {
                findItem.solinetype = 'Q';
                findItem.sopricdisc = Math.abs(
                  Number(findItem.sopricunit) - (item.avg_price + item.remainder)
                )
                  .toFixed(2)
                  .toString();
                item.remainder -= item.remainder;
                findItem.solineamt = NumberHelper.numberFormat2digit(
                  Number(findItem.sopricunit) - Number(findItem.sopricdisc)
                );
                findItem.sopricamt = findItem.sopricunit;
                findItem.sodiscamt = NumberHelper.numberFormat2digit(
                  Math.abs(Number(findItem.sopricdisc))
                );
              }
            }
          });
        });
      const groupedFItemsMap = new Map();
      setNewItems = setNewItems.reduce((acc, item) => {
        if (item.solinetype === 'Q') {
          const key = `${item.iprod}_${item.sopricdisc}`;
          const existing = groupedFItemsMap.get(key);

          if (existing) {
            const totalQty = Number(existing.qty) + Number(item.qty);
            const totalSoQty = Number(existing.soqty) + Number(item.soqty);

            existing.qty = totalQty;
            existing.soqty = totalSoQty;
            existing.solineamt = NumberHelper.numberFormat2digit(
              Number(existing.solineamt) + Number(item.solineamt)
            );
            existing.sopricamt = NumberHelper.numberFormat2digit(
              Number(existing.sopricamt) + Number(item.sopricunit)
            );
            existing.sodiscamt =
              NumberHelper.numberFormat2digit(
                Number(existing.sodiscamt) + Number(item.sopricdisc)
              ) || '0.00';
          } else {
            groupedFItemsMap.set(key, { ...item });
          }

          return acc;
        } else {
          acc.push(item);
          return acc;
        }
      }, []);

      setNewItems.push(...Array.from(groupedFItemsMap.values()));
      return setNewItems;
    } catch (error) {
      console.log(error);
    }
  }

  async convertTypeItems(items: BlDetailEntity[], cstcode: string): Promise<BlDetailEntity[]> {
    for (const item of items) {
      if (item.solinetype === 'J') {
        item.solinetype = 'N';
      }
    }

    const sumByBarcode = items
      .filter((i) => i.solinetype === 'N')
      .reduce((acc, curr) => {
        const qty = Number(curr.soqty) || 0;
        acc[curr.iprod] = (acc[curr.iprod] || 0) + qty;
        return acc;
      }, {} as Record<string, number>);

    const result = Object.entries(sumByBarcode).map(([iprod, qty]) => ({ iprod, qty }));

    for (const item of result) {
      const foundBarcode = await this.myposConnection.query(
        `SELECT parcode FROM item_barcode WHERE barcode = ? and baractive = 'Y' LIMIT 1`,
        [item.iprod]
      );
      const foundProduct = await this.myposConnection.query(
        `SELECT ipunit3 FROM item WHERE iprod = ? and iactive = 'Y' LIMIT 1`,
        [foundBarcode[0].parcode]
      );

      const foundUnit = await this.myposConnection.query(
        `SELECT iprod, untcode, unitconv, unitp3 , unitp6 FROM unit WHERE iprod = ? AND unitconv <= ? AND unitconv > 1 ORDER BY unitconv DESC`,
        [foundBarcode[0].parcode, item.qty]
      );
      if (!foundUnit || foundUnit.length === 0) continue;
      const foundItem = items.find((i) => i.iprod === item.iprod && i.solinetype === 'N');
      if (!foundItem) continue;

      const soqty = Number(foundItem.soqty);
      // const sopricunit = Number(cstcode !== '0000' ? foundUnit[0].unitp6 : foundUnit[0].unitp3);
      // const sopricdisc = Number(foundItem.sopricdisc);
      const sopricunit = Number(foundProduct.length > 0 ? foundProduct[0].ipunit3 : 0);
      const sopricdisc = Math.abs(
        sopricunit -
          Number(
            cstcode !== '0000' &&
              Number(foundUnit[0]?.unitp6) > 0 &&
              Number(foundUnit[0]?.unitp6) < Number(foundUnit[0]?.unitp3)
              ? Number(foundUnit[0]?.unitp6)
              : Number(foundUnit[0]?.unitp3)
          )
      );
      foundItem.solinetype = 'J';
      foundItem.sopricunit = NumberHelper.numberFormat2digit(sopricunit);
      foundItem.untcode = foundUnit[0].untcode;
      foundItem.untconv = foundUnit[0].unitconv;
      foundItem.sopricdisc = NumberHelper.numberFormat2digit(sopricdisc);
      foundItem.solineamt = NumberHelper.numberFormat2digit(
        soqty * sopricunit - sopricdisc * soqty
      );
      foundItem.sopricamt = NumberHelper.numberFormat2digit(soqty * sopricunit);
      foundItem.sodiscamt = NumberHelper.numberFormat2digit(soqty * sopricdisc);
    }
    const filterItemsJ = Array.from(
      new Map(
        items.filter((el) => el.solinetype === 'J').map((item) => [item.iprod, item])
      ).values()
    );

    for (const item of filterItemsJ) {
      for (const i of items.filter((i) => i.iprod === item.iprod && i.solinetype === 'N')) {
        const foundBarcode = await this.myposConnection.query(
          `SELECT parcode FROM item_barcode WHERE barcode = ? and baractive = 'Y' LIMIT 1`,
          [item.iprod]
        );
        const foundProduct = await this.myposConnection.query(
          `SELECT ipunit3 FROM item WHERE iprod = ? and iactive = 'Y' LIMIT 1`,
          [foundBarcode[0].parcode]
        );

        const soqty = Number(i.soqty);
        const sopricunit = Number(foundProduct.length > 0 ? foundProduct[0].ipunit3 : 0);
        const sopricdisc = sopricunit - parseFloat(item.sopricdisc);

        i.solinetype = 'J';
        i.sopricunit = item.sopricunit;
        i.sopricdisc = item.sopricdisc;
        i.solineamt = NumberHelper.numberFormat2digit(soqty * sopricunit - sopricdisc * soqty);
        i.sopricamt = NumberHelper.numberFormat2digit(soqty * sopricunit);
        i.sodiscamt = NumberHelper.numberFormat2digit(soqty * sopricdisc);
        i.untcode = item.untcode;
        i.untconv = item.untconv;
      }
    }

    return items;
  }

  async insertItemsBuffet(setBuffetItems: any[]) {
    function groupRecursive(items: any[], index = 0, grouped: Record<string, any> = {}) {
      if (index >= items.length) return grouped;
      const el = items[index];
      const key = `${el.no}_${el.warehouse}_${el.seq}`;

      if (!grouped[key]) {
        grouped[key] = {
          ...el,
          price: Number(el.price),
          count: Number(el.count),
          discount: Math.abs(Number(el.discount)),
          check: Array.isArray(el.check) ? [...el.check] : [],
        };
      } else {
        grouped[key].price += Number(el.price);
        grouped[key].count += Number(el.count);
        grouped[key].discount += Math.abs(Number(el.discount));
        if (Array.isArray(el.check)) {
          grouped[key].check.push(...el.check);
        }
      }

      return groupRecursive(items, index + 1, grouped);
    }

    // กรองเฉพาะรายการที่ total_sets == count
    const groupedObj = groupRecursive(
      setBuffetItems.filter((el) => Number(el.total_sets) === Number(el.count))
    );

    const values = Object.values(groupedObj) as {
      warehouse: string;
      no: string;
      seq: string;
      total_sets: number;
      set_price: number;
      count: number;
      price: number;
      discount: number;
    }[];

    for (const item of values) {
      await this.myposConnection.query(
        `
    INSERT INTO bill_buffet (
      warehouse, no, seq,
      total_sets, set_price, count,
      price, discount, state, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
    ON DUPLICATE KEY UPDATE
      total_sets = VALUES(total_sets),
      set_price = VALUES(set_price),
      count = VALUES(count),
      price = VALUES(price),
      discount = VALUES(discount),
      state = VALUES(state)
    `,
        [
          item.warehouse,
          item.no,
          item.seq,
          Number(item.total_sets || 0),
          Number(item.set_price || 0),
          Number(item.count || 0),
          Number(item.price || 0),
          Number(item.discount || 0),
          'N',
        ]
      );
    }
  }

  combindItemTypeV2(items: BlDetailEntity[]): BlDetailEntity[] {
    const barcodeCompleted: { barcode: string; type: string; unitCode: string }[] = [];

    const notCombindItems: BlDetailEntity[] = [];
    const combindItems: BlDetailEntity[] = [];
    const combindItemsTypeSet: BlDetailEntity[] = [];

    let nextSeqNo = 0;

    items.forEach((oldItem) => {
      const itemsCheck = barcodeCompleted.filter((bc) => {
        return (
          bc.barcode === oldItem.iprod &&
          bc.type === oldItem.solinetype &&
          bc.unitCode === oldItem.untcode
        );
      });
      if (itemsCheck.length > 0) return;

      barcodeCompleted.push({
        barcode: oldItem.iprod,
        type: oldItem.solinetype,
        unitCode: oldItem.untcode,
      });

      const itemsFilterBarcode = items.filter(
        (item) => oldItem.iprod === item.iprod && oldItem.untcode == item.untcode
      );
      const itemsFilterType = itemsFilterBarcode.map((item) => item.solinetype);
      // const allTypeOfBarcode = [...new Set(itemsFilterType)];
      const type = oldItem.solinetype;

      // N S H  รวม แต่  M B P D จะไม่เอาไปรวม
      const typesAllowedCombind = ['N', 'S', 'H', 'J', 'W'];

      const itemsSameTypes = itemsFilterBarcode.filter((i) => i.solinetype === type);

      if (!typesAllowedCombind.includes(type)) {
        nextSeqNo += 1;
        const barcode = oldItem.iprod;

        itemsSameTypes.forEach((itemSame) => {
          const newItem = itemSame;
          newItem.soserlno = NumberHelper.numberFormatPrefix000(nextSeqNo);
          const saleQty = newItem.soqty;
          // this.logger.log(`barcode ${barcode} type ${type} qty ${saleQty} not combind items`);

          notCombindItems.push(newItem);
        });
        return;
      }

      if (type === 'S') {
        nextSeqNo += 1;

        const newItem = itemsSameTypes[0];
        const barcode = oldItem.iprod;

        const saleQty: number = itemsSameTypes.reduce((sum, i) => sum + parseFloat(i.soqty), 0.0);

        const qty = saleQty * parseFloat(newItem.untconv);
        const productPrice = parseFloat(newItem.sopricunit);
        const productDiscount = Math.abs(parseFloat(newItem.sopricdisc));
        const lineAmount = saleQty * productPrice - saleQty * productDiscount;

        // this.logger.log(`barcode ${barcode} type ${type} qty ${saleQty} combind items type set`);

        newItem.soserlno = NumberHelper.numberFormatPrefix000(nextSeqNo);
        newItem.soqty = NumberHelper.numberFormat2digit(saleQty);
        newItem.qty = NumberHelper.numberFormat2digit(qty);
        newItem.solineamt = NumberHelper.numberFormat2digit(lineAmount);

        // Add New Items
        combindItemsTypeSet.push(newItem);
        return;
      }

      nextSeqNo += 1;

      const newItem = itemsSameTypes[0];

      const saleQty: number = itemsSameTypes.reduce((sum, i) => sum + parseFloat(i.soqty), 0.0);
      // this.logger.log(`barcode ${barcode} type ${type} qty ${saleQty} combind items`);
      newItem.soserlno = NumberHelper.numberFormatPrefix000(nextSeqNo);
      newItem.soqty = NumberHelper.numberFormat2digit(saleQty);
      newItem.sopricamt =
        NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemTotalPrice(newItem)) ||
        '0.00';
      newItem.sodiscamt =
        NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemTotalDiscount(newItem)) ||
        '0.00';
      newItem.solineamt =
        NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemAmount(newItem)) || '0.00';
      newItem.qty =
        NumberHelper.numberFormat2digit(this.ordersItemsHelper.sumItemQty(newItem)) || '0.00';

      // Add New Items
      combindItems.push(newItem);
    });

    nextSeqNo = 0;
    const newItems = [];
    // this.logger.log('combindItems');
    combindItems.forEach((combindItem) => {
      nextSeqNo += 1;

      const newItem = combindItem;
      // const barcode = newItem.iprod;
      // const type = newItem.solinetype;
      // const saleQty = newItem.soqty;

      // this.logger.log(`re seq no barcode ${barcode} type ${type} qty ${saleQty} seq ${nextSeqNo}`);

      newItem.soserlno = NumberHelper.numberFormatPrefix000(nextSeqNo);
      newItems.push(newItem);
    });
    // this.logger.log('notCombindItems');
    notCombindItems.forEach((combindItem) => {
      nextSeqNo += 1;

      const newItem = combindItem;
      const barcode = newItem.iprod;
      const type = newItem.solinetype;
      const saleQty = newItem.soqty;

      // this.logger.log(`re seq no barcode ${barcode} type ${type} qty ${saleQty} seq ${nextSeqNo}`);

      newItem.soserlno = NumberHelper.numberFormatPrefix000(nextSeqNo);
      newItems.push(newItem);
    });
    // this.logger.log('combind type set');
    combindItemsTypeSet.forEach((combindItem) => {
      nextSeqNo += 1;

      const newItem = combindItem;
      const barcode = newItem.iprod;
      const type = newItem.solinetype;
      const saleQty = newItem.soqty;

      // this.logger.log(`re seq no barcode ${barcode} type ${type} qty ${saleQty} seq ${nextSeqNo}`);

      newItem.soserlno = NumberHelper.numberFormatPrefix000(nextSeqNo);
      newItems.push(newItem);
    });
    return newItems;
  }

  async deleteItemsBySeqNos(orderNo: string, seqNos: string[], queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;

    const deleted = await queryBuilder.delete(BlDetailEntity, {
      sono: orderNo,
      soserlno: In(seqNos),
    });
    // if(deleted.affected)
    // this.logger.log(`Order ${orderNo} Delete items ${deleted.affected} item`);
  }

  async deleteItemsByOrderNo(orderNo: string, queryRunner?: QueryRunner) {
    // const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const runner = queryRunner ?? this.myposConnection.createQueryRunner();
    const isExternalRunner = !!queryRunner;
    try {
      if (!isExternalRunner) {
        await runner.connect();
        await runner.startTransaction();
      }

      await runner.manager.query(`SELECT * FROM bl_detail WHERE sono = ? FOR UPDATE`, [orderNo]);

      const deleted = await runner.manager.delete(BlDetailEntity, { sono: orderNo });
      this.logger.log(`Order ${orderNo} Delete items ${deleted.affected} item`);

      if (!isExternalRunner) {
        await runner.commitTransaction();
      }
    } catch (error) {
      if (!isExternalRunner) {
        await runner.rollbackTransaction();
      }
      throw error;
    } finally {
      if (!isExternalRunner) {
        await runner.release();
      }
    }
    // const deleted = await queryBuilder.delete(BlDetailEntity, {
    //   sono: orderNo,
    // });
    // if(deleted.affected)
    // this.logger.log(`Order ${orderNo} Delete items ${deleted.affected} item`);
  }

  // ! Delicated Replace With OrdersItemsService.summaryOrder()
  // async summaryOrder(orderNo: string) {
  //   this.logger.log('--> start process <-- Summary order' + orderNo);
  //   const queryRunner = this.myposConnection.createQueryRunner();

  //   try {
  //     await queryRunner.connect();
  //     await queryRunner.startTransaction();

  //     const [foundOrder, foundOrderItems] = await Promise.all([
  //       queryRunner.manager.findOne(BlHeaderEntity, {
  //         where: { sono: orderNo },
  //       }),
  //       queryRunner.manager.find(BlDetailEntity, {
  //         where: { sono: orderNo },
  //       }),
  //     ]);

  //     if (!foundOrder || !foundOrderItems || foundOrderItems.length < 1) {
  //       throw new HttpException(`Order is wrong ${orderNo}`, HttpStatus.FORBIDDEN);
  //     }

  //     const [isOrderCouponUsed] = await Promise.all([
  //       this.customerCouponsService.isOrderCouponUsed(orderNo, queryRunner),
  //       this.checkOrderCompleted(foundOrder.sono),
  //     ]);

  //     if (isOrderCouponUsed) {
  //       const [configMinBuy, checkCouponMinBuy] = await Promise.all([
  //         this.customerCouponsService.getConfigMinBuy(),
  //         this.customerCouponsService.checkCouponMinBuy(orderNo, queryRunner),
  //       ]);

  //       if (!checkCouponMinBuy) {
  //         throw new ForbiddenException(
  //           `Order ${orderNo} coupon used but net amount ${foundOrder.sonetamt} < ${configMinBuy}`
  //         );
  //       }
  //     }

  //     const customerCode = foundOrder.cstcode;

  //     const orderItemsActive = foundOrderItems.filter((detail) => detail.bldstatus !== 'C');
  //     const barcodes = foundOrderItems.map((item) => {
  //       return item.iprod;
  //     });
  //     const duplicateBarcode = [...new Set(barcodes)];

  //     const newItems = [];

  //     const barcodesSkipTypeS = [];
  //     let nextSeqNo = 0;
  //     // Clean Item List Barcode

  //     const summaryQty = duplicateBarcode.map(async (barcode, nextSeqNoIndex) => {
  //       const items = await queryRunner.manager
  //         .createQueryBuilder(BlDetailEntity, 'bld')
  //         .where('bld.sono = :order_no', {
  //           order_no: orderNo,
  //         })
  //         .andWhere('bld.iprod = :barcode', { barcode: barcode })
  //         .orderBy('bld.soserlno', 'ASC')
  //         .getMany();

  //       const typeOfBarcode = items.map((item) => item.solinetype);
  //       // const unitCodeOfBarcode = items.map((item) => item.untcode);
  //       const allTypeOfBarcode = [...new Set(typeOfBarcode)];
  //       // const allUnitCodeOfBarcode = [...new Set(unitCodeOfBarcode)];

  //       const computed = allTypeOfBarcode.map(async (type, nextSeqNoIndexType) => {
  //         // ถ้า type D ไม่ต้อง รวม type
  //         // Skip type D
  //         if (type === 'D') {
  //           this.logger.log(' type of barcode is D not merge type');
  //           return;
  //         }

  //         const itemsSameTypes = items.filter((i) => i.solinetype === type);
  //         const sumQtySameType: number = itemsSameTypes.reduce(
  //           (sum, i) => sum + parseFloat(i.soqty),
  //           0.0
  //         );

  //         if (type === 'S') {
  //           this.logger.log(`type of barcode is ${type} special check ${itemsSameTypes[0].iprod}`);

  //           const foundSets = await this.itemsService.getAllSetByPromotion(
  //             foundOrder.sotowhs,
  //             null,
  //             itemsSameTypes[0].iprod
  //           );

  //           if (!foundSets || foundSets.length === 0) {
  //             throw new ForbiddenException(
  //               `Type ${type} barcode ${itemsSameTypes[0].iprod} not found product set`
  //             );
  //           }

  //           const sets = await this.itemsService.getAllSetByPromotion(
  //             foundSets[0]?.setwhs,
  //             foundSets[0].setid
  //           );

  //           if (!barcodesSkipTypeS.includes(itemsSameTypes[0].iprod)) {
  //             sets.forEach((set) => {
  //               // add barcode to skip type S
  //               barcodesSkipTypeS.push(set.setprod);
  //             });

  //             this.logger.log(`Skip Check ${barcodesSkipTypeS.includes(itemsSameTypes[0].iprod)} `);
  //             // this.logger.log(
  //             //   `Skip Check Only False ${!barcodesSkipTypeS.includes(itemsSameTypes[0].iprod)} `,
  //             // );
  //             // this.logger.log(`Skip Check `, { ...barcodesSkipTypeS });
  //             // ---> Find seq no  of set item
  //             let setIndex = 0;

  //             sets.forEach((s, _index) => {
  //               if (s.setprod === itemsSameTypes[0].iprod) {
  //                 setIndex = _index;
  //               }
  //             });

  //             const startOffset = -setIndex;
  //             // this.logger.debug(`Start Point ${startOffset}`);
  //             const startSeqNo = itemsSameTypes[0].soserlno;
  //             // this.logger.debug(`Start Seq No ${startSeqNo}`);
  //             const indexSeqNo = parseInt(itemsSameTypes[0].soserlno);
  //             // this.logger.debug(`Index Seq No ${indexSeqNo}`);
  //             const seqNoToUpdates = [];
  //             for (let i = startOffset; i < sets.length + startOffset; i++) {
  //               const nextSeqNo = NumberHelper.numberFormatPrefix000(indexSeqNo + i);
  //               // this.logger.debug(`Next Seq ${nextSeqNo}`);
  //               seqNoToUpdates.push(nextSeqNo);
  //             }
  //             // <--- Find seq no  of set item

  //             // find items to remove
  //             const barcodesToRemove = sets.map((set) => set.setprod);
  //             const orderItemsTypeSet = await queryRunner.manager.find(BlDetailEntity, {
  //               where: { sono: orderNo, iprod: In(barcodesToRemove), solinetype: type },
  //             });

  //             // this.logger.log(`Order item type set`, { ...orderItemsTypeSet });

  //             // let indexDuplicateBarcodeToRemove = 0;
  //             // let countToremove = 0;
  //             // duplicateBarcode.forEach((db, _index) => {
  //             //   if (db === sets[0].setprod) {
  //             //     indexDuplicateBarcodeToRemove = _index;
  //             //   } else {
  //             //     countToremove += 1;
  //             //   }
  //             // });
  //             // duplicateBarcode.slice(indexDuplicateBarcodeToRemove, countToremove);
  //             sets.forEach((set, setIndex) => {
  //               const itemsSameBarcode = orderItemsTypeSet.filter((i) => i.iprod === set.setprod);
  //               // this.logger.log(`items Set Same Barcode`, { ...itemsSameBarcode });
  //               if (itemsSameBarcode.length === 0) return;
  //               const sumQtySameType: number = itemsSameBarcode.reduce(
  //                 (sum, i) => sum + parseFloat(i.soqty),
  //                 0.0
  //               );

  //               // this.logger.log(`Items Set ${set.setprod} Sum qty ${sumQtySameType}`);

  //               const untconv = itemsSameBarcode[0].untconv;
  //               const sopricunit = itemsSameBarcode[0].sopricunit;
  //               const sopricdisc = itemsSameBarcode[0].sopricdisc;
  //               const soqty = sumQtySameType;

  //               const totalQty = parseFloat(soqty.toString()) * parseFloat(untconv);
  //               const lineAmount =
  //                 parseFloat(soqty.toString()) * (parseFloat(sopricunit) - parseFloat(sopricdisc));

  //               nextSeqNo += 1;
  //               const newItem = {
  //                 ...itemsSameBarcode[0],
  //                 soserlno: NumberHelper.numberFormatPrefix000(nextSeqNo),
  //                 soqty: NumberHelper.numberFormat2digit(soqty),
  //                 qty: NumberHelper.numberFormat2digit(totalQty) || '0.00',
  //                 solineamt: NumberHelper.numberFormat2digit(lineAmount) || '0.00',
  //               };

  //               // this.logger.log(`New Item Set`, { ...newItem });

  //               // Add New Items
  //               newItems.push(newItem);
  //             });

  //             const itemsToRemove = orderItemsTypeSet;
  //             // this.logger.log(`Items To Remove Type Set: `, { ...itemsToRemove });
  //             const itemSeqNosToRemove = itemsToRemove.map((item) => item.soserlno);

  //             await queryRunner.manager.delete(BlDetailEntity, {
  //               sono: orderNo,
  //               soserlno: In(itemSeqNosToRemove),
  //             });
  //           } else {
  //             this.logger.log(
  //               `type of barcode is ${type} special check ${itemsSameTypes[0].iprod} skip`
  //             );
  //           }
  //         } else {
  //           this.logger.log(`type of barcode is ${type} special check ${itemsSameTypes[0].iprod}`);
  //           const untconv = itemsSameTypes[0].untconv;
  //           const sopricunit = itemsSameTypes[0].sopricunit;
  //           const sopricdisc = itemsSameTypes[0].sopricdisc;
  //           const soqty = sumQtySameType;

  //           const totalQty = parseFloat(soqty.toString()) * parseFloat(untconv);
  //           const lineAmount =
  //             parseFloat(soqty.toString()) * (parseFloat(sopricunit) - parseFloat(sopricdisc));

  //           if (type === 'C') {
  //             const maxItemAdd = itemsSameTypes.length;
  //             this.logger.log(`Order ${orderNo} Summary type [${type}] ${maxItemAdd} record`);
  //             for (let i = 0; i < maxItemAdd; i++) {
  //               nextSeqNo += 1;

  //               const newItem = {
  //                 ...itemsSameTypes[i],
  //                 soserlno: NumberHelper.numberFormatPrefix000(nextSeqNo),
  //               };

  //               // Add New Items
  //               newItems.push(newItem);
  //             }

  //             const itemsToRemove = itemsSameTypes;
  //             const itemSeqNosToRemove = itemsToRemove.map((item) => item.soserlno);

  //             await queryRunner.manager.delete(BlDetailEntity, {
  //               sono: orderNo,
  //               soserlno: In(itemSeqNosToRemove),
  //             });
  //           } else {
  //             nextSeqNo += 1;

  //             const newItem = {
  //               ...itemsSameTypes[0],
  //               soserlno: NumberHelper.numberFormatPrefix000(nextSeqNo),
  //               soqty: NumberHelper.numberFormat2digit(soqty),
  //               qty: (type !== 'C' && NumberHelper.numberFormat2digit(totalQty)) || '0.00',
  //               solineamt: (type !== 'C' && NumberHelper.numberFormat2digit(lineAmount)) || '0.00',
  //             };

  //             // Add New Items
  //             newItems.push(newItem);

  //             const itemsToRemove = itemsSameTypes;
  //             const itemSeqNosToRemove = itemsToRemove.map((item) => item.soserlno);

  //             await queryRunner.manager.delete(BlDetailEntity, {
  //               sono: orderNo,
  //               soserlno: In(itemSeqNosToRemove),
  //             });
  //           }
  //         }
  //       });

  //       await Promise.all(computed);
  //     });

  //     await Promise.all(summaryQty);

  //     // this.logger.log('to save new item', { ...newItems });

  //     await queryRunner.manager.save(BlDetailEntity, newItems);

  //     // update new total Amount
  //     const [orderItemsAfterSummaryQty] = await Promise.all([
  //       queryRunner.manager.find(BlDetailEntity, {
  //         where: { sono: orderNo, solinetype: Not('C') },
  //       }),
  //     ]);
  //     // this.logger.log('Order Items after summary qty -> ', { ...orderItemsAfterSummaryQty });

  //     const nextTotalAmount: number = orderItemsAfterSummaryQty.reduce(
  //       (sum, d) => parseFloat(d.solineamt) + sum,
  //       0.0
  //     );

  //     await this.updateSummaryAmountToOrder(orderNo, nextTotalAmount, queryRunner);
  //     await this.customerScoresService.newCustomerScore(orderNo, customerCode, queryRunner);
  //     await this.updateTotalSummaryToOrder(orderNo, queryRunner);
  //     // this.logger.log('New total amount -> ' + nextTotalAmount);

  //     const responseSummaryOrder = await this.getOrderAndItems(orderNo, queryRunner);

  //     await queryRunner.commitTransaction();

  //     return responseSummaryOrder;
  //   } catch (error) {
  //     this.logger.error(error);
  //     await queryRunner.rollbackTransaction();
  //     if (error.status === 400) {
  //       throw new BadRequestException(error.message);
  //     }

  //     if (error.status === 404) {
  //       throw new NotFoundException(error.message);
  //     }

  //     if (error.status === 403) {
  //       throw new ForbiddenException(error.message);
  //     }

  //     throw new InternalServerErrorException('Something wrong');
  //   } finally {
  //     await queryRunner.release();
  //     this.logger.log('--> end process <-- Summary order ' + orderNo);
  //   }
  // }

  // ! Delicated Replace With OrdersService.paymentOrder()
  // async paymentOrder(orderNo: string, paymentOrderDto: PaymentOrderDto) {
  //   this.logger.log('--> start process <-- Payment order ' + orderNo);

  //   const queryRunner = this.myposConnection.createQueryRunner();

  //   try {
  //     await queryRunner.connect();
  //     await queryRunner.startTransaction();

  //     const foundOrder = await queryRunner.manager.findOne(BlHeaderEntity, {
  //       where: { sono: orderNo },
  //     });

  //     if (!foundOrder) {
  //       throw new HttpException(`Order is wrong ${orderNo}`, HttpStatus.FORBIDDEN);
  //     }

  //     await this.checkOrderCompleted(foundOrder.sono);

  //     this.saleCheckingService.checkPaymentPayload(foundOrder, paymentOrderDto);

  //     const customerCode = foundOrder.cstcode;

  //     await this.customerScoresService.useScoreDiscount(
  //       orderNo,
  //       customerCode,
  //       paymentOrderDto.score_discount,
  //       queryRunner
  //     );

  //     // ? re-balance sonetamt before payment
  //     await this.updateSummaryAmountToOrder(orderNo, parseFloat(foundOrder.soamount), queryRunner);
  //     await this.paymentsService.payment(orderNo, paymentOrderDto, queryRunner);

  //     // ? re-balance sonetamt_transfer before new score
  //     await this.updateSummaryAmountToOrder(orderNo, parseFloat(foundOrder.soamount), queryRunner);
  //     await this.customerScoresService.newCustomerScore(orderNo, customerCode, queryRunner);

  //     // ? re-balance sonetamt before end process
  //     await this.updateSummaryAmountToOrder(orderNo, parseFloat(foundOrder.soamount), queryRunner);

  //     await this.updateTotalSummaryToOrder(orderNo, queryRunner);
  //     const responsePaymentOrder = await this.getOrderAndItems(orderNo, queryRunner);

  //     await queryRunner.commitTransaction();

  //     return responsePaymentOrder;
  //   } catch (error) {
  //     this.logger.error(error);
  //     await queryRunner.rollbackTransaction();
  //     if (error.status === 400) {
  //       throw new BadRequestException(error.message);
  //     }

  //     if (error.status === 404) {
  //       throw new NotFoundException(error.message);
  //     }

  //     if (error.status === 403) {
  //       throw new ForbiddenException(error.message);
  //     }

  //     throw new InternalServerErrorException('Something wrong');
  //   } finally {
  //     await queryRunner.release();
  //     this.logger.log('--> end process <-- Payment order ' + orderNo);
  //   }
  // }

  // ! Delicated Replace With OrdersService.completedOrder()
  // async completedOrder(orderNo: string) {
  //   this.logger.log('--> start process <-- Completed order ' + orderNo);

  //   const queryRunner = this.myposConnection.createQueryRunner();

  //   try {
  //     await queryRunner.connect();
  //     await queryRunner.startTransaction();

  //     const foundOrder = await queryRunner.manager.findOne(BlHeaderEntity, {
  //       where: { sono: orderNo },
  //     });

  //     if (!foundOrder) {
  //       throw new HttpException(`Order is wrong ${orderNo}`, HttpStatus.FORBIDDEN);
  //     }

  //     const customerCode = foundOrder.cstcode;

  //     await this.checkOrderCompleted(foundOrder.sono, queryRunner);

  //     // calculate tax to save
  //     await this.updateSummaryAmountToOrder(orderNo, parseFloat(foundOrder.soamount), queryRunner);
  //     // calculate sum total qty, cost, count item
  //     await this.updateTotalSummaryToOrder(orderNo, queryRunner);

  //     // step 3 : re-balance member score
  //     // re-balance member score
  //     await this.customerScoresService.rebalanceCustomerScore(orderNo, customerCode, queryRunner);

  //     await this.customerCouponsService.closeCustomerCoupon(orderNo, customerCode, queryRunner);

  //     // step 4: add score for member reference
  //     const memberExists = await this.customersService.getOneCustomer(customerCode, queryRunner);

  //     await this.customerScoresService.addScoreToRefMember(
  //       memberExists.cstcode,
  //       memberExists.ref_mem_code,
  //       queryRunner
  //     );

  //     // not have coupon used can create new coupon
  //     const canCreateNewCounpon = await this.customerCouponsService.canCreateNewCoupon(foundOrder);

  //     if (canCreateNewCounpon) {
  //       const newCostomerCoupon = await this.customerCouponsService.newCustomerCoupon(
  //         orderNo,
  //         customerCode,
  //         queryRunner
  //       );
  //       if (newCostomerCoupon) await this.changeOrderRemark(orderNo, 'COUPON', queryRunner);
  //     }

  //     // Order uplink U
  //     const updateOrderParam: Partial<BlHeaderEntity> = {
  //       sostatus: 'U',
  //       blh_link: 'U',
  //       soclosetime: DateHelper.getTime(),
  //       soduedate: DateHelper.getDateTimeFormat(),
  //     };
  //     await queryRunner.manager.update(BlHeaderEntity, { sono: orderNo }, updateOrderParam);
  //     // Order Item uplink U
  //     const updateOrderItemParam: Partial<BlDetailEntity> = {
  //       bld_link: 'U',
  //     };

  //     await queryRunner.manager.update(BlDetailEntity, { sono: orderNo }, updateOrderItemParam);

  //     const responseCompletedOrder = await this.getOrderAndItems(orderNo, queryRunner);

  //     await queryRunner.commitTransaction();

  //     return responseCompletedOrder;
  //   } catch (error) {
  //     this.logger.error(error);
  //     await queryRunner.rollbackTransaction();
  //     if (error.status === 400) {
  //       throw new BadRequestException(error.message);
  //     }

  //     if (error.status === 403) {
  //       throw new ForbiddenException(error.message);
  //     }

  //     if (error.status === 404) {
  //       throw new NotFoundException(error.message);
  //     }

  //     throw new InternalServerErrorException('Something wrong');
  //   } finally {
  //     await queryRunner.release();
  //     this.logger.log('--> end process <-- Completed order ' + orderNo);
  //   }
  // }

  async returnOrder(orderNo: string, createReturnOrder: CreateReturnDto) {
    this.logger.log('--> start process <-- Return order' + orderNo);

    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [foundOrder, foundOrderItems] = await Promise.all([
        this.getOrderCompleted(orderNo, queryRunner),
        this.getOrderItemsCompleted(orderNo, createReturnOrder.items, queryRunner),
      ]);

      if (!foundOrder) {
        throw new HttpException(`Order is wrong ${orderNo}`, HttpStatus.FORBIDDEN);
      }

      // STEP: 1 Create Order Return

      const posNo = createReturnOrder.pos_no || '1';
      const warehouseCode = createReturnOrder.warehouse_code;
      const dateFormat = DateHelper.getDateFormatYYMMDD();
      const runningType = 'RT';
      const runningNo = await this.runningService.getRunningNo(warehouseCode, posNo, runningType);
      const runningNoFormat = NumberHelper.numberFormatPrefix0000(parseInt(runningNo));
      const whsCodeFormat = NumberHelper.numberFormatPrefix000(parseInt(warehouseCode));

      const rtno = `RT${whsCodeFormat}${posNo}-${dateFormat}-${runningNoFormat}`;
      const returnDate = DateHelper.getDateTimeFormat00();
      //  					-- เลขที่ใบรับคืน/ลดหนี้ (RTwwwc-yymmdd-nnnn)
      const createOrderReturn: Partial<RtHeaderEntity> = {
        // เลขที่ใบรับคืน/ลดหนี้ (RTwwwc-yymmdd-nnnn)
        rtno: rtno,
        rtdate: returnDate,
        cstcode: foundOrder.cstcode,
        cstbcode: foundOrder.cstbcode,
        rtsono: foundOrder.sono,
        rttowhs: warehouseCode,
        rtsodate: DateHelper.getDateTimeFormat(foundOrder.sodate),
        rttype: foundOrder.sotype,
        rttime: DateHelper.getTime(),
        rtstatus: 'N',
        rth_link: 'N',
        // rtremark: '',
        rtuname: createReturnOrder.username,
      };

      // A
      // createRtHeaderDto.rtamount = 0.0; //  				-- รวมเงินค่าสินค้า (A)
      const rtamount = Math.round(
        foundOrderItems.reduce((sum, orderItem) => {
          // rtlineamt = ((bl_detail.sopricunit - bl_detail.sopricdisc) / bl_detail.soqty)  * rtqty
          const rtqty = 1.0;
          const returnLineAmount = this.orderReturnService.sumReturnItemAmountByOrderItem(
            orderItem,
            rtqty
          );
          return sum + returnLineAmount;
        }, 0.0)
      );
      // B
      //-- มูลค่าส่วนลด (ต้องเทียบสัดส่วนจาก Invoice เดิม) (B)
      // ? FIXME: รอสูตรคำนวน จากส่วนลดท้ายบิล
      const rtdisc = this.orderReturnService.sumReturnDiscountByOrder(foundOrder, rtamount);
      // C
      //-- ยอดหลังหักส่วนลด (C = A - B)
      const rtafterdisc = Math.round(rtamount - rtdisc);
      // D
      //-- มูลค่าสินค้าตามใบกำกับภาษีเดิม (D)
      const rtsoamount_org = parseFloat(foundOrder.soamount);
      // E
      //-- ภาษีมูลค่าเพิ่ม VAT (E = (7.00 * C)/107.00))
      const rttax =
        NumberHelper.numberFormat2digit(Math.round((7.0 * rtafterdisc) / 107.0)) || '0.0';
      // F
      //-- ผลต่าง (มูลค่าสินค้า) (F = C - E)
      const rtprodamt = Math.round(rtafterdisc - parseFloat(rttax));
      // G
      //-- มูลค่าสินค้าที่ถูกต้อง (G = D - F)
      const rtsoamount_act = Math.round(rtsoamount_org - rtprodamt);
      // H
      //-- จำนวนเงินรวมทั้งสิ้น (H = E + F)
      const rtnetamt = Math.round(parseFloat(rttax) + rtprodamt);
      //-- จำนวนต้นทุนรับคืน
      const rttotcost = foundOrderItems.reduce((sum, saleOrder) => {
        const soqty = 1.0;
        const cost = parseFloat(saleOrder.socstunit) * soqty;
        return sum + cost;
      }, 0.0);

      createOrderReturn.rtamount = NumberHelper.numberFormat2digit(rtamount) || '0.0';
      createOrderReturn.rtdisc = NumberHelper.numberFormat2digit(rtdisc) || '0.0';
      createOrderReturn.rtafterdisc = NumberHelper.numberFormat2digit(rtafterdisc) || '0.0';
      createOrderReturn.rtsoamount_org = NumberHelper.numberFormat2digit(rtsoamount_org) || '0.0';
      createOrderReturn.rtsoamount_act = NumberHelper.numberFormat2digit(rtsoamount_act) || '0.0';
      createOrderReturn.rtprodamt = NumberHelper.numberFormat2digit(rtprodamt) || '0.0';
      createOrderReturn.rttax = NumberHelper.numberFormat2digit(parseFloat(rttax)) || '0.0';
      createOrderReturn.rtnetamt = NumberHelper.numberFormat2digit(rtnetamt) || '0.0';
      createOrderReturn.rttotcost = NumberHelper.numberFormat2digit(rttotcost) || '0.0';
      const newOrderReturn = await queryRunner.manager.save(RtHeaderEntity, createOrderReturn);

      // initial detail
      const initialRtRCode = '01';
      const initialRtQty = '1.00';

      const newOrderReturnLines = foundOrderItems.map((item, index) => {
        // rtserlno  <- soserlno
        const rtserlno = item.soserlno;
        // const rtserlno = NumberHelper.numberFormatPrefix000(index + 1);
        const rtqty = parseFloat(initialRtQty);
        const returnLineAmount = this.orderReturnService.sumReturnItemAmountByOrderItem(
          item,
          rtqty
        );
        const qty = parseFloat(initialRtQty) * parseFloat(item.untconv);

        const createOrderReturnLine: Partial<RtDetailEntity> = {
          rtno: newOrderReturn.rtno, // เลขที่ใบรับคืน
          rtserlno: rtserlno, //  Line No Sequence ("###")
          iprod: item.iprod, // รหัสสินค้า (item)
          rtqty: initialRtQty, //  		จำนวนรับคืน ตามหน่วยขาย
          rtpricunit: item.sopricunit, //  		ราคาขาย/หน่วยขาย
          rtpricdisc: item.sopricdisc, //		ส่วนลด/หน่วยขาย (ส่วนลดเป็นบาท)
          rtlineamt: NumberHelper.numberFormat2digit(returnLineAmount), //  		มูลค่าสินค้า (rtqty * rtpricunit)
          rtcstunit: item.socstunit, // ต้นทุนเฉลี่ย/หน่วยหลัก
          untcode: item.untcode, // หน่วยนับขาย
          untconv: item.untconv, //  		อัตราส่วน/หน่วยนับหลัก
          qty: NumberHelper.numberFormat2digit(qty), // จำนวนตามหน่วยนับหลัก (rtqty * untconv)}
          rtrcode: initialRtRCode,
          rtlinetype: item.solinetype, // ประเภทรายการ
          rtdstatus: 'N',
          rtd_link: 'N',
        };

        return createOrderReturnLine;
      });

      await queryRunner.manager.save(RtDetailEntity, newOrderReturnLines);

      const returnList = await this.orderReturnService.getReturnWithItems(
        newOrderReturn.rtno,
        queryRunner
      );

      const response = returnList;

      await queryRunner.commitTransaction();
      return response;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 403) {
        throw new ForbiddenException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      await queryRunner.release();
      this.logger.log('--> end process <-- Return order ' + orderNo);
    }
  }

  async discountOrder(orderNo: string, discountOrderDto: DiscountOrderDto) {
    this.logger.log(`--> Start Process use discount on ${orderNo}`);
    // const typeOfDiscounts = ['event', 'manually', 'coupon'];
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      const order = await queryRunner.manager.findOne(BlHeaderEntity, {
        where: { sono: orderNo },
      });

      if (!order) {
        throw new ForbiddenException(`Order ${orderNo} is wrong`);
      }

      await this.checkOrderCompleted(order.sono);

      const customerCode = order.cstcode;

      this.logger.log(`Discount order event_type ${discountOrderDto?.event_type}`);

      await this.changeOrderRemark(orderNo, '-', queryRunner);

      const discountToOrder = 0;
      const clearDiscountInOrder = async () => {
        const orderUpdated = await this.updateDiscountToOrder(
          orderNo,
          discountToOrder,
          queryRunner
        );

        return orderUpdated;
      };

      /**
       * type:
       *    event: กิจกรรมจับไข่
       *    manually: ตัดยอดตามที่ระบุมา
       *    coupon: รหัสคูปองสมาชิก
       */
      if (discountOrderDto?.event_type === 'bill_peroid') {
        const currentDate = DateHelper.getDateFormat();
        const eventBillPeroid = await queryRunner.manager.findOne(DiscountBillPeriodEntity, {
          begin_date: LessThanOrEqual(currentDate),
          end_date: MoreThanOrEqual(currentDate),
        });

        if (
          eventBillPeroid &&
          discountOrderDto?.discount_type === 'bath' &&
          discountOrderDto?.discount >= 0
        ) {
          const discountToOrder = discountOrderDto.discount || 0;

          const orderUpdated = await this.updateDiscountBathToOrder(
            orderNo,
            discountToOrder,
            queryRunner
          );

          const discountOrderResponse = {
            ...orderUpdated,
          };

          await queryRunner.commitTransaction();

          return discountOrderResponse;
        }
        if (
          eventBillPeroid &&
          discountOrderDto?.discount_type === 'percent' &&
          discountOrderDto?.discount >= 0
        ) {
          const discountPercent = discountOrderDto.discount || 0;
          if (discountPercent < 0) {
            throw new ForbiddenException(`Discount percent more then 0 only`);
          }
          const discountToBath =
            discountPercent <= 0
              ? 0.0
              : Math.floor(parseFloat(order.soamount) * (discountPercent / 100));
          const discountToOrder = discountToBath;

          const orderUpdated = await this.updateDiscountPercentToOrder(
            orderNo,
            discountToOrder,
            queryRunner
          );
          const discountOrderResponse = {
            ...orderUpdated,
          };
          await queryRunner.commitTransaction();
          return discountOrderResponse;
        }

        const orderUpdated = await clearDiscountInOrder();

        const discountOrderResponse = {
          ...orderUpdated,
        };

        await queryRunner.commitTransaction();
        return discountOrderResponse;
      }
      if (discountOrderDto?.event_type === 'manually') {
        if (discountOrderDto?.discount_type === 'bath' && discountOrderDto?.discount >= 0) {
          const discountToOrder = discountOrderDto.discount || 0;
          const orderUpdated = await this.updateDiscountBathToOrder(
            orderNo,
            discountToOrder,
            queryRunner
          );

          const discountOrderResponse = {
            ...orderUpdated,
          };

          await queryRunner.commitTransaction();
          return discountOrderResponse;
        }

        if (discountOrderDto?.discount_type === 'percent' && discountOrderDto?.discount >= 0) {
          const discountPercent = discountOrderDto.discount || 0;
          if (discountPercent < 0) {
            throw new ForbiddenException(`Discount percent more then 0 only`);
          }
          const discountToBath =
            discountPercent <= 0
              ? 0.0
              : Math.floor(parseFloat(order.soamount) * (discountPercent / 100));
          const discountToOrder = discountToBath;

          const orderUpdated = await this.updateDiscountPercentToOrder(
            orderNo,
            discountToOrder,
            queryRunner
          );

          const discountOrderResponse = {
            ...orderUpdated,
          };

          await queryRunner.commitTransaction();
          return discountOrderResponse;
        }

        const orderUpdated = await clearDiscountInOrder();

        const discountOrderResponse = {
          ...orderUpdated,
        };

        await queryRunner.commitTransaction();
        return discountOrderResponse;
      }
      if (discountOrderDto?.event_type === 'coupon') {
        // cancel discount order coupon
        const checkWarehouseUsedCoupon = await this.warehousesService.getOneWarehouse(
          order.sotowhs
        );
        if (checkWarehouseUsedCoupon && checkWarehouseUsedCoupon.wmiscoupon === 'Y') {
          const couponUsed = await this.customerCouponsService.getOrderCouponUsed(
            orderNo,
            customerCode,
            queryRunner
          );

          if (couponUsed) {
            const discountToOrder = '0.00';
            const orderUpdated = await this.updateDiscountCouponToOrder(
              orderNo,
              parseFloat(discountToOrder),
              queryRunner
            );

            await this.customerCouponsService.clearCustomerCoupon(
              orderNo,
              customerCode,
              couponUsed.coupon_no,
              queryRunner
            );

            await this.customerScoresService.newCustomerScore(orderNo, customerCode, queryRunner);

            // remark = 'COUPON'
            await this.changeOrderRemark(orderNo, 'COUPON CANCEL', queryRunner);
            const response = await this.getOrder(orderNo, queryRunner);

            const discountOrderResponse = response;

            await queryRunner.commitTransaction();

            return discountOrderResponse;
          }

          const couponAvailable = await this.customerCouponsService.getCouponAvailable(
            discountOrderDto.coupon,
            order.cstcode,
            queryRunner
          );

          const canUseCoupon = !!couponAvailable;
          if (!canUseCoupon) {
            throw new ForbiddenException(`Coupon not correct`);
          }

          const canUseDiscountForBill = await this.customerCouponsService.canUseDiscountForBill(
            order.sono,
            queryRunner
          );
          if (!canUseDiscountForBill) {
            const configMinBuy = await this.customerCouponsService.getConfigMinBuy();
            const priceCondition = parseFloat(configMinBuy.toString()) || 150.0;
            throw new ForbiddenException(
              `Coupon not condition, current price ${order.soamount} < ${priceCondition}`
            );
          }

          const discountToOrder = couponAvailable.discount;
          const orderUpdated = await this.updateDiscountCouponToOrder(
            orderNo,
            parseFloat(discountToOrder),
            queryRunner
          );

          // remark = 'COUPON'
          await this.changeOrderRemark(orderNo, 'COUPON', queryRunner);

          await this.customerCouponsService.useCustomerCoupon(
            order.sono,
            order.cstcode,
            discountOrderDto.coupon,
            queryRunner
          );
        }
        await this.customerScoresService.newCustomerScore(orderNo, customerCode, queryRunner);

        const response = await this.getOrder(orderNo, queryRunner);

        const discountOrderResponse = response;

        await queryRunner.commitTransaction();

        return discountOrderResponse;
        // }
      }
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 403) {
        throw new ForbiddenException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      await queryRunner.release();
      this.logger.log('--> end process <-- Discout on order ' + orderNo);
    }
  }

  async discountOrderV2(orderNo: string, discountOrderDto: DiscountOrderDto) {
    this.logger.log(`--> Start Process use discount on ${orderNo}`);
    // const typeOfDiscounts = ['bill_peroid', 'manually', 'coupon'];
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      const order = await queryRunner.manager.findOne(BlHeaderEntity, {
        where: { sono: orderNo },
      });

      if (!order) {
        throw new ForbiddenException(`Order ${orderNo} is wrong`);
      }

      await this.checkOrderCompleted(order.sono);
      // const isDiscountBillUsed = await this.discountBillsService.isDiscountBillUsed(
      //   orderNo,
      //   queryRunner,
      // );

      const customerCode = order.cstcode;

      this.logger.log(`Discount order event_type ${discountOrderDto?.event_type}`);

      // if (isDiscountBillUsed) {
      //   const couponUsed = await this.customerCouponsService.getOrderCouponUsed(
      //     orderNo,
      //     customerCode,
      //     queryRunner,
      //   );

      //   if (couponUsed) {
      //     const discountToOrder = '0.00';
      //     await this.updateDiscountToOrder(orderNo, parseFloat(discountToOrder), queryRunner);
      //     await this.customerCouponsService.clearCustomerCoupon(
      //       orderNo,
      //       customerCode,
      //       couponUsed.coupon_no,
      //       queryRunner,
      //     );
      //     await this.customerScoresService.newCustomerScore(orderNo, customerCode, queryRunner);

      //     // remark = '-'
      //     await this.changeOrderRemark(orderNo, '-', queryRunner);
      //   }
      // }
      await this.changeOrderRemark(orderNo, '-', queryRunner);
      /**
       * type:
       *    bill_peroid: กิจกรรมจับไข่
       *    manually: ตัดยอดตามที่ระบุมา
       *    coupon: รหัสคูปองสมาชิก
       */
      if (discountOrderDto?.event_type === 'bill_peroid') {
        const currentDate = DateHelper.getDateFormat();
        const eventBillPeroid = await queryRunner.manager.findOne(DiscountBillPeriodEntity, {
          begin_date: LessThanOrEqual(currentDate),
          end_date: MoreThanOrEqual(currentDate),
        });

        if (
          eventBillPeroid &&
          discountOrderDto?.discount_type === 'bath' &&
          discountOrderDto?.discount >= 0
        ) {
          const discountToOrder = discountOrderDto.discount || 0;

          const orderUpdated = await this.updateDiscountToOrder(
            orderNo,
            discountToOrder,
            queryRunner
          );

          const discountOrderResponse = {
            ...orderUpdated,
          };

          await queryRunner.commitTransaction();

          return discountOrderResponse;
        }
        if (
          eventBillPeroid &&
          discountOrderDto?.discount_type === 'percent' &&
          discountOrderDto?.discount >= 0
        ) {
          const discountPercent = discountOrderDto.discount || 0;
          if (discountPercent < 0) {
            throw new ForbiddenException(`Discount percent more then 0 only`);
          }
          const discountToBath =
            discountPercent <= 0
              ? 0.0
              : Math.floor(parseFloat(order.soamount) * (discountPercent / 100));
          const discountToOrder = discountToBath;

          const orderUpdated = await this.updateDiscountToOrder(
            orderNo,
            discountToOrder,
            queryRunner
          );
          const discountOrderResponse = {
            ...orderUpdated,
          };
          await queryRunner.commitTransaction();
          return discountOrderResponse;
        }
      }
      if (discountOrderDto?.event_type === 'manually') {
        if (discountOrderDto?.discount_type === 'bath' && discountOrderDto?.discount >= 0) {
          const discountToOrder = discountOrderDto.discount || 0;
          const orderUpdated = await this.updateDiscountToOrder(
            orderNo,
            discountToOrder,
            queryRunner
          );

          const discountOrderResponse = {
            ...orderUpdated,
          };

          await queryRunner.commitTransaction();
          return discountOrderResponse;
        }

        if (discountOrderDto?.discount_type === 'percent' && discountOrderDto?.discount >= 0) {
          const discountPercent = discountOrderDto.discount || 0;
          if (discountPercent < 0) {
            throw new ForbiddenException(`Discount percent more then 0 only`);
          }
          const discountToBath =
            discountPercent <= 0
              ? 0.0
              : Math.floor(parseFloat(order.soamount) * (discountPercent / 100));
          const discountToOrder = discountToBath;

          const orderUpdated = await this.updateDiscountToOrder(
            orderNo,
            discountToOrder,
            queryRunner
          );

          const discountOrderResponse = {
            ...orderUpdated,
          };

          await queryRunner.commitTransaction();
          return discountOrderResponse;
        }
      }
      if (discountOrderDto?.event_type === 'coupon') {
        // cancel discount order coupon

        const couponUsed = await this.customerCouponsService.getOrderCouponUsed(
          orderNo,
          customerCode,
          queryRunner
        );

        if (couponUsed) {
          const discountToOrder = '0.00';
          const orderUpdated = await this.updateDiscountToOrder(
            orderNo,
            parseFloat(discountToOrder),
            queryRunner
          );

          await this.customerCouponsService.clearCustomerCoupon(
            orderNo,
            customerCode,
            couponUsed.coupon_no,
            queryRunner
          );

          await this.customerScoresService.newCustomerScore(orderNo, customerCode, queryRunner);

          // remark = 'COUPON'
          await this.changeOrderRemark(orderNo, 'COUPON CANCEL', queryRunner);
          const response = await this.getOrder(orderNo, queryRunner);

          const discountOrderResponse = response;

          await queryRunner.commitTransaction();

          return discountOrderResponse;
        }

        const couponAvailable = await this.customerCouponsService.getCouponAvailable(
          discountOrderDto.coupon,
          order.cstcode,
          queryRunner
        );

        const canUseCoupon = !!couponAvailable;
        if (!canUseCoupon) {
          throw new ForbiddenException(`Coupon not correct`);
        }

        const canUseDiscountForBill = await this.customerCouponsService.canUseDiscountForBill(
          order.sono,
          queryRunner
        );
        if (!canUseDiscountForBill) {
          const configMinBuy = await this.customerCouponsService.getConfigMinBuy();
          const priceCondition = parseFloat(configMinBuy.toString()) || 150.0;
          throw new ForbiddenException(
            `Coupon not condition, current price ${order.soamount} < ${priceCondition}`
          );
        }

        const discountToOrder = couponAvailable.discount;
        const orderUpdated = await this.updateDiscountToOrder(
          orderNo,
          parseFloat(discountToOrder),
          queryRunner
        );

        // remark = 'COUPON'
        await this.changeOrderRemark(orderNo, 'COUPON', queryRunner);

        await this.customerCouponsService.useCustomerCoupon(
          order.sono,
          order.cstcode,
          discountOrderDto.coupon,
          queryRunner
        );

        await this.customerScoresService.newCustomerScore(orderNo, customerCode, queryRunner);

        const response = await this.getOrder(orderNo, queryRunner);

        const discountOrderResponse = response;

        await queryRunner.commitTransaction();

        return discountOrderResponse;
        // }
      }
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 403) {
        throw new ForbiddenException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('Something wrong');
    } finally {
      await queryRunner.release();
      this.logger.log('--> end process <-- Discout on order ' + orderNo);
    }
  }

  async updateDiscountToOrder(orderNo: string, discount: number, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const order = await queryBuilder.findOne(BlHeaderEntity, { sono: orderNo });

    const discountToOrder = discount;
    const totalDiscount = discountToOrder + parseFloat(order.sodisc_score);
    const afterDiscountToAmount = parseFloat(order.soamount) - totalDiscount;
    const taxAmount = this.vatService.calculateIncludeTax(afterDiscountToAmount);
    const productAmount = this.vatService.calculateAmountWithoutVat(afterDiscountToAmount);
    const netAmount = productAmount + taxAmount;

    order.sodisc_bill = NumberHelper.numberFormat2digit(discountToOrder) || '0.0';
    order.sodisc = NumberHelper.numberFormat2digit(totalDiscount) || '0.0';
    order.soafterdisc = NumberHelper.numberFormat2digit(afterDiscountToAmount) || '0.0';
    order.soprodamt = NumberHelper.numberFormat2digit(productAmount) || '0.0';
    order.sotax = NumberHelper.numberFormat2digit(taxAmount) || '0.0';
    order.sonetamt = NumberHelper.numberFormat2digit(netAmount) || '0.0';
    order.sodisc_coupon = '0.0';
    order.sodisc_bath = '0.0';
    order.sodisc_perc = '0.0';

    // เพิ่มส่วนลด
    const paramsToOrderUpdate: Partial<BlHeaderEntity> = { ...order };

    const orderUpdated = await queryBuilder.save(BlHeaderEntity, paramsToOrderUpdate);

    return orderUpdated;
  }

  async updateDiscountCouponToOrder(orderNo: string, discount: number, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const order = await queryBuilder.findOne(BlHeaderEntity, { sono: orderNo });

    const discountToOrder = discount || 0.0;
    const totalDiscount = discountToOrder + parseFloat(order.sodisc_score);
    const afterDiscountToAmount = parseFloat(order.soamount) - totalDiscount;
    const taxAmount = this.vatService.calculateIncludeTax(afterDiscountToAmount);
    const productAmount = this.vatService.calculateAmountWithoutVat(afterDiscountToAmount);
    const netAmount = productAmount + taxAmount;

    order.sodisc_bill = NumberHelper.numberFormat2digit(discountToOrder) || '0.0';
    order.sodisc_coupon = NumberHelper.numberFormat2digit(discountToOrder) || '0.0';
    order.sodisc = NumberHelper.numberFormat2digit(totalDiscount) || '0.0';
    order.soafterdisc = NumberHelper.numberFormat2digit(afterDiscountToAmount) || '0.0';
    order.soprodamt = NumberHelper.numberFormat2digit(productAmount) || '0.0';
    order.sotax = NumberHelper.numberFormat2digit(taxAmount) || '0.0';
    order.sonetamt = NumberHelper.numberFormat2digit(netAmount) || '0.0';

    // เพิ่มส่วนลด
    const paramsToOrderUpdate: Partial<BlHeaderEntity> = { ...order };

    const orderUpdated = await queryBuilder.save(BlHeaderEntity, paramsToOrderUpdate);

    return orderUpdated;
  }

  async updateDiscountPercentToOrder(orderNo: string, discount: number, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const order = await queryBuilder.findOne(BlHeaderEntity, { sono: orderNo });

    const discountToOrder = discount || 0.0;
    const totalDiscount = discountToOrder + parseFloat(order.sodisc_score);
    const afterDiscountToAmount = parseFloat(order.soamount) - totalDiscount;
    const taxAmount = this.vatService.calculateIncludeTax(afterDiscountToAmount);
    const productAmount = this.vatService.calculateAmountWithoutVat(afterDiscountToAmount);
    const netAmount = productAmount + taxAmount;

    order.sodisc_bill = NumberHelper.numberFormat2digit(discountToOrder) || '0.0';
    order.sodisc_perc = NumberHelper.numberFormat2digit(discountToOrder) || '0.0';
    order.sodisc = NumberHelper.numberFormat2digit(totalDiscount) || '0.0';
    order.soafterdisc = NumberHelper.numberFormat2digit(afterDiscountToAmount) || '0.0';
    order.soprodamt = NumberHelper.numberFormat2digit(productAmount) || '0.0';
    order.sotax = NumberHelper.numberFormat2digit(taxAmount) || '0.0';
    order.sonetamt = NumberHelper.numberFormat2digit(netAmount) || '0.0';

    // เพิ่มส่วนลด
    const paramsToOrderUpdate: Partial<BlHeaderEntity> = { ...order };

    const orderUpdated = await queryBuilder.save(BlHeaderEntity, paramsToOrderUpdate);

    return orderUpdated;
  }

  async updateDiscountBathToOrder(orderNo: string, discount: number, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const order = await queryBuilder.findOne(BlHeaderEntity, { sono: orderNo });

    const discountToOrder = discount || 0.0;
    const totalDiscount = discountToOrder + parseFloat(order.sodisc_score);
    const afterDiscountToAmount = parseFloat(order.soamount) - totalDiscount;
    const taxAmount = this.vatService.calculateIncludeTax(afterDiscountToAmount);
    const productAmount = this.vatService.calculateAmountWithoutVat(afterDiscountToAmount);
    const netAmount = productAmount + taxAmount;

    order.sodisc_bill = NumberHelper.numberFormat2digit(discountToOrder) || '0.0';
    order.sodisc_bath = NumberHelper.numberFormat2digit(discountToOrder) || '0.0';
    order.sodisc = NumberHelper.numberFormat2digit(totalDiscount) || '0.0';
    order.soafterdisc = NumberHelper.numberFormat2digit(afterDiscountToAmount) || '0.0';
    order.soprodamt = NumberHelper.numberFormat2digit(productAmount) || '0.0';
    order.sotax = NumberHelper.numberFormat2digit(taxAmount) || '0.0';
    order.sonetamt = NumberHelper.numberFormat2digit(netAmount) || '0.0';

    // เพิ่มส่วนลด
    const paramsToOrderUpdate: Partial<BlHeaderEntity> = { ...order };

    const orderUpdated = await queryBuilder.save(BlHeaderEntity, paramsToOrderUpdate);

    return orderUpdated;
  }

  async updateSummaryAmountToOrder(
    orderNo: string,
    amount: number | null | undefined,
    queryRunner?: QueryRunner
  ) {
    console.log(amount);
    // this.logger.log(`Summary Amount To Order ${orderNo} amount to ${amount}`);
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;

    // ใช้ SELECT FOR UPDATE เพื่อป้องกัน Deadlock
    if (queryRunner) {
      await queryRunner.manager.query(`SELECT * FROM bl_header WHERE sono = ? FOR UPDATE`, [
        orderNo,
      ]);
    }

    const order = await queryBuilder.findOne(BlHeaderEntity, { sono: orderNo });

    const [checkCustomer, canUseDiscountForBill] = await Promise.all([
      this.myposConnection.manager.findOne(CustomerEntity, {
        cstcode: order.cstcode,
      }),
      this.customerCouponsService.canUseDiscountForBill(order.sono, queryRunner),
    ]);

    const checkCustomerMember = (customerFromOrder: string, customerFromEntity: string) => {
      const guestCustomers = '0000' || '00000';
      return customerFromEntity === customerFromOrder && customerFromOrder !== guestCustomers;
    };
    const isCustomerMember = checkCustomerMember(order.cstcode, checkCustomer.cstcode);

    const checkAmount = (amount = 0) => {
      return amount;
    };
    const totalAmount = checkAmount(amount);
    const amountInt = Math.floor(totalAmount ?? 0);
    const amountDecimal = ((totalAmount ?? 0) - amountInt).toFixed(2);

    const discountBill = parseFloat(order.sodisc_bill) || 0.0;
    // discountBill += parseFloat(amountDecimal);
    const discountScore = (isCustomerMember && parseFloat(order.sodisc_score)) || 0.0;
    const totalDiscount = discountBill + discountScore + parseFloat(amountDecimal);
    const afterDiscountToAmount = totalAmount - totalDiscount;

    const taxAmount = this.vatService.calculateIncludeTax(afterDiscountToAmount);
    const productAmount = this.vatService.calculateAmountWithoutVat(afterDiscountToAmount);
    const netAmount = productAmount + taxAmount;

    const netAmountReceive = Math.floor(netAmount);
    const netAmountRemain = netAmount - netAmountReceive;
    if (isCustomerMember) {
      order.sodisc_score = NumberHelper.numberFormat2digit(discountScore) || '0.00';

      if (canUseDiscountForBill) {
        order.sodisc_bill =
          (discountBill > 0 && NumberHelper.numberFormat2digit(discountBill)) || '0.00';
      }
    }

    console.log(totalDiscount);
    order.sodisc =
      (totalDiscount && totalDiscount > 0 && NumberHelper.numberFormat2digitV2(totalDiscount)) ||
      '0.00';
    order.soamount = (totalAmount && NumberHelper.numberFormat2digit(totalAmount)) || '0.00';

    order.soafterdisc =
      (afterDiscountToAmount && NumberHelper.numberFormat2digit(afterDiscountToAmount)) || '0.00';
    order.soprodamt = (productAmount && NumberHelper.numberFormat2digit(productAmount)) || '0.00';
    order.sotax = (taxAmount && NumberHelper.numberFormat2digit(taxAmount)) || '0.00';
    order.sonetamt = (netAmount && NumberHelper.numberFormat2digit(netAmount)) || '0.00';
    order.sonetamt_receive =
      (netAmountReceive && NumberHelper.numberFormat2digit(netAmountReceive)) || '0.00';
    order.sonetamt_remain =
      (netAmountRemain && NumberHelper.numberFormat2digit(netAmountRemain)) || '0.00';

    // เพิ่มส่วนลด

    const paramsToOrderUpdate: Partial<BlHeaderEntity> = { ...order };
    const orderUpdated = await queryBuilder.save(BlHeaderEntity, paramsToOrderUpdate);

    return orderUpdated;
  }

  async updateSumItemsTotalPriceToOrder(
    orderNo: string,
    totalPrice: number,
    queryRunner?: QueryRunner
  ) {
    try {
      const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
      const result = await queryBuilder.update(
        BlHeaderEntity,
        { sono: orderNo },
        {
          sototpric: totalPrice.toString(),
        }
      );
      // await queryBuilder
      //   .createQueryBuilder()
      //   .update(BlHeaderEntity)
      //   .set({ sototpric: totalPrice.toString() })
      //   .where('sono = :sono', { sono: orderNo })
      //   .execute();
      // console.log(result);
    } catch (error) {
      console.log('error updateSumItemsTotalPriceToOrder');
      console.log(error);
    }
  }
  async updateSumItemsTotalDiscountToOrder(
    orderNo: string,
    totalDiscount: number,
    queryRunner: QueryRunner
  ) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    await queryBuilder.update(
      BlHeaderEntity,
      { sono: orderNo },
      {
        sototdisc: Math.abs(totalDiscount).toString(),
      }
    );
  }

  async updateLastScoreFromCustomerToOrder(
    orderNo: string,
    customerCode: string,
    queryRunner?: QueryRunner
  ) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;

    const customer = await queryBuilder.findOne(
      CustomerEntity,
      { cstcode: customerCode },
      { select: ['score_aval'] }
    );

    const customerScoreAvailable = customer?.score_aval || 0;

    // Update Score Available
    const lastScoreUpdateParams: Partial<BlHeaderEntity> = {
      score_blf: customerScoreAvailable,
    };

    await queryBuilder.update(BlHeaderEntity, { sono: orderNo }, lastScoreUpdateParams);
  }

  /**
      "sototsku": 0,  // จำนวน SKU
      "sototqty": 0, // จำนวน ชิ้น
      "sototcost": "0.00",  // ยอดต้นทุน
    */
  async updateTotalSummaryToOrder(orderNo: string, queryRunner?: QueryRunner) {
    const countSku = await this.countSku(orderNo, queryRunner);
    const countQty = await this.countQty(orderNo, queryRunner);
    const sumCost = await this.sumCost(orderNo, queryRunner);

    // this.logger.log(
    //   `Summary ${orderNo} countSku ${countSku} countQty ${countQty} sumCost ${sumCost} `
    // );
    // Update Score Available
    const totalUpdateParams: Partial<BlHeaderEntity> = {
      sototsku: countSku, // จำนวน SKU
      sototqty: countQty, // จำนวน ชิ้น
      sototcost: NumberHelper.numberFormat2digit(sumCost) || '0.00', // ยอดต้นทุน
    };

    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    await queryBuilder.update(BlHeaderEntity, { sono: orderNo }, totalUpdateParams);
  }

  async sumCost(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const sumCosts = await queryBuilder
      .createQueryBuilder(BlDetailEntity, 'item')
      .select(['item.socstunit', 'item.soqty'])
      .where({ sono: orderNo, solinetype: Not('C') })
      .getMany();
    const sumCost = sumCosts.reduce(
      (sum, item) => parseFloat(item.soqty) * parseFloat(item.socstunit) + sum,
      0.0
    );
    return sumCost;
  }

  async countQty(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const countQty = await queryBuilder
      .createQueryBuilder(BlDetailEntity, 'item')
      .select('SUM(item.soqty)', 'sum')
      .where({ sono: orderNo, solinetype: Not('C') })
      .getRawOne();
    return parseFloat(countQty?.sum) || 0.0; // จำนวน ชิ้น
  }

  async countSku(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const countSkus = await queryBuilder
      .createQueryBuilder(BlDetailEntity, 'item')
      .select('item.iprod', 'sku')
      .where({ sono: orderNo, solinetype: Not('C') })
      .groupBy('item.iprod')
      .getRawMany();
    return countSkus?.length || 0; // จำนวน SKU
  }

  async rebalanceCreditPromation(
    warehouseCode: string,
    lineType: string,
    discount: string,
    queryRunner: QueryRunner
  ) {
    this.logger.log(`Item discount promotion`);
    const promotionLineDiscount = await queryRunner.manager.findOne(ItemLineDiscountEntity, {
      where: {
        ldwhs: warehouseCode,
        ldgroup: lineType,
        ldstatus: 'O',
      },
    });

    if (!promotionLineDiscount) {
      return;
    }

    const creditLimit = promotionLineDiscount.ldcreditlimit + '';

    if (promotionLineDiscount?.ldcreditlimit < 1) {
      this.logger.log(`Item discount promotion credit balance ${creditLimit}`);
      throw new BadRequestException(`Credit limit less then 1`);
    }

    // limit credit use discount promotion

    const creditLimitBalance = parseFloat(creditLimit) - parseFloat(discount);
    const lineDiscountParams = {
      ldcreditlimit: creditLimitBalance,
    };
    this.logger.log(`Item discount promotion credit use balance ${creditLimitBalance}`);
    await queryRunner.manager.update(
      ItemLineDiscountEntity,
      { ldwhs: warehouseCode, ldgroup: lineType },
      lineDiscountParams
    );
  }

  async checkOrderCompleted(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const foundOrder = await queryBuilder.findOne(
      BlHeaderEntity,
      {
        sono: orderNo,
      },
      { select: ['blh_link'] }
    );
    if (foundOrder.blh_link === 'U') {
      throw new HttpException(
        'Order ' + orderNo + " is completed can't update",
        HttpStatus.FORBIDDEN
      );
    }
  }

  checkLimitQty(orderNo: string, saleQty: number) {
    const maxSaleQtyLimit = 30000;
    if (saleQty > maxSaleQtyLimit) {
      throw new HttpException(
        `Order ${orderNo} change sale qty over limit ${saleQty} > ${maxSaleQtyLimit}`,
        HttpStatus.FORBIDDEN
      );
    }
  }

  async checkOrderItemCompleted(orderNo: string, seqNo: string) {
    const foundOrderItem = await this.myposConnection.manager.findOne(
      BlDetailEntity,
      {
        sono: orderNo,
        soserlno: seqNo,
      },
      { select: ['bld_link'] }
    );
    if (foundOrderItem.bld_link === 'U') {
      throw new HttpException(
        'Order ' + orderNo + ' barcode ' + seqNo + " is completed can't update",
        HttpStatus.FORBIDDEN
      );
    }
  }

  calculateDiscountPercentToBath(amount: number, discountPercent: number) {
    if (discountPercent < 1.0) {
      throw Error('Discount Percent Below 1 %');
    }
    return Math.round(amount * (discountPercent / 100));
  }

  async cancelOrder(orderNo: string) {
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [foundOrder, foundOrderItems] = await Promise.all([
        queryRunner.manager.findOne(BlHeaderEntity, {
          where: { sono: orderNo },
        }),
        queryRunner.manager.find(BlDetailEntity, {
          where: { sono: orderNo },
        }),
      ]);

      if (!foundOrder) {
        throw new BadRequestException(`Update Order ${orderNo} is wrong`);
      }

      await this.checkOrderCompleted(orderNo);

      // cancel in order item
      await Promise.all(
        foundOrderItems.map(async (item) => {
          await this.cancelOrderItem(orderNo, item.soserlno, queryRunner);
        })
      );

      const updateParam: Partial<BlHeaderEntity> = {
        sostatus: 'C',
      };
      // Update Order

      await queryRunner.manager.update(BlHeaderEntity, { sono: orderNo }, updateParam);
      this.logger.log(`Cancel Order ${orderNo} completed`);

      // Reset line amount
      const initialLineAmount = '0.00';
      const nextTotalAmount = parseFloat(initialLineAmount);

      await this.updateSummaryAmountToOrder(orderNo, nextTotalAmount, queryRunner);

      const response = await queryRunner.manager.findOne(
        BlHeaderEntity,
        {
          sono: orderNo,
        },
        { relations: ['items'] }
      );

      await queryRunner.commitTransaction();
      return response;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (error?.status) {
        throw new HttpException(error.message, error.status);
      }
      throw new HttpException(error.message, HttpStatus.INTERNAL_SERVER_ERROR);
    } finally {
      queryRunner.release();
    }
  }
  async cancelOrderItem(orderNo: string, seqNo: string, queryRunner: QueryRunner) {
    const [foundOrder, foundOrderItem] = await Promise.all([
      queryRunner.manager.findOne(BlHeaderEntity, {
        where: { sono: orderNo },
      }),
      queryRunner.manager.findOne(BlDetailEntity, {
        where: { sono: orderNo, soserlno: seqNo },
      }),
    ]);

    if (!foundOrder) {
      throw new BadRequestException(`Update Order ${orderNo} is wrong`);
    }

    if (!foundOrderItem) {
      throw new BadRequestException(`Update Order item ${seqNo} is wrong`);
    }

    await this.checkOrderItemCompleted(orderNo, seqNo);

    const initDiscount = '0.00';
    const updateParam: Partial<BlDetailEntity> = {
      bldstatus: 'C',
      solinetype: 'C',
      socanceltime: DateHelper.getTime(),

      sopricdisc: NumberHelper.numberFormat2digit(parseFloat(initDiscount)),
      untconv: '1.00',
      soqty: '0.00',
      qty: '0.00',
      solineamt: '0.00',
    };
    // Update Order item

    await queryRunner.manager.update(
      BlDetailEntity,
      { sono: orderNo, iprod: foundOrderItem.iprod, soserlno: seqNo },
      updateParam
    );
    this.logger.log(`Cancel Order Item ${foundOrderItem.iprod}/${seqNo} completed`);

    // Reset line amount
    const initialLineAmount = '0.00';
    const newSoLineAmount = parseFloat(initialLineAmount);
    const oldTotalAmount = parseFloat(foundOrder.soamount) - parseFloat(foundOrderItem.solineamt);
    const nextTotalAmount = oldTotalAmount + newSoLineAmount;
    this.logger.debug(
      `Pre update newSoLineAmount ${newSoLineAmount} oldTotalAmount ${oldTotalAmount} oldSoline ${foundOrderItem.solineamt} nextTotalAmount ${nextTotalAmount}`
    );
    const orderUpdated = await this.updateSummaryAmountToOrder(
      orderNo,
      nextTotalAmount,
      queryRunner
    );

    return orderUpdated;
    // const response = await queryRunner.manager.findOne(BlDetailEntity, {
    //   sono: orderNo,
    //   iprod: foundOrderItem.iprod,
    //   soserlno: seqNo,
    // });

    // return response;
  }

  async reSequenceLineItemProcess(orderNo: string) {
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      await this.reSequenceLineItem(orderNo, queryRunner);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
    } finally {
      await queryRunner.release();
    }
  }

  async reSequenceLineItem(orderNo: string, queryRunner: QueryRunner) {
    this.logger.log(`re sequence line item ${orderNo}`);
    const [foundOrder, foundOrderItems] = await Promise.all([
      queryRunner.manager.findOne(BlHeaderEntity, {
        where: {
          sono: orderNo,
        },
        select: ['sono'],
      }),
      queryRunner.manager.find(BlDetailEntity, {
        where: {
          sono: orderNo,
        },
        select: ['sono', 'iprod', 'soserlno'],
      }),
    ]);

    if (!foundOrder || !foundOrderItems || foundOrderItems.length === 0) {
      throw new HttpException(`Order is wrong ${orderNo}`, HttpStatus.FORBIDDEN);
    }

    await Promise.all(
      foundOrderItems.map(async (item, index) => {
        const nextSeqNo = NumberHelper.numberFormatPrefix000(index + 1);
        const params: Partial<BlDetailEntity> = {
          soserlno: nextSeqNo,
        };

        await queryRunner.manager.update(
          BlDetailEntity,
          { sono: orderNo, iprod: item.iprod },
          params
        );
      })
    );
  }

  async updateOrderItemTypeSet(
    orderNo: string,
    seqNo: string,
    updateItem: Partial<BlDetailEntity>,
    queryRunner: QueryRunner
  ) {
    const seqNoToUpdates = [];

    const [foundOrder, foundOrderItem] = await Promise.all([
      queryRunner.manager.findOne(BlHeaderEntity, {
        where: { sono: orderNo },
      }),
      queryRunner.manager.findOne(BlDetailEntity, {
        where: { sono: orderNo, soserlno: seqNo },
      }),
    ]);

    const foundSets = await this.itemsService.getAllSetByPromotion(
      foundOrder.sotowhs,
      null,
      foundOrderItem.iprod
    );

    const sets = await this.itemsService.getAllSetByPromotion(
      foundSets[0]?.setwhs,
      foundSets[0].setid
    );

    // this.logger.log({ ...sets });
    let setIndex = 0;

    sets.forEach((s, _index) => {
      if (s.setprod === foundOrderItem.iprod) {
        setIndex = _index;
      }
    });

    const startOffset = -setIndex;
    this.logger.debug(`Start Point ${startOffset}`);
    const startSeqNo = foundOrderItem.soserlno;
    this.logger.debug(`Start Seq No ${startSeqNo}`);
    const indexSeqNo = parseInt(foundOrderItem.soserlno);
    this.logger.debug(`Index Seq No ${indexSeqNo}`);

    for (let i = startOffset; i < sets.length + startOffset; i++) {
      const nextSeqNo = NumberHelper.numberFormatPrefix000(indexSeqNo + i);
      this.logger.debug(`Next Seq ${nextSeqNo}`);
      seqNoToUpdates.push(nextSeqNo);
    }

    this.logger.log(`barcode ${foundOrderItem.iprod} index ${setIndex}`);
    const orderItemsToUpdate = await queryRunner.manager.find(BlDetailEntity, {
      where: { sono: orderNo, soserlno: In(seqNoToUpdates) },
    });

    const oldTotalAmountItem = orderItemsToUpdate.reduce(
      (totalAmount, item) => totalAmount + parseFloat(item.solineamt),
      0.0
    );

    const initialLineAmount = '0.00';
    let newSoLineAmount = parseFloat(initialLineAmount);

    const updateSets = orderItemsToUpdate.map(async (itemToUpdate, nextIndex) => {
      const fountSet = sets.find((s) => s.setprod === itemToUpdate.iprod);
      const unitConversionValue = updateItem?.untconv
        ? parseFloat(updateItem.untconv)
        : parseFloat(itemToUpdate.untconv);
      let saleQtyValue =
        (updateItem.soqty && fountSet.setqty * parseFloat(updateItem.soqty)) ||
        parseFloat(itemToUpdate.soqty);
      if (updateItem.solinetype === 'C') {
        saleQtyValue = 0.0;
      }

      const lineDiscountValue = 0.0;
      const priceToSale = fountSet.setprice;
      const costToSale = itemToUpdate.socstunit;
      const qty = saleQtyValue * unitConversionValue;

      const lineNetAmount = (priceToSale - lineDiscountValue) * qty;

      const updateParam: Partial<BlDetailEntity> = {
        solinetype: updateItem.solinetype,
        sopricunit: NumberHelper.numberFormat2digit(priceToSale),
        soqty: NumberHelper.numberFormat2digit(saleQtyValue) || '0.00',
        sopricdisc: NumberHelper.numberFormat2digit(parseFloat(updateItem.sopricdisc)) || '0.00',
        socstunit: NumberHelper.numberFormat2digit(parseFloat(costToSale)),
        untconv: NumberHelper.numberFormat2digit(unitConversionValue) || '1.00',
        qty: NumberHelper.numberFormat2digit(qty) || '0.00',
        solineamt: NumberHelper.numberFormat2digit(lineNetAmount) || '0.00',
      };

      if (updateParam.solinetype === 'C') {
        updateParam.bldstatus = 'C';
        updateParam.socanceltime = DateHelper.getTime();
        // updateParam.soqty = '0.00';
      }

      this.logger.log(`Update order ${orderNo}/${seqNo}`);

      await queryRunner.manager.update(
        BlDetailEntity,
        { sono: orderNo, soserlno: itemToUpdate.soserlno },
        updateParam
      );

      newSoLineAmount += parseFloat(updateParam.solineamt);

      this.logger.log(
        `Update Order Item ${foundOrderItem.iprod}/${itemToUpdate.soserlno} completed`
      );
    });

    await Promise.all(updateSets);

    const oldTotalAmount = parseFloat(foundOrder.soamount) - oldTotalAmountItem;
    const nextTotalAmount = oldTotalAmount + newSoLineAmount;
    this.logger.log(`Order ${orderNo} new SoLine Amount ${newSoLineAmount}`);
    this.logger.log(
      `Order ${orderNo} old Total Amount ${oldTotalAmount} next Total Amount ${nextTotalAmount}`
    );
    await this.updateSummaryAmountToOrder(orderNo, nextTotalAmount, queryRunner);
    await this.updateTotalSummaryToOrder(orderNo, queryRunner);

    const response = await queryRunner.manager.find(BlDetailEntity, {
      sono: orderNo,
      soserlno: In(seqNoToUpdates),
    });

    return response;
  }

  async changeOrderRemark(orderNo: string, remark: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;

    const updated = await queryBuilder
      .createQueryBuilder(BlHeaderEntity, 'order')
      .update({ soremark: remark })
      .where({ sono: orderNo })
      .execute();

    this.logger.log(
      `Order ${orderNo} changed rework ${remark} ${updated.affected > 0 ? 'Change' : ' Not Change'}`
    );
  }

  sumItemAmount(orderItem: Partial<BlDetailEntity>): number {
    const price = +orderItem.sopricunit || 0.0,
      saleQty = +orderItem.soqty || 0.0,
      discount = +orderItem.sopricdisc || 0.0;

    if (orderItem.solinetype === 'S') {
      return +NumberHelper.numberFormat2digit(Math.round((price - discount) * saleQty)) || 0.0;
    }
    // item price per unit
    return +NumberHelper.numberFormat2digit((price - discount) * saleQty) || 0.0;
  }

  sumItemQty(orderItem: Partial<BlDetailEntity>) {
    return +NumberHelper.numberFormat2digit(
      parseFloat(orderItem.soqty) * parseFloat(orderItem.untconv)
    );
  }

  sumItemTotalPrice(orderItem: Partial<BlDetailEntity>): number {
    return (
      +NumberHelper.numberFormat2digit(
        parseFloat(orderItem.soqty) * parseFloat(orderItem.sopricunit)
      ) || 0
    );
  }

  sumItemTotalDiscount(orderItem: Partial<BlDetailEntity>): number {
    return (
      +NumberHelper.numberFormat2digit(
        parseFloat(orderItem.soqty) * parseFloat(orderItem.sopricdisc)
      ) || 0
    );
  }

  sumItemsNetAmount(
    beforeItems: Partial<BlDetailEntity>[],
    nextItems: Partial<BlDetailEntity>[]
  ): number {
    const lastAmount = beforeItems.reduce((sum, d) => parseFloat(d.solineamt) + sum, 0.0);
    const newAmount = nextItems.reduce((sum, line) => {
      return sum + parseFloat(line.solineamt);
    }, 0.0);

    const seqs = nextItems.map((newItem) => newItem.soserlno);
    const oldAmount = beforeItems
      .filter((oldItem) => seqs.includes(oldItem?.soserlno))
      .reduce((sum, d) => parseFloat(d.solineamt) + sum, 0.0);
    const oldTotal = lastAmount - oldAmount;
    const nextAmount = oldTotal + newAmount;
    return nextAmount;
  }

  sumItemsTotalPrice(
    beforeItems: Partial<BlDetailEntity>[],
    nextItems: Partial<BlDetailEntity>[]
  ): number {
    const lastAmount = beforeItems.reduce((sum, d) => parseFloat(d.sopricamt) + sum, 0.0);
    const newAmount = nextItems.reduce((sum, line) => {
      return sum + parseFloat(line.sopricamt);
    }, 0.0);

    const seqs = nextItems.map((newItem) => newItem.soserlno);
    const oldAmount = beforeItems
      .filter((oldItem) => seqs.includes(oldItem?.soserlno))
      .reduce((sum, d) => parseFloat(d.sopricamt) + sum, 0.0);
    const oldTotal = lastAmount - oldAmount;
    const nextAmount = oldTotal + newAmount;
    return nextAmount;
  }

  sumItemsTotalDiscount(
    beforeItems: Partial<BlDetailEntity>[],
    nextItems: Partial<BlDetailEntity>[]
  ): number {
    const lastAmount = beforeItems.reduce((sum, d) => parseFloat(d.sodiscamt) + sum, 0.0);
    const newAmount = nextItems.reduce((sum, line) => {
      return sum + parseFloat(line.sodiscamt);
    }, 0.0);

    const seqs = nextItems.map((newItem) => newItem.soserlno);
    const oldAmount = beforeItems
      .filter((oldItem) => seqs.includes(oldItem?.soserlno))
      .reduce((sum, d) => parseFloat(d.sodiscamt) + sum, 0.0);
    const oldTotal = lastAmount - oldAmount;
    const nextAmount = oldTotal + newAmount;
    return nextAmount;
  }

  async changeBillOrder() {
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const orders = await queryRunner.manager.find(BlHeaderEntity, {
        where: {
          status: 'U',
          sodate: new Date('2025-10-06'),
        },
      });

      const orderNo = 'BL999-20251006-00001';
      await queryRunner.commitTransaction();
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
    } finally {
      await queryRunner.release();
      this.logger.log('--> end process <-- Discout on order ');
    }
  }

  async findIsCheckPrice(orderNo: string) {
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      // const order = await this.summaryOrderV2(orderNo);
      const [foundOrder, foundOrderItems] = await Promise.all([
        queryRunner.manager.findOne(BlHeaderEntity, {
          where: { sono: orderNo, blh_link: 'N' },
        }),
        queryRunner.manager.find(BlDetailEntity, {
          where: { sono: orderNo },
        }),
      ]);
      if (!foundOrder || !foundOrderItems || foundOrderItems.length < 1) {
        throw new HttpException(`Order: ${orderNo} not correct`, HttpStatus.BAD_REQUEST);
      }
      const itemsOnlyActive = await this.getItemsOnlyActive(orderNo, queryRunner);
      const itemsOnlyActiveToSumSoline = [...itemsOnlyActive];
      const nextTotalAmount = itemsOnlyActiveToSumSoline.reduce(
        (sum, d) => parseFloat(d.solineamt) + sum,
        0.0
      );
      const nextTotalItemPrice = itemsOnlyActiveToSumSoline.reduce(
        (sum, d) => parseFloat(d.sopricamt) + sum,
        0.0
      );
      const nextTotalItemDiscout = itemsOnlyActiveToSumSoline.reduce(
        (sum, d) => parseFloat(d.sodiscamt) + sum,
        0.0
      );

      await this.updateSumItemsTotalPriceToOrder(
        orderNo,
        Number(NumberHelper.numberFormat2digit(nextTotalItemPrice)),
        queryRunner
      );
      await this.updateSumItemsTotalDiscountToOrder(
        orderNo,
        Number(NumberHelper.numberFormat2digit(nextTotalItemDiscout)),
        queryRunner
      );
      await this.updateSummaryAmountToOrder(
        orderNo,
        Number(NumberHelper.numberFormat2digit(nextTotalAmount)),
        queryRunner
      );
      await this.updateTotalSummaryToOrder(orderNo, queryRunner);

      const responseSummaryOrder = await this.getOrderAndItems(orderNo, queryRunner);

      await queryRunner.commitTransaction();
      const branch = responseSummaryOrder.sotowhs;
      const price = responseSummaryOrder.sonetamt;
      const hasTypeF = await this.myposConnection.manager.findOne(BlDetailEntity, {
        where: { sono: orderNo, solinetype: 'F' },
      });
      if (hasTypeF) {
        return { status: 200, isCheckPrice: false, items: [] };
      }
      const result = await this.itemPremiumRateRepository
        .createQueryBuilder('ipr')
        .where('ipr.pwhs = :branch', { branch: branch })
        .andWhere(':price BETWEEN ipr.pfamt AND ipr.ptamt', { price: Number(price) })
        .getOne();
      if (!result) {
        return { status: 200, isCheckPrice: false, items: [] };
      } else {
        const items = await this.itemPremiumRepository
          .createQueryBuilder('ip')
          .select(['ip.pibarcode as barcode', 'ip.piqty as qty'])
          .where('ip.piwhs = :branch', { branch: branch })
          .andWhere('ip.piprono = :seq', { seq: result.seq })
          .getRawMany();
        const getNameItems = await Promise.all(
          items.map(async (item) => {
            const itemInfo = await this.itemsService.getItemByBarcode(item.barcode);
            return {
              ...item,
              name: itemInfo.item.idesc || '',
            };
          })
        );
        return { status: 200, isCheckPrice: true, items: getNameItems };
      }
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new Error('Failed to retrieve is check price: ' + error.message);
    } finally {
      await queryRunner.release();
    }
  }
  async updateSotypeBySono(orderNo: string, soType: string) {
    try {
      const findBillHeader = await this.blHeaderRepository.findOne({
        where: { sono: orderNo, sostatus: Not('U'), blh_link: Not('U') },
      });
      if (!findBillHeader) {
        throw new BadRequestException(`Order ${orderNo} not found or completed`);
      }
      findBillHeader.sotype = soType;
      await this.blHeaderRepository.save(findBillHeader);
      return { status: 200, message: 'Update soType completed' };
    } catch (error) {
      throw new Error('Failed to update status: ' + error.message);
    }
  }
}
