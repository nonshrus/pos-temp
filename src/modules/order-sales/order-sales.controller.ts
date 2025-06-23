import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { castStringBooleanToBoolean } from '../../helpers/cast-string-to-boolean.helper';
import { DateHelper } from '../../helpers/date.helper';
import { CustomerCouponsService } from '../customers/customer-coupons.service';
import { CreateTaxInvoiceV1Dto } from '../invoices/dto';
import { InvoicesService } from '../invoices/invoices.service';
import { PaymentOrderDto } from '../payments/dto';
import {
  UpdateSaleOrderDto,
  CreateSaleOrderDto,
  CreateSaleOrderItemDto,
  UpdateOrderItemDto,
  CreateReturnDto,
  DiscountOrderDto,
} from './dto';

import { OrderSalesService } from './order-sales.service';
import { OrdersItemsService } from './services/orders-items.service';
import { OrdersService } from './services/orders.service';
import { ConfigurationService } from '../configuration/configuration.service';
@Controller('sales/orders')
export class OrderSalesController {
  private readonly logger = new Logger(OrderSalesController.name);
  constructor(
    private readonly orderSaleService: OrderSalesService,
    private readonly invoicesService: InvoicesService,
    private readonly customerCouponsService: CustomerCouponsService,
    private readonly ordersItemsService: OrdersItemsService,
    private readonly ordersService: OrdersService,
    private readonly configurationService: ConfigurationService
  ) {}

