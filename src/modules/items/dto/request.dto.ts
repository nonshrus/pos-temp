export interface QueryAllItems {
  limit?: string;
  offset?: string;
  order?: string;
  page?: string;
  page_size?: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface QueryOneItem {}

export interface QuerySearchItem extends QueryAllItems {
  q?: string;
  barcode?: string;
  product_name?: string;
  barcode_or_name?: string;
}
