import { EntityRepository, Repository } from 'typeorm';
import { CustomerTitleEntity } from '../entities/customer-title.entity';

@EntityRepository(CustomerTitleEntity)
export class CustomerTitleRepository extends Repository<CustomerTitleEntity> {}
