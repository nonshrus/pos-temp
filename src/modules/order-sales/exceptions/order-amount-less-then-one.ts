import { HttpException, HttpStatus } from '@nestjs/common';

export class OrderAmountLessThenOneException extends HttpException {
  constructor(orderNo: string) {
    super(
      {
        message: `Order: ${orderNo} is less than one`,
        errorCode: `order_not_correct`,
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST
    );
  }
}
