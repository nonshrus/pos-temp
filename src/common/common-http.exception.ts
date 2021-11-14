import { HttpException, HttpStatus } from '@nestjs/common';

export class CommonHttpException extends HttpException {
  constructor(private readonly error: any) {
    super(
      { status: error.status || HttpStatus.INTERNAL_SERVER_ERROR, message: error.message },
      error?.status || HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
