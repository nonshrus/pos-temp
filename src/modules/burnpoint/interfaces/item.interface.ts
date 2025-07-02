import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class Item {
  @IsString()
  @IsNotEmpty()
  barcode: string;
  @IsString()
  @IsNotEmpty()
  name: string;
  @IsString()
  @IsNotEmpty()
  uom: string;
  @IsString()
  @IsNotEmpty()
  price: string;
  @IsNumber()
  @IsNotEmpty()
  point: number;
}
