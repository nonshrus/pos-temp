import { IsOptional, IsString } from 'class-validator';

export class UpdateReturnItemDto {
  @IsOptional()
  @IsString()
  return_qty: string;
  @IsOptional()
  @IsString()
  reason_code: string;
}
