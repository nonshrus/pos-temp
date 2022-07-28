import { Injectable, Logger } from '@nestjs/common';
import { DateHelper } from '../../helpers/date.helper';
import { Connection, LessThanOrEqual, MoreThanOrEqual, QueryRunner } from 'typeorm';
import { CouponConfigEntity } from '../coupons/entities/coupon-config.entity';
import { DiscountBillPeriodEntity } from '../coupons/entities/discount-bill-period.entity';
import { CustomerCouponsService } from '../customers/customer-coupons.service';
import { CustomerCouponEntity } from '../customers/entities';

@Injectable()
export class DiscountsService {
  private logger = new Logger(DiscountsService.name);
  constructor(
    private readonly myposConnection: Connection,
    private readonly customerCouponsService: CustomerCouponsService,
  ) {}

  async getDiscountEvent() {
    const currentDate = DateHelper.getDateFormat();

    const [couponEvent, billPeriodEvent] = await Promise.all([
      this.myposConnection.manager.findOne(CouponConfigEntity, {
        begin_date: LessThanOrEqual(currentDate),
        expire_date: MoreThanOrEqual(currentDate),
      }),
      this.myposConnection.manager.findOne(DiscountBillPeriodEntity, {
        begin_date: LessThanOrEqual(currentDate),
        end_date: MoreThanOrEqual(currentDate),
      }),
    ]);

    const result = [];
    if (couponEvent) result.push(this.createModelDiscountEvent('coupon', couponEvent));
    if (billPeriodEvent) result.push(this.createModelDiscountEvent('bill_period', billPeriodEvent));
    return result;
  }

  createModelDiscountEvent(event_type: string, eventInfo: any) {
    return {
      event_type: event_type,
      code: eventInfo?.no || eventInfo?.code,
      begin_date: eventInfo?.begin_date,
      expire_date: eventInfo?.expire_date || eventInfo?.end_date,
      min_buy: eventInfo?.min_buy,
    };
  }

  async getCustomerCouponByNo(couponNo: string) {
    return this.myposConnection.manager.findOne(CustomerCouponEntity, {
      coupon_no: couponNo,
    });
  }

  async getCouponWithCustomer(couponNo: string, customerCode: string) {
    return this.myposConnection.manager.findOne(CustomerCouponEntity, {
      customer_code: customerCode,
      coupon_no: couponNo,
    });
  }

  addDiscount() {}

  clearDiscount() {}

  processDiscountCoupon() {}
  processDiscountManually() {}
  processDiscountBillPeroid() {}

  async activeEvent(
    eventType: string,
    data: { customerCode: string; value: string } | undefined,
    queryRunner: QueryRunner,
  ) {
    const currentDate = DateHelper.getDateFormat();

    switch (eventType) {
      case 'bill_peroid':
        const eventBillPeroid = await queryRunner.manager.findOne(DiscountBillPeriodEntity, {
          begin_date: LessThanOrEqual(currentDate),
          end_date: MoreThanOrEqual(currentDate),
        });
        if (!eventBillPeroid) return false;
        return true;
      case 'coupon':
        const couponAvailable = await this.customerCouponsService.getCouponAvailable(
          data?.value,
          data?.customerCode,
          queryRunner,
        );
        if (!couponAvailable) return false;
        return true;
      case 'manually':
        return true;
    }
  }
}
