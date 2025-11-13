import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DateHelper, NumberHelper } from '../../../helpers';
import { BlHeaderEntity } from '../../bills/entities/bl-header.entity';
import { CustomerCouponEntity, CustomerEntity } from '../../customers/entities';
import { Connection, Not, QueryRunner } from 'typeorm';
import { OrderRepository } from '../repositories/order.repository';
import { BlDetailEntity } from '../../bills/entities/bl-detail.entity';
import { VatService } from '../vat.service';
import { CustomerCouponsService } from '../../customers/customer-coupons.service';
import { CustomerScoresService } from '../../customers/customer-scores.service';
import { CustomersService } from '../../customers/customers.service';
import { OrderSalesHistoryService } from '../order-sales-history.service';
import { ItemEntity } from '../../items/entities/item.entity';
import { ItemBarcodeEntity } from '../../items/entities/item-barcode.entity';
import { PaymentOrderDto } from '../../payments/dto';
import { PaymentsService } from '../../payments/payments.service';
import { SaleCheckingService } from '../sale-checking.service';
import { PromptpayService } from '../../payments/services/promptpay.service';
import { OrderNotCorrectException } from '../exceptions/order-not-correct.exeption';
import { OrderPaymentNotCorrectException } from '../exceptions/order-payment-not-correct.excaption';
import { OrderAmountLessThenOneException } from '../exceptions/order-amount-less-then-one';
import { BillPaymentEntity } from '../entities/bill-payment.entity';
import { BillDeliveryEntity, MethodState } from '../entities/bill-delivery.entity';
import { ItemLineDiscountEntity } from 'src/modules/items/entities/item-line-discount.entity';
import { BillBuffetEntity } from '../entities/bill-buffet.entity';
import { WarehousesService } from 'src/modules/warehouses/warehouses.service';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly orderRepository: OrderRepository,
    private readonly vatService: VatService,
    private readonly customerCouponsService: CustomerCouponsService,
    private readonly customerScoresService: CustomerScoresService,
    private readonly customersService: CustomersService,
    private readonly orderSalesHistoryService: OrderSalesHistoryService,
    private readonly paymentsService: PaymentsService,
    private readonly saleCheckingService: SaleCheckingService,
    private readonly promptpayService: PromptpayService,
    private readonly warehousesService: WarehousesService
  ) {}

  // Command the order

  async paymentOrder(orderNo: string, paymentOrderDto: PaymentOrderDto) {
    this.logger.log('--> start process <-- Payment order ' + orderNo);

    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const foundOrder = await queryRunner.manager.findOne(BlHeaderEntity, {
        where: { sono: orderNo },
      });
      await this.isOrderExist(orderNo, foundOrder);
      await this.isOrderCompleted(foundOrder);
      await this.isOrderAmountLessThenOne(foundOrder);

      this.saleCheckingService.checkPaymentPayload(foundOrder, paymentOrderDto);

      const customerCode = foundOrder.cstcode;

      await this.customerScoresService.useScoreDiscount(
        orderNo,
        customerCode,
        paymentOrderDto.score_discount,
        queryRunner
      );

      // ? re-balance sonetamt before payment
      await this.updateSummaryAmountToOrder(orderNo, parseFloat(foundOrder.soamount), queryRunner);
      await this.paymentsService.payment(orderNo, paymentOrderDto, queryRunner);

      // ? re-balance sonetamt_transfer before new score
      await this.updateSummaryAmountToOrder(orderNo, parseFloat(foundOrder.soamount), queryRunner);
      await this.customerScoresService.newCustomerScore(orderNo, customerCode, queryRunner);

      // ? re-balance sonetamt before end process
      await this.updateSummaryAmountToOrder(orderNo, parseFloat(foundOrder.soamount), queryRunner);

      if (parseFloat(paymentOrderDto.amount_transfer) > 0) {
        await this.addBillPayment(foundOrder, paymentOrderDto, queryRunner);
      }
      if (paymentOrderDto?.is_delivery === true) {
        await this.addBillDelivery(foundOrder, paymentOrderDto, queryRunner);
      }
      await this.updateTotalSummaryToOrder(orderNo, queryRunner);
      const responsePaymentOrder = await this.getOrderAndItems(orderNo, queryRunner);

      await queryRunner.commitTransaction();

      return responsePaymentOrder;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();
      throw new HttpException(
        error?.response || error?.message || 'Something wrong',
        error?.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    } finally {
      await queryRunner.release();
      this.logger.log('--> end process <-- Payment order ' + orderNo);
    }
  }

  async completedOrder(orderNo: string) {
    this.logger.log(`Order: ${orderNo} --> start process <-- Completed order `);

    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      await queryRunner.manager.query(`SELECT * FROM bl_detail WHERE sono = ? FOR UPDATE`, [
        orderNo,
      ]);
      const [foundOrder, foundOrderDetail] = await Promise.all([
        queryRunner.manager.findOne(BlHeaderEntity, { where: { sono: orderNo } }),
        queryRunner.manager.find(BlDetailEntity, { where: { sono: orderNo } }),
      ]);

      // ValidationPipe
      await Promise.all([
        this.isOrderExist(orderNo, foundOrder),
        this.isOrderCompleted(foundOrder),
        this.isOrderAmountLessThenOne(foundOrder),
        this.isOrderPaymentCompleted(foundOrder),
      ]);

      const foundItemLineDiscount = await queryRunner.manager.find(ItemLineDiscountEntity, {
        where: { ldwhs: foundOrder.sotowhs },
      });

      for (const itemSale of foundOrderDetail) {
        const isMatch = foundItemLineDiscount.some((item) => itemSale.solinetype === item.ldgroup);

        if (isMatch) {
          const sopricdisc = parseFloat(itemSale.sopricdisc);
          await queryRunner.query(
            `UPDATE item_line_discount 
             SET ldamtused = ldamtused + ?, 
                 ldcreditlimit = GREATEST(ldcreditlimit - ?, 0) 
             WHERE ldwhs = ? AND ldgroup = ?`,
            [sopricdisc, sopricdisc, foundOrder.sotowhs, itemSale.solinetype]
          );
        }
        if (itemSale.solinetype === 'Q') {
          await this.summaryBillBuffet(foundOrder, itemSale, queryRunner);
        }
      }

      // Application should
      const customerCode = foundOrder.cstcode;
      // calculate tax to save
      await this.updateSummaryAmountToOrder(orderNo, parseFloat(foundOrder.soamount), queryRunner);
      // calculate sum total qty, cost, count item
      await this.updateTotalSummaryToOrder(orderNo, queryRunner);

      // step 3 : re-balance member score
      // re-balance member score
      await this.customerScoresService.rebalanceCustomerScore(orderNo, customerCode, queryRunner);

      await this.customerCouponsService.closeCustomerCoupon(orderNo, customerCode, queryRunner);

      // step 4: add score for member reference
      const memberExists = await this.customersService.getOneCustomer(customerCode, queryRunner);

      await this.customerScoresService.addScoreToRefMember(
        memberExists.cstcode,
        memberExists.ref_mem_code,
        queryRunner
      );

      // not have coupon used can create new coupon
      // const canCreateNewCounpon = await this.customerCouponsService.canCreateNewCoupon(foundOrder);
      const checkWarehouseUsedCoupon = await this.warehousesService.getOneWarehouse(
        foundOrder.sotowhs
      );
      // if (canCreateNewCounpon) {
      if (checkWarehouseUsedCoupon && checkWarehouseUsedCoupon.wmiscoupon === 'Y') {
        const newCostomerCoupon = await this.customerCouponsService.newCustomerCoupon(
          orderNo,
          customerCode,
          queryRunner
        );

        if (newCostomerCoupon) await this.changeOrderRemark(orderNo, 'COUPON', queryRunner);
        // }
      }
      const totalAmount = parseFloat(foundOrder.soamount);
      const amountInt = Math.floor(totalAmount ?? 0);
      const amountDecimal = ((totalAmount ?? 0) - amountInt).toFixed(2);
      const sodisc_bath = parseFloat(foundOrder.sodisc_bath || '0') + parseFloat(amountDecimal);
      const sodisc_bill = parseFloat(foundOrder.sodisc_bill || '0') + parseFloat(amountDecimal);
      // Order uplink U
      const updateOrderParam: Partial<BlHeaderEntity> = {
        sodisc_bath: sodisc_bath.toString(),
        sodisc_bill: sodisc_bill.toString(),
        sostatus: 'U',
        blh_link: 'U',
        soclosetime: DateHelper.getTime(),
        soduedate: DateHelper.getDateTimeFormat(),
      };
      await queryRunner.manager.update(BlHeaderEntity, { sono: orderNo }, updateOrderParam);
      // Order Item uplink U
      const updateOrderItemParam: Partial<BlDetailEntity> = {
        bld_link: 'U',
      };

      await queryRunner.manager.update(BlDetailEntity, { sono: orderNo }, updateOrderItemParam);

      // update biidelivery state
      const updateBillDeliveryParam: Partial<BillDeliveryEntity> = {
        status: 'Y',
        close_date: DateHelper.getDateTimeFormat(),
      };
      await queryRunner.manager.update(
        BillDeliveryEntity,
        { order_no: orderNo },
        updateBillDeliveryParam
      );

      const responseCompletedOrder = await this.getOrderAndItems(orderNo, queryRunner);

      await queryRunner.commitTransaction();

      return responseCompletedOrder;
    } catch (error) {
      this.logger.error(error);
      await queryRunner.rollbackTransaction();

      throw new HttpException(
        error?.response || error?.message || 'Something wrong',
        error?.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    } finally {
      await queryRunner.release();
      this.logger.log(`Order: ${orderNo} --> end process <-- Completed order `);
    }
  }

  async summaryBillBuffet(
    foundOrder: BlHeaderEntity,
    itemSale: BlDetailEntity,
    queryRunner: QueryRunner
  ) {
    try {
      const foundBuffetArr = await this.myposConnection.query(
        `
          SELECT
            ibh.hwmwhs AS warehouse,
            ibh.hseqno AS seq,
            ibh.hproname AS pro_name,
            ibh.hprounitpset AS total_sets
          FROM item_buff_detail as ibd
          JOIN item_buff_header as ibh on ibh.hseqno = ibd.bseqno
          WHERE ibd.bwmwhs = ? AND ibd.bbarcode = ?
        `,
        [foundOrder.sotowhs, itemSale.iprod]
      );

      const foundBuffet = foundBuffetArr[0];
      if (!foundBuffet) {
        throw new NotFoundException(
          `No buffet info found for warehouse ${foundOrder.sotowhs} and product ${itemSale.iprod}`
        );
      }

      const existBillBuffet = await queryRunner.manager.findOne(BillBuffetEntity, {
        where: {
          no: foundOrder.sono,
          warehouse: foundOrder.sotowhs,
          seq: foundBuffet.seq,
        },
      });
      if (existBillBuffet) {
        existBillBuffet.count = Number(existBillBuffet.count) + Number(itemSale.soqty);
        const countSets = existBillBuffet.count / existBillBuffet.total_sets;
        const existStepPrice = await this.myposConnection.query(
          `SELECT * FROM item_buff_header_step WHERE hswmwhs = ? AND hsseqno = ? AND ? BETWEEN hsfrqty AND hstoqty ORDER BY hsprice DESC LIMIT 1`,
          [foundOrder.sotowhs, foundBuffet.seq, countSets]
        );
        existBillBuffet.set_price = existStepPrice[0]?.hsprice || 0;
        existBillBuffet.price =
          parseFloat(String(existBillBuffet.price)) + parseFloat(String(itemSale.sopricamt));
        existBillBuffet.discount =
          parseFloat(String(existBillBuffet.discount)) +
          Math.abs(parseFloat(String(itemSale.sodiscamt)));
        await queryRunner.manager.save(BillBuffetEntity, existBillBuffet);
      } else {
        const existStepPrice = await this.myposConnection.query(
          `SELECT * FROM item_buff_header_step WHERE hswmwhs = ? AND hsseqno = ? ORDER BY hsprice DESC LIMIT 1`,
          [foundOrder.sotowhs, foundBuffet.seq]
        );
        // เพิ่มใหม่
        const billBuffet = new BillBuffetEntity();
        billBuffet.warehouse = foundOrder.sotowhs;
        billBuffet.no = foundOrder.sono;
        billBuffet.seq = foundBuffet.seq;
        billBuffet.pro_name = foundBuffet.pro_name;
        billBuffet.total_sets = foundBuffet.total_sets;
        billBuffet.set_price = existStepPrice[0]?.hsprice || 0;
        billBuffet.count = Number(itemSale.soqty);
        billBuffet.price = parseFloat(String(itemSale.sopricamt));
        billBuffet.state = 'Y';
        billBuffet.created_at = new Date();
        billBuffet.discount = Math.abs(parseFloat(String(itemSale.sodiscamt)));
        await queryRunner.manager.save(BillBuffetEntity, billBuffet);
      }
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException(
        `Error in summaryBillBuffet for order ${foundOrder.sono} and item ${itemSale.iprod}: ${error.message}`
      );
    }
  }

  async updateDiscount(warehouse: string, no: string, seq: string | number) {
    await this.myposConnection.query(
      `UPDATE bill_buffet SET discount = price - set_price WHERE warehouse = ? AND no = ? AND seq = ?`,
      [warehouse, no, seq]
    );
  }

  async updateSummaryAmountToOrder(
    orderNo: string,
    amount: number | null | undefined,
    queryRunner?: QueryRunner
  ) {
    this.logger.log(`Summary Amount To Order ${orderNo} amount to ${amount}`);
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const order = await queryBuilder.findOne(BlHeaderEntity, { sono: orderNo });

    const [checkCustomer, canUseDiscountForBill] = await Promise.all([
      this.myposConnection.manager.findOne(CustomerEntity, {
        cstcode: order.cstcode,
      }),
      this.customerCouponsService.canUseDiscountForBill(order.sono, queryRunner),
    ]);

    const checkCustomerMember = (customerFromOrder: string, customerFromEntity: string) => {
      const guestCustomer = '0000' || '00000';
      return customerFromEntity === customerFromOrder && customerFromOrder !== guestCustomer;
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

    order.sodisc =
      (totalDiscount && totalDiscount > 0 && NumberHelper.numberFormat2digit(totalDiscount)) ||
      '0.00';
    order.soamount = (totalAmount && NumberHelper.numberFormat2digit(totalAmount)) || '0.00';
    // order.sodisc_bath += parseFloat(amountDecimal);
    order.soafterdisc =
      (afterDiscountToAmount && NumberHelper.numberFormat2digit(afterDiscountToAmount)) || '0.00';
    order.soprodamt = (productAmount && NumberHelper.numberFormat2digitV2(productAmount)) || '0.00';
    order.sotax = (taxAmount && NumberHelper.numberFormat2digitV2(taxAmount)) || '0.00';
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

  // Query the order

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

  async getProduct(barcode: string) {
    return this.myposConnection.manager
      .createQueryBuilder(ItemEntity, 'item')
      .select(['iprod', 'untcode', 'ipunit3', 'iacst', 'idesc'])
      .leftJoin(ItemBarcodeEntity, 'item_barcode', 'item.iprod = item_barcode.parcode')
      .andWhere('item_barcode.barcode = :barcode', { barcode: barcode })
      .andWhere('item_barcode.baractive = :active', { active: 'Y' })
      .getRawOne();
  }

  async getOrderAndItems(orderNo: string, queryRunner?: QueryRunner) {
    const [order, items, buffet] = await Promise.all([
      this.getOrder(orderNo, queryRunner),
      this.getOrderItems(orderNo, queryRunner),
      queryRunner.manager.find(BillBuffetEntity, { where: { no: orderNo } }),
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
    // this.logger.log('Get order and items ' + orderNo);
    const coupon_member = couponMember;
    const customer_branch = customerBranch;
    return { ...order, buffet, customer, customer_branch, coupon_member, items: items };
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

  async getPromptpay(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const order = await queryBuilder.findOne(BlHeaderEntity, { where: { sono: orderNo } });
    if (!order) throw new OrderNotCorrectException(orderNo);
    const promptpayAccountId = '0845556001726';
    const amount = parseFloat(order.sonetamt);
    const result = this.promptpayService.generateQrCode(promptpayAccountId, amount);
    return result;
  }

  async isOrderCompleted(order: BlHeaderEntity) {
    const { sono: orderNo } = order;
    if (order.blh_link === 'U') {
      throw new HttpException(
        'Order ' + orderNo + " is completed can't update",
        HttpStatus.FORBIDDEN
      );
    }
  }

  async isOrderExist(orderNo: string, order: BlHeaderEntity) {
    if (!order) {
      throw new HttpException(`Order is wrong ${orderNo}`, HttpStatus.FORBIDDEN);
    }
  }

  async isOrderPaymentCompleted(order: Partial<BlHeaderEntity>) {
    const {
      sono: orderNo,
      sonetamt: netAmount,
      sonetamt_credit: paymentWithCredit,
      sonetamt_transfer: paymentWithTransfer,
      sonetamt_cash: paymentWithCash,
      sodisc_score: discountWithScore,
    } = order;

    const paymentValue =
      parseFloat(paymentWithCash) +
      parseFloat(paymentWithCredit) +
      parseFloat(paymentWithTransfer) +
      parseFloat(discountWithScore);

    const paymentValueNumber = parseFloat(NumberHelper.numberFormat2digit(paymentValue));
    const saleAmouneValueNumber = parseFloat(
      NumberHelper.numberFormat2digit(parseFloat(netAmount))
    );

    // real amount 466.60 but can next with math floor to 466.00
    const isPaymented = paymentValueNumber >= Math.floor(saleAmouneValueNumber);
    const blDetails = await this.myposConnection.manager.find(BlDetailEntity, {
      where: { sono: orderNo },
    });
    const checkDetailItem = blDetails.every((item) => item.solinetype === 'T');
    if (!isPaymented && !checkDetailItem) {
      throw new OrderPaymentNotCorrectException(
        orderNo,
        paymentValueNumber.toString(),
        saleAmouneValueNumber.toString()
      );
    }
  }

  async isOrderAmountLessThenOne(order: BlHeaderEntity) {
    const { sono: orderNo, sonetamt: netAmount } = order;
    const blDetails = await this.myposConnection.manager.find(BlDetailEntity, {
      where: { sono: orderNo },
    });
    const checkDetailItem = blDetails.every((item) => item.solinetype === 'T');
    if (parseFloat(netAmount) < 1 && !checkDetailItem) {
      throw new OrderAmountLessThenOneException(orderNo);
    }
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

  // Helper the order
  async updateLastScoreFromCustomerToOrder(
    orderNo: string,
    customerCode: string,
    queryRunner?: QueryRunner
  ) {
    const customer = queryRunner
      ? await queryRunner.manager.findOne(
          CustomerEntity,
          { cstcode: customerCode },
          { select: ['score_aval'] }
        )
      : await this.myposConnection.manager.findOne(
          CustomerEntity,
          { cstcode: customerCode },
          { select: ['score_aval'] }
        );

    const customerScoreAvailable = customer?.score_aval || 0;

    // Update Score Available
    const lastScoreUpdateParams: Partial<BlHeaderEntity> = {
      score_blf: customerScoreAvailable,
    };

    await queryRunner.manager.update(BlHeaderEntity, { sono: orderNo }, lastScoreUpdateParams);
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

    this.logger.log(
      `Summary ${orderNo} countSku ${countSku} countQty ${countQty} sumCost ${sumCost} `
    );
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
  async addBillPayment(
    foundOrder: BlHeaderEntity,
    paymentOrderDto: PaymentOrderDto,
    queryRunner?: QueryRunner
  ) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    // const currentDate = DateHelper.getDateTimeFormat(new Date());
    const foundBillPayment = await queryBuilder.findOne(BillPaymentEntity, {
      where: { order_no: foundOrder.sono },
    });
    if (foundBillPayment) {
      const dataUpdate: Partial<BillPaymentEntity> = {
        order_no: foundOrder.sono,
        ref1: foundOrder.sono.split('-').join(''),
        ref2: foundOrder.cstcode,
        ref3: null,
        payment_date: DateHelper.getDateTimeFormat(new Date()),
        amount: parseFloat(paymentOrderDto.amount_transfer),
        created_at: new Date(),
        updated_at: new Date(),
        so_warehouse: foundOrder.sotowhs,
      };
      await queryBuilder.update(BillPaymentEntity, { order_no: foundOrder.sono }, dataUpdate);
    } else {
      const dataToInsert: Partial<BillPaymentEntity> = {
        order_no: foundOrder.sono,
        ref1: foundOrder.sono.split('-').join(''),
        ref2: foundOrder.cstcode,
        ref3: null,
        payment_date: DateHelper.getDateTimeFormat(new Date()),
        amount: parseFloat(paymentOrderDto.amount_transfer),
        created_at: new Date(),
        updated_at: new Date(),
        so_warehouse: foundOrder.sotowhs,
      };

      await queryBuilder.insert(BillPaymentEntity, dataToInsert);
    }
  }

  async addBillDelivery(
    foundOrder: BlHeaderEntity,
    paymentOrderDto: PaymentOrderDto,
    queryRunner?: QueryRunner
  ) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    let net_amount = 0;
    let pay_amount = 0;
    let method: MethodState;
    if (
      parseInt(paymentOrderDto.cash_received) !== 0 &&
      parseInt(paymentOrderDto.amount_transfer) == 0
    ) {
      net_amount = +parseFloat(foundOrder.sonetamt).toFixed(2);
      pay_amount = +parseFloat(foundOrder.sonetamt).toFixed(2);
      method = MethodState.CASH;
    } else if (
      parseInt(paymentOrderDto.amount_transfer) !== 0 &&
      parseInt(paymentOrderDto.cash_received) !== 0
    ) {
      net_amount = +parseFloat(foundOrder.sonetamt).toFixed(2);
      pay_amount = +parseFloat(paymentOrderDto.amount_transfer).toFixed(2);
      method = MethodState.TRANSFER;
    } else if (
      parseInt(paymentOrderDto.cash_received) !== 0 &&
      parseInt(paymentOrderDto.amount_credit) !== 0
    ) {
      net_amount = +parseFloat(foundOrder.sonetamt).toFixed(2);
      pay_amount = +parseFloat(foundOrder.sonetamt).toFixed(2);
      method = MethodState.CASH;
    } else {
      net_amount = +parseFloat(foundOrder.sonetamt).toFixed(2);
      pay_amount = +parseFloat(paymentOrderDto.amount_transfer).toFixed(2);
      method = MethodState.TRANSFER;
    }
    const foundBillDelivery = await queryBuilder.findOne(BillDeliveryEntity, {
      where: { order_no: foundOrder.sono },
    });
    if (foundBillDelivery) {
      const dataUpdate: Partial<BillDeliveryEntity> = {
        order_no: foundOrder.sono,
        net_amount: net_amount,
        payment_method: method,
        payment_date: DateHelper.getDateTimeFormat(new Date()),
        close_date: null,
        pay_amount: pay_amount,
        status: 'N',
        so_warehouse: foundOrder.sotowhs,
      };
      await queryBuilder.update(BillDeliveryEntity, { order_no: foundOrder.sono }, dataUpdate);
    } else {
      const dataToInsert: Partial<BillDeliveryEntity> = {
        order_no: foundOrder.sono,
        net_amount: net_amount,
        payment_method: method,
        payment_date: DateHelper.getDateTimeFormat(new Date()),
        close_date: null,
        pay_amount: pay_amount,
        created_at: new Date(),
        updated_at: new Date(),
        status: 'N',
        so_warehouse: foundOrder.sotowhs,
      };
      await queryBuilder.insert(BillDeliveryEntity, dataToInsert);
    }
  }
}
