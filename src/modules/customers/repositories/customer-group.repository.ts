import { EntityRepository, Repository } from 'typeorm';
import { CustomerGroupEntity } from '../entities/customer-group.entity';

@EntityRepository(CustomerGroupEntity)
export class CustomerGroupRepository extends Repository<CustomerGroupEntity> {}
