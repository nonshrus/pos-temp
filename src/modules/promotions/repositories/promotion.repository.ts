import { EntityRepository, Repository } from 'typeorm';
import { PromotionEntity } from '../entities/promotion.entity';

@EntityRepository(PromotionEntity)
export class ItemBarcodeRepository extends Repository<PromotionEntity> {}
