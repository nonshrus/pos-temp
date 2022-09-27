import { EntityRepository, Repository } from 'typeorm';
import { BlDetailHistoryEntity } from '../entities/bld-acc.entity';

@EntityRepository(BlDetailHistoryEntity)
export class OrderItemHistoryRepository extends Repository<BlDetailHistoryEntity> {}
