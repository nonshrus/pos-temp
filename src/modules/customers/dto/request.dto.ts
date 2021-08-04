import { CustomerBranchEntity } from '../entities/customer-branch.entity';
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

export class CreateCustomerBranchDto extends CustomerBranchEntity {}
