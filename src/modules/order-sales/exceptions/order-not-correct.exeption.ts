import { HttpException, HttpStatus } from '@nestjs/common';

export class OrderNotCorrectException extends HttpException {
  constructor(orderNo: string) {
    super(
      {
        message: `Order ${orderNo} Not Correct`,
        errorCode: `order_not_correct`,
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST
    );
  }
}
