import { EntityRepository, Repository } from 'typeorm';
import { Wholesale } from '../entities/whole-sale.entity';

@EntityRepository(Wholesale)
export class WholesaleRepository extends Repository<Wholesale> {}
