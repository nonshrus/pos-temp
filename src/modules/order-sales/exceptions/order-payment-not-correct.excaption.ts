import { HttpException, HttpStatus } from '@nestjs/common';

export class OrderPaymentNotCorrectException extends HttpException {
  constructor(orderNo: string, paymentAmount: string, BillAmount: string) {
    super(
      {
        message: `Order ${orderNo} payment value ${paymentAmount} < net value total ${BillAmount}`,
        errorCode: `order_payment_not_correct`,
        statusCode: HttpStatus.FORBIDDEN,
      },
      HttpStatus.FORBIDDEN
    );
  }
}
