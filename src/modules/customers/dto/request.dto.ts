import { CustomerEntity } from '../entities/customer.entity';

export interface QueryAllCustomers {
  limit?: string;
  offset?: string;
}

export interface QueryAllCustomersBranches {
  limit?: string;
  offset?: string;
}

export class CreateCustomerDto extends CustomerEntity {}
