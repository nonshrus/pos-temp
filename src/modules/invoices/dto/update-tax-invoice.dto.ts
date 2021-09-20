import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateTaxInvoice {
  @IsNotEmpty()
  @IsString()
  biuname: string;

  @IsOptional()
  @IsInt()
  pos_no: number;

  @IsOptional()
  @IsString()
  bitype: string;

  @IsOptional()
  @IsString()
  cstcode: string;

  @IsOptional()
  @IsString()
  cstbcode: string;

  @IsOptional()
  @IsString()
  biremark: string;

  @IsOptional()
  @IsString()
  birectype: string;

  @IsOptional()
  @IsString()
  biamount: string;

  @IsOptional()
  @IsString()
  bidisc: string;

  @IsOptional()
  @IsString()
  biafterdisc: string;

  @IsOptional()
  @IsString()
  biprodamt: string;

  @IsOptional()
  @IsString()
  bitax: string;

  @IsOptional()
  @IsString()
  binetamt: string;

  @IsOptional()
  @IsString()
  bistatus: string;

  @IsOptional()
  @IsInt()
  bicdterm: number;

  @IsOptional()
  @IsString()
  biduedate: string;

  @IsOptional()
  @IsString()
  bitime: string;
}
