import { EntityRepository, Repository } from 'typeorm';
import { CustomerTypeEntity } from '../entities/customer-type.entity';

@EntityRepository(CustomerTypeEntity)
export class CustomerTypeRepository extends Repository<CustomerTypeEntity> {}
