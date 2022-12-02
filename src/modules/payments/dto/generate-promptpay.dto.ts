import { IsNotEmpty, IsNumberString } from 'class-validator';

export class GeneratePromptpayDto {
  @IsNotEmpty()
  @IsNumberString()
  amount: string;
}
