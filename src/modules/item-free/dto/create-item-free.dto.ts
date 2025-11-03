import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateItemFreeDto {
  @IsNotEmpty()
  @IsString()
  ifbwhs: string[];

  @IsOptional()
  @IsString()
  ifbstatus: string;

  @IsOptional()
  @IsNumber()
  ifbamount: number;

  @IsOptional()
  @IsString()
  ifbcreateby: string;

  @IsOptional()
  @IsString()
  ifbarcode: string[];
}
