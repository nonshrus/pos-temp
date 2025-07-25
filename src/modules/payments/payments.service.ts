import { BadRequestException, ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { NumberHelper } from '../../helpers/number.helper';
import { Connection, QueryRunner } from 'typeorm';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { PaymentOrderDto } from './dto';
import { GeneratePromptpayDto } from './dto/generate-promptpay.dto';
import { PromptpayService } from './services/promptpay.service';
import { ConfigService } from '@nestjs/config';
import { GeneratePromptpayBillRequest } from './dto/generate-promptpay-bill.request';
import { HttpService } from '@nestjs/axios';

@Injectable()
export class PaymentsService {
  private logger = new Logger(PaymentsService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly configService: ConfigService,
    private readonly promptpayService: PromptpayService,
    private readonly httpService: HttpService
  ) {
    this.httpService.axiosRef.defaults.baseURL = this.configService.get('POS_SERVICE_URL');
  }

  async payment(orderNo: string, paymentOrderDto: PaymentOrderDto, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const foundOrder = await queryBuilder.findOne(
      BlHeaderEntity,
      { sono: orderNo },
      {
        select: [
          'cstcode',
          'soamount',
          'sodisc_bill',
          'sodisc_score',
          'sodisc',
          'sonetamt',
          'sonetamt_credit',
          'sonetamt_transfer',
          'socashrec',
          'socashret',
        ],
      }
    );

    let {
      amount_credit,
      amount_transfer,
      cash_received,
      score_discount: fromExchangeScoreToBath,
    } = paymentOrderDto;
    const { sonetamt, socashret, socashrec, cstcode } = foundOrder;

    const payWithCredit = amount_credit || '0.00';
    const payWithTransfer = amount_transfer || '0.00';
    const payWithCashReceived = cash_received || '0.00';

    const ispayWithCashReceived = parseFloat(payWithCashReceived) > 0;
    const isTransfer = parseFloat(payWithTransfer) > 0;
    const isCashCredit = parseFloat(payWithCredit) > 0;
    // compare with table customer
    const isCustomerMember = cstcode !== '0000';
    // FIXME: not use
    // if (parseFloat(payWithTransfer) >= parseFloat(sonetamt) && ispayWithCashReceived) {
    //   throw new ForbiddenException(`Order ${orderNo} cash can't received `);
    // }
    if (!isCustomerMember) {
      fromExchangeScoreToBath = '0.00';
    }
    const amountTotal =
      parseFloat(payWithCredit) +
      parseFloat(payWithTransfer) +
      parseFloat(payWithCashReceived) +
      parseFloat(fromExchangeScoreToBath);
    const amountFromOrderFloor = Math.floor(parseFloat(sonetamt));
    const canPayment = amountTotal >= amountFromOrderFloor;

    if (!canPayment) {
      throw new ForbiddenException(
        `Order ${orderNo} cash can't payment amount ${amountTotal} < ${parseFloat(sonetamt)}`
      );
    }

    let amountCash = 0.0;

    if (ispayWithCashReceived) {
      amountCash =
        parseFloat(sonetamt) - parseFloat(payWithCredit) - parseFloat(payWithTransfer) || 0.0;
    }
    this.logger.log(
      `Payment Amount Credit ${payWithCredit} Transfer ${payWithTransfer} Cash ${amountCash} Score Bath ${fromExchangeScoreToBath}`
    );

    // cash received must more then or equal order net amount [sonetamt - payWithTransfer - payWithCredit]
    const amountCashFromOrderFloor = Math.floor(amountCash);
    const canPaymentpayWithCashReceived =
      parseFloat(payWithCashReceived) >= amountCashFromOrderFloor;
    if (!canPaymentpayWithCashReceived) {
      throw new ForbiddenException(
        `Order ${orderNo} cash received ${payWithCashReceived} < only cash total ${amountCash}`
      );
    }

    // only cash return
    const cashReturn: number = parseFloat(payWithCashReceived) - amountCash;
    this.logger.log(`Cash Received ${payWithCashReceived} Cash Return ${cashReturn}`);

    const paymentOrderParam: Partial<BlHeaderEntity> = {
      sonetamt_cash: NumberHelper.numberFormat2digit(amountCash) || '0.00',
      sonetamt_credit: NumberHelper.numberFormat2digit(parseFloat(payWithCredit)) || '0.00',
      sonetamt_transfer: NumberHelper.numberFormat2digit(parseFloat(payWithTransfer)) || '0.00',
      // sodisc_score: NumberHelper.numberFormat2digit(parseFloat(fromExchangeScoreToBath)) || '0.00',

      socashrec: NumberHelper.numberFormat2digit(parseFloat(payWithCashReceived)) || '0.00',
      socashret: NumberHelper.numberFormat2digit(cashReturn) || '0.00',
    };

    await queryRunner.manager.update(BlHeaderEntity, { sono: orderNo }, paymentOrderParam);
  }

  async isPaymentTransfer(orderNo: string, queryRunner?: QueryRunner) {
    const foundOrder = queryRunner
      ? await queryRunner.manager
          .createQueryBuilder<{ sonetamt_transfer: string }>(BlHeaderEntity, 'blh')
          .select(['blh.sonetamt_transfer'])
          .where({ sono: orderNo })
          .getOne()
      : await this.myposConnection.manager
          .createQueryBuilder<{ sonetamt_transfer: string }>(BlHeaderEntity, 'blh')
          .select(['blh.sonetamt_transfer'])
          .where({ sono: orderNo })
          .getOne();

    return parseFloat(foundOrder?.sonetamt_transfer) > 0;
  }

  // TODO: to remove
  generatePromptpay(generatePromptpayDto: GeneratePromptpayDto) {
    const { amount } = generatePromptpayDto;
    const promptpayAccountId = '0845556001726';
    const result = this.promptpayService.generateQrCode(promptpayAccountId, parseFloat(amount));
    return result;
  }

  async generateBillPayment(generatePromptpayBillRequest: GeneratePromptpayBillRequest) {
    const { amount, order_no } = generatePromptpayBillRequest;

    const account = this.configService.get('ACCOUNT_BILL_PAYMENT');
    if (!account) {
      throw new Error('Invalid Not Found Account for bill payment');
    }

    const orderData = await this.getSaleOrderByNo(order_no);

    if (!orderData) {
      throw new BadRequestException({
        statusCode: 400,
        message: `Invalid Order ${order_no}`,
      });
    }
    const customerNo = orderData.data.cstcode;
    const billerAccountId = account;
    const result = this.promptpayService.generateBillPaymentQrCode(
      billerAccountId,
      amount,
      order_no,
      customerNo
    );
    return result;
  }
  async generateBillPaymentWithNoOrder(amount: string, customerNo: string) {
    const account = this.configService.get('ACCOUNT_BILL_PAYMENT');
    if (!account) {
      throw new Error('Invalid Not Found Account for bill payment');
    }
    const billerAccountId = account;
    const result = this.promptpayService.generateBillPaymentQrCode(
      billerAccountId,
      amount,
      '0000000000', // case default
      customerNo
    );
    return result;
  }
  async getSaleOrderByNo(order_no: string) {
    // this.httpService.axiosRef.defaults.baseURL = '/';

    try {
      const response = await this.httpService.axiosRef.get(`/sales/orders/${order_no}`, {
        headers: {
          'x-trusted-source': 'internal-backend-service',
        },
      });
      // if (response.status !== 200) {
      //   console.error(response.data);
      // }
      return response.data;
    } catch (error) {
      console.error(error);
      return undefined;
    }
  }
}
