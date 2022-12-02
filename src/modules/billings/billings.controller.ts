import { Controller, Get, Param, Query } from '@nestjs/common';
import { DateHelper } from 'src/helpers';
import { CustomerCouponsService } from '../customers/customer-coupons.service';
import { OrderSalesService } from '../order-sales/order-sales.service';
import { BillingsService } from './billings.service';

@Controller('billings')
export class BillingController {
  constructor(private billingsService: BillingsService) {}
  @Get('/history/:customer')
  async getHeaderByCustomer(@Param('customer') customer: string, @Query('date') date: string) {
    const dateFormat = new Date(date);
    const sevenDateformat = new Date(dateFormat.getTime() - 7 * 24 * 60 * 60 * 1000);
    const sevenDateBefore = DateHelper.getDateBC(sevenDateformat);
    const billHistory = await this.billingsService.getHistoryBillByCustomer(
      customer,
      date,
      sevenDateBefore
    );
    return {
      data: billHistory,
    };
  }
}
