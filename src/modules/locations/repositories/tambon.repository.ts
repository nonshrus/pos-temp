import { EntityRepository, Repository } from 'typeorm';
import { TambonEntity } from '../entities/tambon.entity';

@EntityRepository(TambonEntity)
export class TambonRepository extends Repository<TambonEntity> {}
