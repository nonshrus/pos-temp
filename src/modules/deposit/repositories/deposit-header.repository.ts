import { EntityRepository, Repository } from 'typeorm';
import { DepositHeader } from '../entities/deposit-header.entity';

@EntityRepository(DepositHeader)
export class DepositHeaderRepository extends Repository<DepositHeader> {
  // Custom repository methods can be added here if needed
}
