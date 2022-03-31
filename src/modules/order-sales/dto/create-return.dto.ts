import { IsArray, IsNotEmpty, IsString } from 'class-validator';

export class CreateReturnDto {
  @IsNotEmpty()
  @IsString()
  pos_no: string;
  @IsNotEmpty()
  @IsString()
  warehouse_code: string;
  @IsNotEmpty()
  @IsString()
  username: string;
  @IsNotEmpty()
  @IsArray()
  items: string[];
}