  // @Get('/buffet')
  // async getBuffetOrder() {
  //   const mockSaleDetails = [
  //     {
  //       sono: 'SO20250621',
  //       iprod: '0800800047479',
  //       soserlno: '009',
  //       soqty: '1.00',
  //       sopricunit: '20.00',
  //       sopricdisc: '0.00',
  //       solineamt: '20.00',
  //       socstunit: '0.00',
  //       untcode: 'PCS',
  //       untconv: '1.00',
  //       qty: '1.00',
  //       soretflag: 'N',
  //       retqty: '0.00',
  //       solinetype: 'N',
  //       soinserttime: '09:00:00',
  //       socanceltime: '00:00:00',
  //       bldstatus: 'N',
  //       bld_link: 'N',
  //       sopricamt: '20.00',
  //       sodiscamt: '0.00',
  //     },
  //     {
  //       sono: 'SO20250621',
  //       iprod: '0800800047572',
  //       soserlno: '009',
  //       soqty: '5.00',
  //       sopricunit: '20.00',
  //       sopricdisc: '0.00',
  //       solineamt: '100',
  //       socstunit: '0.00',
  //       untcode: 'PCS',
  //       untconv: '1.00',
  //       qty: '5.00',
  //       soretflag: 'N',
  //       retqty: '0.00',
  //       solinetype: 'N',
  //       soinserttime: '09:00:00',
  //       socanceltime: '00:00:00',
  //       bldstatus: 'N',
  //       bld_link: 'N',
  //       sopricamt: '100.00',
  //       sodiscamt: '0.00',
  //     },
  //     {
  //       sono: 'SO20250621',
  //       iprod: '0800800047479',
  //       soserlno: '009',
  //       soqty: '10.00',
  //       sopricunit: '20.00',
  //       sopricdisc: '0.00',
  //       solineamt: '200.00',
  //       socstunit: '0.00',
  //       untcode: 'PCS',
  //       untconv: '1.00',
  //       qty: '10.00',
  //       soretflag: 'N',
  //       retqty: '0.00',
  //       solinetype: 'N',
  //       soinserttime: '09:01:00',
  //       socanceltime: '00:00:00',
  //       bldstatus: 'N',
  //       bld_link: 'N',
  //       sopricamt: '200.00',
  //       sodiscamt: '0.00',
  //     },
  //     {
  //       sono: 'SO20250621',
  //       iprod: '0800800047572',
  //       soserlno: '009',
  //       soqty: '2.00',
  //       sopricunit: '20.00',
  //       sopricdisc: '0.00',
  //       solineamt: '40.00',
  //       socstunit: '0.00',
  //       untcode: 'PCS',
  //       untconv: '1.00',
  //       qty: '2.00',
  //       soretflag: 'N',
  //       retqty: '0.00',
  //       solinetype: 'N',
  //       soinserttime: '09:01:00',
  //       socanceltime: '00:00:00',
  //       bldstatus: 'N',
  //       bld_link: 'N',
  //       sopricamt: '40.00',
  //       sodiscamt: '0.00',
  //     },
  //     {
  //       sono: 'SO20250621',
  //       iprod: '9551109461',
  //       soserlno: '009',
  //       soqty: '1.00',
  //       sopricunit: '20.00',
  //       sopricdisc: '0.00',
  //       solineamt: '20.00',
  //       socstunit: '0.00',
  //       untcode: 'PCS',
  //       untconv: '1.00',
  //       qty: '1.00',
  //       soretflag: 'N',
  //       retqty: '0.00',
  //       solinetype: 'N',
  //       soinserttime: '09:01:00',
  //       socanceltime: '00:00:00',
  //       bldstatus: 'N',
  //       bld_link: 'N',
  //       sopricamt: '20.00',
  //       sodiscamt: '0.00',
  //     },
  //     {
  //       sono: 'SO20250621',
  //       iprod: '9551109460',
  //       soserlno: '009',
  //       soqty: '1.00',
  //       sopricunit: '20.00',
  //       sopricdisc: '0.00',
  //       solineamt: '20.00',
  //       socstunit: '0.00',
  //       untcode: 'PCS',
  //       untconv: '1.00',
  //       qty: '1.00',
  //       soretflag: 'N',
  //       retqty: '0.00',
  //       solinetype: 'N',
  //       soinserttime: '09:02:00',
  //       socanceltime: '00:00:00',
  //       bldstatus: 'N',
  //       bld_link: 'N',
  //       sopricamt: '20.00',
  //       sodiscamt: '0.00',
  //     },
  //     {
  //       sono: 'SO20250621',
  //       iprod: '0800800047572',
  //       soserlno: '009',
  //       soqty: '4.00',
  //       sopricunit: '20.00',
  //       sopricdisc: '0.00',
  //       solineamt: '80.00',
  //       socstunit: '0.00',
  //       untcode: 'PCS',
  //       untconv: '1.00',
  //       qty: '4.00',
  //       soretflag: 'N',
  //       retqty: '0.00',
  //       solinetype: 'N',
  //       soinserttime: '09:03:00',
  //       socanceltime: '00:00:00',
  //       bldstatus: 'N',
  //       bld_link: 'N',
  //       sopricamt: '80.00',
  //       sodiscamt: '0.00',
  //     },
  //     {
  //       sono: 'SO20250621',
  //       iprod: '9551109461',
  //       soserlno: '009',
  //       soqty: '1.00',
  //       sopricunit: '20.00',
  //       sopricdisc: '0.00',
  //       solineamt: '20.00',
  //       socstunit: '0.00',
  //       untcode: 'PCS',
  //       untconv: '1.00',
  //       qty: '1.00',
  //       soretflag: 'N',
  //       retqty: '0.00',
  //       solinetype: 'N',
  //       soinserttime: '09:03:00',
  //       socanceltime: '00:00:00',
  //       bldstatus: 'N',
  //       bld_link: 'N',
  //       sopricamt: '20.00',
  //       sodiscamt: '0.00',
  //     },
  //     {
  //       sono: 'SO20250621',
  //       iprod: '9551109461',
  //       soserlno: '009',
  //       soqty: '1.00',
  //       sopricunit: '20.00',
  //       sopricdisc: '0.00',
  //       solineamt: '20.00',
  //       socstunit: '0.00',
  //       untcode: 'PCS',
  //       untconv: '1.00',
  //       qty: '1.00',
  //       soretflag: 'N',
  //       retqty: '0.00',
  //       solinetype: 'N',
  //       soinserttime: '09:03:00',
  //       socanceltime: '00:00:00',
  //       bldstatus: 'N',
  //       bld_link: 'N',
  //       sopricamt: '20.00',
  //       sodiscamt: '0.00',
  //     },
  //   ];
  //   return this.orderSaleService.combindItemBuffet(mockSaleDetails);
  // }

  @Get('/')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getAllOrder(@Query('page') page: number, @Query('pageSize') pageSize: number) {
    const _page = page || 1,
      _pageSize = pageSize || 10;

    this.logger.log(`Get list orders page ${_page} page size ${_pageSize}`);

    const [order, count] = await Promise.all([
      this.orderSaleService.getAllOrders(_page || 1, _pageSize || 10),
      this.orderSaleService.countAllOrders(),
    ]);

    const maxPage = Math.round(count / _pageSize) + 1;
    return {
      pagination: {
        page: _page,
        nextPage: (_page + 1 < maxPage && _page + 1) || _page,
        prevPage: (_page > 0 && _page - 1) || 1,
        pageSize: _pageSize,
        total: count,
      },
      data: order,
    };
  }

