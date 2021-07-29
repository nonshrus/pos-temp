import { EntityRepository, Repository } from 'typeorm';
import { PromotionDateEntity } from '../entities/promotion-date.entity';

@EntityRepository(PromotionDateEntity)
export class PromotionDateRepository extends Repository<PromotionDateEntity> {}
