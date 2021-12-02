import { IsNumberString, IsOptional } from 'class-validator';

export class GetAllGroupQueryDto {
  @IsOptional()
  @IsNumberString()
  offset?: number;

  @IsOptional()
  @IsNumberString()
  limit?: number;
}
