import { EntityRepository, Repository } from 'typeorm';
import { CustomerGenderEntity } from '../entities/customer-gender.entity';

@EntityRepository(CustomerGenderEntity)
export class CustomerGenderRepository extends Repository<CustomerGenderEntity> {}
