import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DateHelper } from 'src/helpers/date.helper';
import { Connection, LessThanOrEqual, MoreThanOrEqual, QueryRunner, Repository } from 'typeorm';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { CouponConfigEntity } from '../coupons/entities/coupon-config.entity';
import { CouponRateEntity } from '../coupons/entities/coupon-rate.entity';
import { CustomersService } from '../customers/customers.service';
import { CustomerCouponEntity } from '../customers/entities';

@Injectable()
export class CustomerCouponsService {
  private logger = new Logger(CustomerCouponsService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly customersService: CustomersService,
    @InjectRepository(CustomerCouponEntity)
    private readonly customerCouponRepository: Repository<CustomerCouponEntity>,
    @InjectRepository(CouponConfigEntity)
    private readonly couponConfigRepository: Repository<CouponConfigEntity>,
    @InjectRepository(CouponRateEntity)
    private readonly couponRateRepository: Repository<CouponRateEntity>,
  ) {}
  async getCountConfigActive() {
    return this.couponConfigRepository.findOne({
      end_create_date: MoreThanOrEqual(DateHelper.getDateFormat()),
    });
  }
  async getDiscountRate(saleAmount: number) {
    const couponRate = await this.couponRateRepository.findOne({
      where: {
        from: LessThanOrEqual(saleAmount),
        to: MoreThanOrEqual(saleAmount),
        active: 'Y',
      },
    });
    if (!couponRate) return undefined;
    return couponRate;
  }

  async getSaleAmountOrder(orderNo: string, queryRunner: QueryRunner) {
    const order = await queryRunner.manager.findOne(
      BlHeaderEntity,
      { sono: orderNo },
      { select: ['sonetamt'] },
    );
    const saleAmount = order.sonetamt;

    return saleAmount;
  }

  async newCustomerCoupon(orderNo: string, customerCode: string, queryRunner?: QueryRunner) {
    const saleAmount = await this.getSaleAmountOrder(orderNo, queryRunner);
    const [couponConfig, couponRate, isCustomerMember] = await Promise.all([
      this.getCountConfigActive(),
      // SELECT * FROM coupon WHERE  cpfamt <= '200.00' AND cptamt >= '200.00';
      this.getDiscountRate(parseFloat(saleAmount)),
      this.customersService.isCustomerMember(customerCode, queryRunner),
      ,
    ]);

    if (!isCustomerMember) return undefined;

    if (!couponConfig) {
      this.logger.warn(`Coupon Expire For Create`);
      return undefined;
    }
    if (!couponRate) {
      this.logger.warn(`Over rate For Create`);
      return undefined;
    }

    this.logger.log(
      `Order ${orderNo} can create new Coupon for ${customerCode} ${couponConfig.begin_date} - ${couponConfig.expire_date}`,
    );

    const couponNo = DateHelper.generateCoupon(couponRate.discount);

    const createParams: CustomerCouponEntity = {
      customer_code: customerCode,
      issue_bill: orderNo,
      begin_date: couponConfig.begin_date,
      expire_date: couponConfig.expire_date,
      discount: couponRate.discount.toString(),
      coupon_no: couponNo,
      status: 'N',
    };
    const coupon = queryRunner
      ? await queryRunner.manager.save(CustomerCouponEntity, createParams)
      : await this.customerCouponRepository.save(createParams);

    return coupon;
  }

  async closeCustomerCoupon(orderNo: string, customerCode: string, queryRunner?: QueryRunner) {
    // use coupon
    const [customerCoupon, isCustomerMember] = await Promise.all([
      queryRunner
        ? queryRunner.manager.findOne(
            CustomerCouponEntity,
            {
              customer_code: customerCode,
              use_bill: orderNo,
              status: 'N',
            },
            { select: ['status', 'customer_code', 'use_bill'] },
          )
        : this.myposConnection.manager.findOne(
            CustomerCouponEntity,
            {
              customer_code: customerCode,
              use_bill: orderNo,
              status: 'N',
            },
            { select: ['status', 'customer_code', 'use_bill'] },
          ),
      this.customersService.isCustomerMember(customerCode, queryRunner),
    ]);
    // close coupon
    if (!customerCoupon) {
      this.logger.log(`Order ${orderNo} Customer ${customerCode} not found coupon to close`);
      return undefined;
    }

    if (!isCustomerMember) return undefined;

    // change status "N" to "Y"
    customerCoupon.status = 'Y';

    this.logger.log(`Order ${orderNo} Customer ${customerCode} close coupon`);
    const coupon = queryRunner
      ? await queryRunner.manager.save(CustomerCouponEntity, customerCoupon)
      : await this.myposConnection.manager.save(CustomerCouponEntity, customerCoupon);
    return coupon;
  }
}
