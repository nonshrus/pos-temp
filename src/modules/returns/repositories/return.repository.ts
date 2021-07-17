import { EntityRepository, Repository } from 'typeorm';
import { ReturnEntity } from '../entities/return.entity';

@EntityRepository(ReturnEntity)
export class ReturnRepository extends Repository<ReturnEntity> {}
