import { BiDetailEntity } from 'src/modules/bills/entities/bi-detail.entity';
import { EntityRepository, Repository } from 'typeorm';

@EntityRepository(BiDetailEntity)
export class BiDetailRepository extends Repository<BiDetailEntity> {}
