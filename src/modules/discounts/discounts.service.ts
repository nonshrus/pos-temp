import { Injectable } from '@nestjs/common';
import { DateHelper } from 'src/helpers/date.helper';
import { Connection, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { CouponConfigEntity } from '../coupons/entities/coupon-config.entity';
import { DiscountBillPeriodEntity } from '../coupons/entities/discount-bill-period.entity';

@Injectable()
export class DiscountsService {
  constructor(private readonly myposConnection: Connection) {}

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
}