  @Get('/new')
  @UsePipes(new ValidationPipe({ transform: true }))
  async listOrderNew(
    @Query('page') page: number,
    @Query('pageSize') pageSize: number,
    @Query('username') username: string,
    @Query('warehouse_code') warehouseCode: string,
    @Query('pos_no') posNo: string,
    @Query('date') date: string
  ) {
    const _page = page || 1,
      _pageSize = pageSize || 10;

    const filters = {
      warehouse_code: warehouseCode,
      username: username,
      pos_no: posNo,
      date: date || DateHelper.getDateFormat(),
      status: 'N',
    };
    try {
      const [order, count] = await Promise.all([
        this.orderSaleService.getOrdersWithItemsPublic(_page || 1, _pageSize || 10, filters),
        this.orderSaleService.countAllOrders(filters),
      ]);

      const maxPage = Math.round(count / _pageSize) + 1;
      return {
        pagination: {
          page: _page,
          nextPage: (_page + 1 < maxPage && _page + 1) || _page,
          prevPage: (_page > 0 && _page - 1) || 1,
          pageSize: _pageSize,
          total: count,
        },
        data: order,
      };
    } catch (error) {
      if (error?.status) {
        throw new HttpException(error.message, error.status);
      }

      if (error?.code) {
        throw new HttpException(error.message, HttpStatus.INTERNAL_SERVER_ERROR);
      }

      throw new HttpException(error.message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Get('/:order_no/items')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getOrderItems(@Param('order_no') orderNo: string) {
    const foundOrder = await this.orderSaleService.getOrder(orderNo);
    if (!foundOrder) {
      throw new HttpException(`Not found order ${orderNo}`, HttpStatus.NOT_FOUND);
    }
    const items = await this.orderSaleService.getOrderItems(orderNo);
    return {
      data: items,
    };
  }

  // /**
  //  *
  //  * @param orderNo
  //  */
  // @Get('/:order_no/promptpay')
  // @UsePipes(new ValidationPipe({ transform: true }))
  // async getPromptpay(@Param('order_no') orderNo: string) {
  //   const qrcode = await this.ordersService.getPromptpay(orderNo);

  //   return {
  //     qrcode_string: qrcode,
  //   };
  // }

  // GET /sales/orders/:order_no/coupon/:status   -> :order_no เลขรายการ -> :status [used|issued]  (ใช้แล้ว|สร้างแล้ว)
  @Get('/:order_no/coupon/:status')
  async getOrderCoupon(@Param('order_no') orderNo: string, @Param('status') status: string) {
    const order = await this.orderSaleService.getOrder(orderNo);
    const customerCode = order?.cstcode || undefined;

    if (customerCode) {
      if (status === 'used') {
        const coupon = await this.customerCouponsService.getOrderCouponUsed(orderNo, customerCode);
        // if (!coupon) throw new NotFoundException(`Order ${orderNo} coupon status used not found`);
        return { data: coupon || null };
      }

      if (status === 'issued') {
        const coupon = await this.customerCouponsService.getOrderCouponIssued(orderNo);
        // if (!coupon) throw new NotFoundException(`Order ${orderNo} coupon status issued not found`);
        return { data: coupon || null };
      }
    }

    throw new NotFoundException(
      `Order ${orderNo} coupon status ${status} not found has status [used|issued]`
    );
  }

  @Get('/:member_code/coupon-checkout')
  async getCheckCanGiftCoupon(@Param('member_code') memberCode: string) {
    const canGiftCoupon = await this.orderSaleService.getCheckCanGiftCoupon(memberCode);
    return { data: { canGiftCoupon } };
  }

  @Get('/:order_no')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getOrder(@Param('order_no') orderNo: string, @Query() query: { for_return: string }) {
    const [foundOrder, foundConfig] = await Promise.all([
      this.orderSaleService.getOrder(orderNo),
      this.configurationService.getLastConfiguration(),
    ]);
    if (!foundOrder) {
      throw new HttpException(`Not found order ${orderNo}`, HttpStatus.NOT_FOUND);
    }
    if (!foundConfig) {
      throw new HttpException(`Not found Configuration`, HttpStatus.NOT_FOUND);
    }
    const { sodate: createDate } = foundOrder;
    const { for_return: forReturn } = query;
    const { item_return_day } = foundConfig;
    const canReturnItem =
      castStringBooleanToBoolean(forReturn) &&
      DateHelper.isDateOverDay(createDate, item_return_day);
    if (!!canReturnItem) {
      throw new HttpException(
        {
          statusCode: HttpStatus.FORBIDDEN,
          errorCode: 'over_date_return',
          message: `Order: [${orderNo}] over date for return item`,
        },
        HttpStatus.FORBIDDEN
      );
    }

    const customerCode = foundOrder.cstcode;

    const [order, orderCouponUsed] = await Promise.all([
      this.orderSaleService.getOrderAndItems(orderNo),
      this.customerCouponsService.getOrderCouponUsed(orderNo, customerCode),
    ]);

    const response = {
      data: { ...order, coupon_member_used: orderCouponUsed },
    };
    return response;
  }

  @Get('/:member_code/:barcode/')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getOrderByMember(
    @Param('member_code') memberCode: string,
    @Param('barcode') barcode: string
  ) {
    const foundConfig = await this.configurationService.getLastConfiguration();
    if (!foundConfig) {
      throw new HttpException(`Not found Configuration`, HttpStatus.NOT_FOUND);
    }
    const { item_return_day } = foundConfig;
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - item_return_day);
    const foundOrder = await this.orderSaleService.getOrderInDate(startDate, endDate, memberCode);
    if (!foundOrder) {
      throw new HttpException(`Not found order`, HttpStatus.NOT_FOUND);
    }
    const [order, orderCouponUsed] = await Promise.all([
      this.orderSaleService.getOrderAndItem(foundOrder.sono, barcode),
      this.customerCouponsService.getOrderCouponUsed(foundOrder.sono, memberCode),
    ]);
    const response = {
      data: { ...order, coupon_member_used: orderCouponUsed },
    };
    return response;
  }

  @Post('/')
  @UsePipes(new ValidationPipe({ transform: true }))
  async createOrder(@Body() createSaleOrderDto: CreateSaleOrderDto) {
    const item = await this.orderSaleService.createOrder(createSaleOrderDto);
    return {
      message: 'Create order successfully',
      status: 'success',
      data: item,
    };
  }

  @Post('/:order_no/items')
  @UsePipes(new ValidationPipe({ transform: true }))
  async createOrderItem(
    @Body() createSaleOrderItemDto: CreateSaleOrderItemDto,
    @Param('order_no') orderNo: string
  ) {
    const item = await this.ordersItemsService.addOrderItem(orderNo, createSaleOrderItemDto);
    // const item = await this.orderSaleService.createOrderItem(orderNo, createSaleOrderItemDto);
    return {
      message: 'Create item of sale order successfully',
      status: 'success',
      data: item,
    };
  }

  @Post('/:order_no/items/v1')
  @UsePipes(new ValidationPipe({ transform: true }))
  async createOrderItemV1(
    @Body() createSaleOrderItemDto: CreateSaleOrderItemDto,
    @Param('order_no') orderNo: string
  ) {
    const item = await this.ordersItemsService.addOrderItem(orderNo, createSaleOrderItemDto);
    return {
      message: 'Create item of sale order successfully',
      status: 'success',
      data: item,
    };
  }

  // TODO : next version createOrderItem to addOrderItem
  // @Post('/:order_no/items')
  // @UsePipes(new ValidationPipe({ transform: true }))
  // async addOrderItem(
  //   @Body() createSaleOrderItemDto: CreateSaleOrderItemDto,
  //   @Param('order_no') orderNo: string,
  // ) {
  //   const item = await this.orderSaleService.createOrderItem(orderNo, createSaleOrderItemDto);
  //   return {
  //     message: 'Create item of sale order successfully',
  //     data: item,
  //   };
  // }

  @Post('/:order_no/summary')
  @UsePipes(new ValidationPipe({ transform: true }))
  async summaryOrder(@Param('order_no') orderNo: string) {
    const order = await this.orderSaleService.summaryOrderV2(orderNo);

    return {
      message: 'Summary order completed',
      status: 'success',
      data: order,
    };
  }

  @Post('/:order_no/summary/v2')
  @UsePipes(new ValidationPipe({ transform: true }))
  async summaryOrderV2(@Param('order_no') orderNo: string) {
    const order = await this.orderSaleService.summaryOrderV2(orderNo);

    return {
      message: 'Summary order completed',
      status: 'success',
      data: order,
    };
  }

  // @Post('/:order_no/pre_payments')
  // @UsePipes(new ValidationPipe({ transform: true }))
  // async prePaymentOrder(
  //   @Param('order_no') orderNo: string,
  //   @Body() paymentOrderDto: PaymentOrderDto
  // ) {
  //   const order = await this.ordersService.paymentOrder(orderNo, paymentOrderDto);

  //   return {
  //     message: 'Pre payment order completed',
  //     data: order,
  //   };
  // }

  @Post('/:order_no/payments')
  @UsePipes(new ValidationPipe({ transform: true }))
  async paymentOrder(@Param('order_no') orderNo: string, @Body() paymentOrderDto: PaymentOrderDto) {
    const order = await this.ordersService.paymentOrder(orderNo, paymentOrderDto);
    return {
      message: 'Payment order completed',
      status: 'success',
      data: order,
    };
  }

  @Post('/:order_no/completed')
  @UsePipes(new ValidationPipe({ transform: true }))
  async completedOrder(@Param('order_no') orderNo: string) {
    const order = await this.ordersService.completedOrder(orderNo);

    return {
      message: 'Complete order completed',
      status: 'success',
      data: order,
    };
  }

  @Post('/:order_no/returns')
  @UsePipes(new ValidationPipe({ transform: true }))
  async returnOrder(@Param('order_no') orderNo: string, @Body() createReturnDto: CreateReturnDto) {
    this.logger.log(`--> Start Process return on ${orderNo}`);
    const order = await this.orderSaleService.returnOrder(orderNo, createReturnDto);

    return {
      message: 'create new return order successfully',
      status: 'success',
      data: order,
    };
  }

  /**
   *
   * @param orderNo
   * @param discountOrderDto
   */
  @Post('/:order_no/discount')
  @UsePipes(new ValidationPipe({ transform: true }))
  async discountOrder(
    @Param('order_no') orderNo: string,
    @Body() discountOrderDto: DiscountOrderDto
  ) {
    const order = await this.orderSaleService.discountOrder(orderNo, discountOrderDto);

    return {
      message: 'Discount order completed',
      status: 'success',
      data: order,
    };
  }

  /**
   *
   * @param orderNo
   * @param createTaxInvoiceDto
   */
  @Post('/:order_no/tax')
  @UsePipes(new ValidationPipe({ transform: true }))
  async createTaxOrder(
    @Param('order_no') orderNo: string,
    @Body() createTaxInvoiceDto: CreateTaxInvoiceV1Dto
  ) {
    const order = await this.invoicesService.createTaxInvoice(orderNo, createTaxInvoiceDto);

    return {
      message: 'Tax invoice created successfully',
      status: 'success',
      data: order,
    };
  }

  /**
   *
   * @param orderNo
   */
  @Post('/:order_no/cancel')
  @UsePipes(new ValidationPipe({ transform: true }))
  async cancelOrder(@Param('order_no') orderNo: string) {
    const order = await this.orderSaleService.cancelOrder(orderNo);

    return {
      message: 'Cancel order successfully',
      status: 'success',
      data: order,
    };
  }

  @Patch('/:order_no')
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateOrder(@Param('order_no') orderNo: string, @Body() updateBody: UpdateSaleOrderDto) {
    if (!Object.keys(updateBody).length) {
      throw new HttpException('Not found field To update ' + orderNo, HttpStatus.BAD_REQUEST);
    }

    await this.orderSaleService.updateOrder(orderNo, updateBody);

    const order = await this.orderSaleService.getOrderAndItems(orderNo);

    return {
      message: 'Update successfully',
      status: 'success',
      data: order,
    };
  }

  @Patch('/:order_no/items/:seq_no')
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateOrderItem(
    @Param('order_no') orderNo: string,
    @Param('seq_no') seqNo: string,
    @Body() updateBody: UpdateOrderItemDto
  ) {
    if (!Object.keys(updateBody).length) {
      throw new HttpException(
        'Not found field To update ' + orderNo + ' item  Seq no ' + seqNo,
        HttpStatus.BAD_REQUEST
      );
    }

    // Update item
    const item = await this.ordersItemsService.updateOrderItem(orderNo, seqNo, updateBody);
    // const item = await this.orderSaleService.updateOrderItem(orderNo, seqNo, updateBody);

    return {
      message: 'Update successfully',
      status: 'success',
      data: item,
    };
  }
}
