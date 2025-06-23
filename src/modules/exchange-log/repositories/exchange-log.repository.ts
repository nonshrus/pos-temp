import { EntityRepository, Repository } from 'typeorm';
import { ExchangeLog } from '../entities/exchange-log.entity';

@EntityRepository(ExchangeLog)
export class ExchangeLogRepository extends Repository<ExchangeLog> {}
