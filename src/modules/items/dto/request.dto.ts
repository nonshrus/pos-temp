export interface QueryAllItems {
  limit?: string;
  offset?: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface QueryOneItem {}

export interface QuerySearchItem {
  q?: string;
}
