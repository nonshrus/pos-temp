import { AfterLoad, EntityRepository, Repository } from 'typeorm';
import { BlDetailEntity } from '../entities/bl-detail.entity';

@EntityRepository(BlDetailEntity)
export class BlDetailRepository extends Repository<BlDetailEntity> {}
