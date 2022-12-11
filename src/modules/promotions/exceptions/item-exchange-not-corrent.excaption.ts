import { HttpException, HttpStatus } from '@nestjs/common';

export class ItemExchangeNotCorrectException extends HttpException {
  constructor(sku: string) {
    super(
      {
        message: `SKU: ${sku} not correct in item exchange`,
        errorCode: `item_not_correct`,
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST
    );
  }
}
