import { EntityRepository, Repository } from 'typeorm';
import { CustomerReligionEntity } from '../entities/customer-religion.entity';

@EntityRepository(CustomerReligionEntity)
export class CustomerReligionRepository extends Repository<CustomerReligionEntity> {}
