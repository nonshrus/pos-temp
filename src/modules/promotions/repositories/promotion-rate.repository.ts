import { EntityRepository, Repository } from 'typeorm';
import { PromotionRateEntity } from '../entities/promotion-rate.entity';

@EntityRepository(PromotionRateEntity)
export class PromotionRateRepository extends Repository<PromotionRateEntity> {}
