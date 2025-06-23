import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class GetExchangeLogDto {
  @IsString()
  @IsNotEmpty()
  warehouse_code: string;
  @IsString()
  @IsNotEmpty()
  date: string; // Format: YYYY-MM-DD
  @IsString()
  @IsNotEmpty()
  cashier_no: string;
}
