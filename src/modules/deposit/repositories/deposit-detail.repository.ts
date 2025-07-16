import { EntityRepository, Repository } from 'typeorm';
import { DepositDetail } from '../entities/deposit-detail.entity';

@EntityRepository(DepositDetail)
export class DepositDetailRepository extends Repository<DepositDetail> {
  // Custom repository methods can be added here if needed
}
