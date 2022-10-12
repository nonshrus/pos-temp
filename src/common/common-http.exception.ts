import { HttpException, HttpStatus } from '@nestjs/common';

export class CommonHttpException extends HttpException {
  constructor(private readonly error: any) {
    super(error.response, error?.status || HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
