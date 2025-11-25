import { PremiumItemDto } from "./create-premiumitem.dto";

export class CreateItemPremiumDto {
  branch: string[];
  seq: string;
  items: PremiumItemDto[]
}
