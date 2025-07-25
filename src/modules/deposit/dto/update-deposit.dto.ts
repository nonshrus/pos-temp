import { PartialType } from '@nestjs/mapped-types';
import { CreateDepositDto } from './create-deposit.dto';

export class UpdateDepositDto {
  deposit_no: string;
  after_deposit_total: string;
  after_deposit_payment_method: string;
}
