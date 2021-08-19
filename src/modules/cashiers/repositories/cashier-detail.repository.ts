import { EntityRepository, Repository } from 'typeorm';
import { CashierDetailEntity } from '../entities/cashier-detail.entity';

@EntityRepository(CashierDetailEntity)
export class CashierDetailRepository extends Repository<CashierDetailEntity> {}
