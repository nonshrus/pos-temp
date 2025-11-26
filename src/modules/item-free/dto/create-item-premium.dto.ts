import { PremiumItemDto } from './create-premiumitem.dto';

export class CreateItemPremiumDto {
  branch: string[];
  seq: string;
  priceStart: number;
  priceEnd: number;
  items: PremiumItemDto[];
}
