export class GetOneRunningQuery {
  warehouse_code?: string;
  pos_no?: string;
  running_type?: string;
}

export class GetOneRunningResponse {
  running_no: string;
  running_type: string;
  create_date: string;
  pos_no: string;
  warehouse_code: string;
}
