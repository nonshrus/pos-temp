import { EntityRepository, Repository } from 'typeorm';
import { RunningOnlineEntity } from '../entities/running-online.entity';

@EntityRepository(RunningOnlineEntity)
export class RunningOnlineRepository extends Repository<RunningOnlineEntity> {}
