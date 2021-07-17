import { EntityRepository, Repository } from 'typeorm';
import { CustomerBranchEntity } from '../entities/customer-branch.entity';

@EntityRepository(CustomerBranchEntity)
export class CustomerBranchRepository extends Repository<CustomerBranchEntity> {}
