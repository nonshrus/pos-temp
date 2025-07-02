import { EntityRepository, Repository } from 'typeorm';
import { ExchangePointLog } from '../entities/exchange-point-log.entity';

@EntityRepository(ExchangePointLog)
export class ExchangePointLogRepository extends Repository<ExchangePointLog> {}
