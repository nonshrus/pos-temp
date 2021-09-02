import { EntityRepository, Repository } from 'typeorm';
import { RtDetailEntity } from '../entities/rt-detail.entity';

@EntityRepository(RtDetailEntity)
export class RtDetailRepository extends Repository<RtDetailEntity> {}
