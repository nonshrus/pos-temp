import { BiDetailEntity } from '../../bills/entities/bi-detail.entity';
import { EntityRepository, Repository } from 'typeorm';

@EntityRepository(BiDetailEntity)
export class BiDetailRepository extends Repository<BiDetailEntity> {}
