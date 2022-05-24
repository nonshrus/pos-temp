import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { NumberHelper } from 'src/helpers/number.helper';
import { Connection, QueryRunner } from 'typeorm';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { PaymentOrderDto } from './dto';

@Injectable()
export class PaymentsService {
  private logger = new Logger(PaymentsService.name);

  constructor(private readonly myposConnection: Connection) {}

  async payment(orderNo: string, paymentOrderDto: PaymentOrderDto, queryRunner?: QueryRunner) {
    const foundOrder = queryRunner
      ? await queryRunner.manager.findOne(
          BlHeaderEntity,
          { sono: orderNo },
          {
            select: ['sonetamt', 'sonetamt_credit', 'sonetamt_transfer', 'socashrec', 'socashret'],
          },
        )
      : await this.myposConnection.manager.findOne(
          BlHeaderEntity,
          { sono: orderNo },
          {
            select: ['sonetamt', 'sonetamt_credit', 'sonetamt_transfer', 'socashrec', 'socashret'],
          },
        );
    const { amount_credit, amount_transfer, cash_received } = paymentOrderDto;
    const { sonetamt, socashret, socashrec } = foundOrder;

    const amountCredit = amount_credit || '0.00';
    const amountTransfer = amount_transfer || '0.00';
    const amountCash = parseFloat(sonetamt) - parseFloat(amountCredit) - parseFloat(amountTransfer);

    this.logger.log(
      `Payment Amount Credit ${amountCredit} Transfer ${amountTransfer} Cash ${amountCash}`,
    );

    const cashReceived = (cash_received && cash_received) || socashrec;

    // cash received must more then or equal order net amount [sonetamt - amountTransfer - amountCredit]
    const canPaymentCashReceived: boolean = parseFloat(cashReceived) >= amountCash;
    if (!canPaymentCashReceived) {
      throw new ForbiddenException(
        `Order ${orderNo} cash received ${cashReceived} < only cash total ${amountCash}`,
      );
    }

    // only cash return
    const cashReturn: number = parseFloat(cashReceived) - amountCash;
    this.logger.log(`Cash Received ${cashReceived} Cash Return ${cashReturn}`);

    const paymentOrderParam: Partial<BlHeaderEntity> = {
      sonetamt_cash: NumberHelper.numberFormat2digit(amountCash) || '0.00',
      sonetamt_credit: NumberHelper.numberFormat2digit(parseFloat(amountCredit)) || '0.00',
      sonetamt_transfer: NumberHelper.numberFormat2digit(parseFloat(amountTransfer)) || '0.00',

      socashrec: NumberHelper.numberFormat2digit(parseFloat(cashReceived)) || '0.00',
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
}
