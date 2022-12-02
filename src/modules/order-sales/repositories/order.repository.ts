import { BlHeaderEntity } from '../../bills/entities/bl-header.entity';
import { EntityRepository, Repository } from 'typeorm';

@EntityRepository(BlHeaderEntity)
export class OrderRepository extends Repository<BlHeaderEntity> {}
