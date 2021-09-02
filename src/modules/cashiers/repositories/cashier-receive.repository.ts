import { EntityRepository, Repository } from 'typeorm';
import { CashierReceiveEntity } from '../entities/cashier-receive.entity';

@EntityRepository(CashierReceiveEntity)
export class CashierReceiveRepository extends Repository<CashierReceiveEntity> {}
