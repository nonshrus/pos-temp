import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DateHelper } from '../../helpers/date.helper';
import { Connection, LessThanOrEqual, MoreThanOrEqual, QueryRunner, Repository } from 'typeorm';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { BlDetailEntity } from '../bills/entities/bl-detail.entity';
import { ConfigurationService } from '../configuration/configuration.service';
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
    private readonly configurationService: ConfigurationService
  ) {}

  async getConfigActive() {
    // 2022-07-02 = 2022-07-01
    return this.couponConfigRepository.findOne({
      begin_date: LessThanOrEqual(DateHelper.getDateFormat()),
      end_create_date: MoreThanOrEqual(DateHelper.getDateFormat()),
    });
  }

  async getConfigMinBuy() {
    const minBuy = await this.myposConnection.manager
      .createQueryBuilder<{ min_buy: string }>(CouponConfigEntity, 'cc')
      .select(['cc.min_buy'])
      .getOne();
    return parseFloat(minBuy?.min_buy) || 0.0;
  }
  async getDiscountRate(saleAmount: number) {
    const amountToCompare = Math.floor(saleAmount);
    const couponRate = await this.couponRateRepository.findOne({
      // TODO: parse to int and floor
      where: {
        from: LessThanOrEqual(amountToCompare),
        to: MoreThanOrEqual(amountToCompare),
        active: 'Y',
      },
    });
    if (!couponRate) return undefined;
    return couponRate;
  }

  async getCouponUsed(coupon: number, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const result = await queryBuilder
      .createQueryBuilder(CustomerCouponEntity, 'cus_coupon')
      .where({
        coupon_no: coupon,
        status: 'Y',
      })
      .getOne();
    return result;
  }

  async getCouponAvailable(coupon: string, customerCode: string, queryRunner?: QueryRunner) {
    const currentDate = DateHelper.getDateFormat();
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const result = await queryBuilder
      .createQueryBuilder(CustomerCouponEntity, 'cus_coupon')
      .where({
        coupon_no: coupon,
        customer_code: customerCode,
        status: 'N',
        begin_date: LessThanOrEqual(currentDate),
        expire_date: MoreThanOrEqual(currentDate),
      })
      .getOne();
    return result;
  }

  async getOrderCouponUsed(orderNo: string, customerCode: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const result = await queryBuilder
      .createQueryBuilder(CustomerCouponEntity, 'cus_coupon')
      .where({
        use_bill: orderNo,
        customer_code: customerCode,
      })
      .getOne();
    if (!result) return undefined;
    this.logger.log(`Order ${orderNo} used coupon ${result.coupon_no}`);
    return result;
  }

  async getOrderCouponIssued(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    return queryBuilder
      .createQueryBuilder(CustomerCouponEntity, 'cus_coupon')
      .where({
        issue_bill: orderNo,
      })
      .getOne();
  }

  async isOrderCouponUsed(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const couponCount = await queryBuilder
      .createQueryBuilder(CustomerCouponEntity, 'cus_coupon')
      .where({
        use_bill: orderNo,
      })
      .getCount();
    return couponCount > 0;
  }

  async getSaleAmountOrder(orderNo: string, queryRunner: QueryRunner) {
    const order = await queryRunner.manager
      .createQueryBuilder()
      .select('SUM(solineamt)', 'total')
      .from(BlDetailEntity, 'blDetail')
      .where('blDetail.sono = :orderNo', { orderNo: orderNo })
      .andWhere('blDetail.solinetype = :solinetype', { solinetype: 'N' })
      .getRawOne();

    const saleAmount = order.total || 0;
    // const saleAmount = order.solineamt;

    return saleAmount;
  }

  async newCustomerCoupon(orderNo: string, customerCode: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const saleAmount = await this.getSaleAmountOrder(orderNo, queryRunner);
    const [couponConfig, couponRate, isCustomerMember] = await Promise.all([
      this.getConfigActive(),
      // SELECT * FROM coupon WHERE  cpfamt <= '200.00' AND cptamt >= '200.00';
      this.getDiscountRate(parseFloat(saleAmount)),
      this.customersService.isCustomerMember(customerCode, queryRunner),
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
      `Order ${orderNo} can create new Coupon for ${customerCode} ${couponConfig.begin_date} - ${couponConfig.expire_date}`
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
    const coupon = queryBuilder.save(CustomerCouponEntity, createParams);

    return coupon;
  }

  async closeCustomerCoupon(orderNo: string, customerCode: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    // use coupon
    const [customerCoupon, isCustomerMember] = await Promise.all([
      queryBuilder.findOne(CustomerCouponEntity, {
        customer_code: customerCode,
        use_bill: orderNo,
        status: 'N',
      }),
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
    const coupon = await queryBuilder.save(CustomerCouponEntity, customerCoupon);

    return coupon;
  }

  async matchCouponOnOrder(orderNo: string, coupon: string, queryRunner: QueryRunner) {
    const match = await queryRunner.manager
      .createQueryBuilder(CustomerCouponEntity, 'cus_coupon')
      .where({
        coupon_no: coupon,
        status: 'N',
        use_bill: orderNo,
      })
      .getCount();

    this.logger.log(
      `Order ${orderNo} coupon ${coupon} ${match ? 'coupon used' : 'coupon not used'}`
    );
    return match > 0;
  }

  async useCustomerCoupon(
    orderNo: string,
    customerCode: string,
    coupon: string,
    queryRunner?: QueryRunner
  ) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    // use coupon
    const customerCoupon = await queryBuilder.findOne(CustomerCouponEntity, {
      customer_code: customerCode,
      coupon_no: coupon,
      status: 'N',
    });

    // close coupon
    customerCoupon.use_bill = orderNo;

    const couponResult = await queryBuilder.save(CustomerCouponEntity, customerCoupon);

    this.logger.log(`Order ${orderNo} bill use coupon: ${coupon}`);
    return couponResult;
  }

  async clearCustomerCoupon(
    orderNo: string,
    customerCode: string,
    coupon: string,
    queryRunner?: QueryRunner
  ) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    // use coupon
    const customerCoupon = await queryBuilder.findOne(CustomerCouponEntity, {
      use_bill: orderNo,
      coupon_no: coupon,
      customer_code: customerCode,
      status: 'N',
    });

    // close coupon
    customerCoupon.use_bill = '';

    const couponResult = await queryBuilder.save(CustomerCouponEntity, customerCoupon);

    this.logger.log(`Order ${orderNo} clear bill use coupon: ${coupon}`);
    return couponResult;
  }

  async canUseDiscountForBill(orderNo: string, queryRunner?: QueryRunner) {
    const configMinBuy = await this.getConfigMinBuy();
    const priceCondition = parseFloat(configMinBuy.toString()) || 150.0;
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const order = await queryBuilder
      .createQueryBuilder<{ soamount: string }>(BlHeaderEntity, 'order')
      .select(['order.soamount'])
      .where({ sono: orderNo })
      .getOne();

    const canUseDiscountForBill = parseFloat(order.soamount) >= priceCondition;
    // if (!canUseDiscountForBill) {
    //   this.logger.log(`Order ${orderNo} can't use discount for bill`);
    // } else {
    //   this.logger.log(`Order ${orderNo} can use discount for bill`);
    // }

    return canUseDiscountForBill;
  }

  async checkCouponMinBuy(orderNo: string, queryRunner?: QueryRunner) {
    return this.canUseDiscountForBill(orderNo, queryRunner);
  }

  async canCreateNewCoupon(order: BlHeaderEntity) {
    const hasDiscountBill = parseFloat(order.sodisc_bill) > 0;
    const hasDiscountScore = parseFloat(order.sodisc_score) > 0;
    const hasDiscount = parseFloat(order.sodisc) > 0;
    const couponConfig = await this.getConfigActive();

    if (!couponConfig) {
      // this.logger.warn(`Coupon can't create new coupon `);
      return false;
    }
    const canCreate = !hasDiscountBill;
    // if (!canCreate) {
    //   return false;
    // }

    const currentDateYYMMDD = new Date().toISOString().slice(2, 10).replace(/-/g, '');

    const isCreatedSameDate = await this.myposConnection.manager
      .getRepository(CustomerCouponEntity)
      .createQueryBuilder('customerCoupon')
      .where('customerCoupon.cstcode = :customerCode', { customerCode: order.cstcode })
      .andWhere('customerCoupon.billissue LIKE :datePattern', {
        datePattern: `%${currentDateYYMMDD}%`,
      })
      .getOne();

    if (isCreatedSameDate) {
      return false;
    }

    return canCreate;
  }
}
