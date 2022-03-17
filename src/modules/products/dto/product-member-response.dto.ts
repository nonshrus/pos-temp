import { MemberPriceDto } from './member-price.dto';

export class ProductMemberResponseDto {
  parcode: string;
  barcode: string;
  product_name: string;
  price: string;
  cost: string;
  unit_code: string;
  brand_code: string;
  group_code: string;
  active: string;
  status: string;
  member_price: MemberPriceDto;
  unit: {
    unit_code: string;
    unit_name: string;
  };
  group: { group_code: string; group_name: string; type_code: string };
  brand: { brand_code: string; brand_name: string };
}
