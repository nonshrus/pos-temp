import { Type } from 'class-transformer';
import { IsInt } from 'class-validator';

export class GetOneOrderReturnParam {
  @IsInt()
  @Type(() => Number)
  order_return_id: number;
}
