import { EntityRepository, Repository } from 'typeorm';
import { BiHeaderEntity } from 'src/modules/bills/entities/bi-header.entity';

@EntityRepository(BiHeaderEntity)
export class BiHeaderRepository extends Repository<BiHeaderEntity> {}
