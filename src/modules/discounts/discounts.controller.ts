import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Logger,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import { DiscountsService } from './discounts.service';
import { CreateDiscountOtpDto, FindDiscountOtpDto } from './dto/request.dto';

@Controller('discounts')
export class DiscountsController {
  private logger = new Logger(DiscountsController.name);
  constructor(private readonly discountsService: DiscountsService) {}

  @Get('/:event_type/:coupon_no')
  async getDiscountsEventType(
    @Param('event_type') eventType: string,
    @Param('coupon_no') couponNo: string
  ) {
    this.logger.log(`Event => ${eventType}`);
    if (eventType?.trim() === 'coupon') {
      if (couponNo) {
        const coupon = await this.discountsService.getCustomerCouponByNo(couponNo);
        if (!coupon) {
          throw new ForbiddenException(`${couponNo} Not found`);
        }
        return {
          data: coupon,
        };
      }
    }
  }

  @Get('/coupon/:coupon_no/customers/:customer_code')
  async getCouponWithCustomer(
    @Param('customer_code') customerCode: string,
    @Param('coupon_no') couponNo: string
  ) {
    this.logger.log(`Check coupon ${couponNo} on customer ${customerCode}`);
    const coupon = await this.discountsService.getCouponWithCustomer(couponNo, customerCode);
    if (!coupon)
      throw new NotFoundException(`Not found coupon ${couponNo} on customer ${customerCode}`);

    return {
      data: coupon,
    };
  }

  @Get('events')
  async discountsEvent() {
    const events = await this.discountsService.getDiscountEvent();
    return {
      data: events,
    };
  }

  @Post('/otp/create')
  async createDiscountOtp(@Body() createDiscountOtpDto: CreateDiscountOtpDto) {
    try {
      await this.discountsService.createDiscountOtp(createDiscountOtpDto);
      return {
        status: 200,
      };
    } catch (error) {
      return error;
    }
  }

  @Post('/otp/verify')
  async getDiscountOtpBySubmit(@Body() findDiscountOtpDto: FindDiscountOtpDto) {
    const discountOtp = await this.discountsService.findDiscountOtpBySubmit(findDiscountOtpDto);
    if (!discountOtp) {
      throw new NotFoundException(`OTP incorrect`);
    }
    return {
      status: 200,
    };
  }
}
