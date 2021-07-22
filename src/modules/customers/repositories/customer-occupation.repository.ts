import { EntityRepository, Repository } from 'typeorm';
import { CustomerOccupationEntity } from '../entities/customer-occupation.entity';

@EntityRepository(CustomerOccupationEntity)
export class CustomerOccupationRepository extends Repository<CustomerOccupationEntity> {}
