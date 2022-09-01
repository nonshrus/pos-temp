import { EntityRepository, Repository } from 'typeorm';
import { BlHeaderEntity } from '../entities/bl-header.entity';

@EntityRepository(BlHeaderEntity)
export class BlHeaderRepository extends Repository<BlHeaderEntity> { }
