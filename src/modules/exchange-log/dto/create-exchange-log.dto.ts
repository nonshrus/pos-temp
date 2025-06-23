import { IsEnum, IsNotEmpty, IsNumber, IsString } from 'class-validator';
import { ExchangeLogType } from '../entities/exchange-log.entity';

export class CreateExchangeLogDto {
  @IsNotEmpty()
  @IsString()
  warehouse: string;
  @IsNotEmpty()
  @IsString()
  date: string;
  @IsNotEmpty()
  @IsString()
  cashier_no: string;
  @IsNotEmpty()
  @IsNumber()
  amount: number;
  @IsNotEmpty()
  @IsString()
  user_id: string;
  @IsNotEmpty()
  @IsString()
  pick_by: string;
  @IsNotEmpty()
  @IsEnum(ExchangeLogType)
  type: ExchangeLogType; // "E" | "R"
}
