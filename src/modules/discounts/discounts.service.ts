import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { DateHelper } from '../../helpers/date.helper';
import { Connection, LessThanOrEqual, MoreThanOrEqual, QueryRunner } from 'typeorm';
import { CouponConfigEntity } from '../coupons/entities/coupon-config.entity';
import { DiscountBillPeriodEntity } from '../coupons/entities/discount-bill-period.entity';
import { CustomerCouponsService } from '../customers/customer-coupons.service';
import { CustomerCouponEntity } from '../customers/entities';
import { DiscountOtpRepository } from './repositories/discount-otp.repository';
import { CreateDiscountOtpDto, FindDiscountOtpDto } from './dto/request.dto';
import { DiscountType } from './entities/discount-otp.entity';
import { NotifyService } from '../notify/notify.service';
import { getDateDDMMYYYYTZAsiaBangkok, getDateTimeTZAsiaBangkok } from 'src/utils/date';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
@Injectable()
export class DiscountsService {
  private logger = new Logger(DiscountsService.name);
  constructor(
    private readonly myposConnection: Connection,
    private readonly customerCouponsService: CustomerCouponsService,
    private discountOtpRepository: DiscountOtpRepository,
    private readonly notifyService: NotifyService,
    private readonly configService: ConfigService,
    private readonly httpService: HttpService
  ) {
    this.httpService.axiosRef.defaults.baseURL = this.configService.get('POS_SERVICE_URL');
  }

  async createDiscountOtp(data: CreateDiscountOtpDto) {
    try {
      let discountOtp;
      if (data.type === DiscountType.P && data.iprod) {
        discountOtp = await this.discountOtpRepository.findOne({
          blh: data.blh,
          type: data.type,
          blh_iprod: data.iprod,
        });
      } else {
        discountOtp = await this.discountOtpRepository.findOne({
          blh: data.blh,
          type: data.type,
        });
      }
      const dateNowTH = getDateDDMMYYYYTZAsiaBangkok();
      const discountTypeText =
        data.type === DiscountType.P ? 'ขออนุมัติส่วนลดพิเศษ (P) ' : 'ขออนุมัติส่วนลดท้ายบิล F5';

      const response = await this.httpService.axiosRef.get(`/warehouses/${data.warehouse_code}`, {
        headers: {
          'x-trusted-source': 'internal-backend-service',
        },
      });
      let branchName = 'ไม่พบชื่อสาขา';
      if (response.data) {
        branchName = response.data.data.wmdesc;
      }
      let discountPercent = 0;
      if (Number(data.price) > 0) {
        discountPercent = (Number(data.discount) / Number(data.price)) * 100;
      }
      let message = discountTypeText;
      message += '\nสาขา: ' + data.warehouse_code + ' ' + branchName;
      message += '\nวันที่: ' + dateNowTH;
      message += '\nบิลที่: ' + data.blh;
      message +=
        data.type === DiscountType.P ? '\nสินค้า: ' + data.iprod + ' ' + data.product_name : '';
      if (data.type === DiscountType.P) {
        message += '\nราคาต่อหน่วย: ' + data.price;
        message += '\nจำนวน: ' + data.qty;
        message += '\nราคารวม(ก่อนหักส่วนลด): ' + data.price_net;
        message += '\nส่วนลด(บาท)ต่อหน่วย: ' + data.discount;
        message += '\nส่วนลด(บาท)รวม: ' + Number(data.qty) * Number(data.discount);
      } else {
        message += '\nยอดสุทธิ(ก่อนหักส่วนลด): ' + data.price_net;
        message += '\nส่วนลด(บาท)รวม: ' + data.discount;
      }
      message += '\nส่วนลด(%): ' + discountPercent.toFixed(2);
      if (discountOtp) {
        message += '\nรหัส: ' + discountOtp.otp;
        await this.notifyService.sendToDiscountLine(message);
      } else {
        const randomOtp = Math.floor(Math.random() * 9000) + 1000;
        const time = getDateTimeTZAsiaBangkok();
        await this.discountOtpRepository.save({
          blh: data.blh,
          type: data.type,
          blh_iprod: data.iprod || null,
          discount_desc: data.type === DiscountType.P ? 'สินค้าลดราคาพิเศษ' : 'ส่วนลดท้ายบิล',
          warehouse_code: data.warehouse_code,
          cashier_no: data.cashier_no,
          otp: randomOtp.toString(),
          created_at: time,
        });
        message += '\nรหัส: ' + randomOtp;
        await this.notifyService.sendToDiscountLine(message);
      }
      return true;
    } catch (error) {
      console.log(error);
      throw new ForbiddenException(`Line Service Not found`);
    }
  }

  async findDiscountOtpBySubmit(data: FindDiscountOtpDto) {
    let discountOtp = {};
    if (data.type === DiscountType.P && data.iprod) {
      discountOtp = await this.discountOtpRepository.findOne({
        blh: data.blh,
        type: data.type,
        otp: data.otp,
        blh_iprod: data.iprod,
      });
    } else {
      discountOtp = await this.discountOtpRepository.findOne({
        blh: data.blh,
        type: data.type,
        otp: data.otp,
      });
    }
    if (discountOtp) {
      return true;
    } else {
      return false;
    }
  }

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
      // customer_code: customerCode,
      coupon_no: couponNo,
    });
  }

  async activeEvent(
    eventType: string,
    data: { customerCode: string; value: string } | undefined,
    queryRunner: QueryRunner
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
          queryRunner
        );
        if (!couponAvailable) return false;
        return true;
      case 'manually':
        return true;
    }
  }
}
