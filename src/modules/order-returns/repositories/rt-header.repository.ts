import { EntityRepository, Repository } from 'typeorm';
import { RtHeaderEntity } from '../entities/rt-header.entity';

@EntityRepository(RtHeaderEntity)
export class RtHeaderRepository extends Repository<RtHeaderEntity> {}
