export class ProductResponse {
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
  is_product_minimart: boolean;
  unit: ProductUnitResponse;
  group: ProductGroupResponse;
  brand: ProductBrandResponse;
  type: ProductTypeResponse;
}

export class ProductUnitResponse {
  unit_code: string;
  unit_name: string;
}

export class ProductGroupResponse {
  group_code: string;
  group_name: string;
  type_code: string;
}

export class ProductBrandResponse {
  brand_code: string;
  brand_name: string;
}

export class ProductTypeResponse {
  type_code: string;
  type_name: string;
}
