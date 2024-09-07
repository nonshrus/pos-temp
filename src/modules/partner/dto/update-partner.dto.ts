export class UpdateStatePartnerBranch {
  state: string;
}
export class UpdatePartnerDto {
  partn_code?: string;
  partn_type?: string;
  partn_group?: string;
  title_code?: string;
  partn_fname?: string;
  partn_lname?: string;
  partn_pname?: string;
  partn_addno?: string;
  partn_alley?: string;
  partn_street?: string;
  partn_moo?: string;
  tmbn_code?: string;
  ampr_code?: string;
  prvn_code?: string;
  partn_telno?: string;
  partn_taxid?: string;
  partn_bthd?: Date;
  partn_startdate?: Date;
  partn_cdlimit?: number;
  partn_debt_balance?: number;
  partn_cdterm?: number;
  score_aval?: number;
  owner_code?: string;
  partn_update?: Date;
  partn_active?: string;
  partner_invoice: InvoiceAddress;
  partner_ship: ShipAddress;
}

export class InvoiceAddress {
  // partn_id: bigint;
  partn_brn_type: string;
  partn_brn_id: string;
  partn_brn_name: string;
  partn_brn_addno: string;
  partn_brn_alley: string;
  partn_brn_street: string;
  partn_brn_moo: string;
  tmbn_code: string;
  ampr_code: string;
  prvn_code: string;
  partn_brn_telno: string;
  partn_brn_update: Date;
  partn_brn_active: string;
}
export class ShipAddress {
  // partn_id: bigint;
  partn_brn_type: string;
  partn_brn_id: string;
  partn_brn_name: string;
  partn_brn_addno: string;
  partn_brn_alley: string;
  partn_brn_street: string;
  partn_brn_moo: string;
  tmbn_code: string;
  ampr_code: string;
  prvn_code: string;
  partn_brn_telno: string;
  partn_brn_update: Date;
  partn_brn_active: string;
}
