import { EntityRepository, Repository } from 'typeorm';
import { PromotionEntity } from '../entities/promotion.entity';

@EntityRepository(PromotionEntity)
export class PromotionRepository extends Repository<PromotionEntity> {}
