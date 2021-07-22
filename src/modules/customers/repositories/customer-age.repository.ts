import { EntityRepository, Repository } from 'typeorm';
import { CustomerAgeEntity } from '../entities/customer-age.entity';

@EntityRepository(CustomerAgeEntity)
export class CustomerAgeRepository extends Repository<CustomerAgeEntity> {}
