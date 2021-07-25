import { EntityRepository, Repository } from 'typeorm';
import { CashierHeaderEntity } from '../entities/cashier-header.entity';

@EntityRepository(CashierHeaderEntity)
export class CashierHeaderRepository extends Repository<CashierHeaderEntity> {}
