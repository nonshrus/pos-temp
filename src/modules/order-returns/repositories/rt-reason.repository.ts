import { EntityRepository, Repository } from 'typeorm';
import { RtReasonEntity } from '../entities/rt-reason.entity';

@EntityRepository(RtReasonEntity)
export class RtReasonRepository extends Repository<RtReasonEntity> {}
