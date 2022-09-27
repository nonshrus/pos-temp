import { BlDetailEntity } from 'src/modules/bills/entities/bl-detail.entity';
import { EntityRepository, Repository } from 'typeorm';

@EntityRepository(BlDetailEntity)
export class OrderRepository extends Repository<BlDetailEntity> {}
