import { EntityRepository, Repository } from 'typeorm';
import { AmountEntity } from '../entities/amount.entity';

@EntityRepository(AmountEntity)
export class AmountRepository extends Repository<AmountEntity> {}
