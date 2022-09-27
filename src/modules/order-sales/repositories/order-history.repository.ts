import { EntityRepository, Repository } from 'typeorm';
import { BlHeaderHistoryEntity } from '../entities/blh-acc.entity';

@EntityRepository(BlHeaderHistoryEntity)
export class OrderHistoryRepository extends Repository<BlHeaderHistoryEntity> {}
