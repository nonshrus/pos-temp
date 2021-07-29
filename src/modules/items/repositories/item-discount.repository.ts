import { EntityRepository, Repository } from 'typeorm';
import { ItemDiscountEntity } from '../entities/item-discount.entity';

@EntityRepository(ItemDiscountEntity)
export class ItemDiscountRepository extends Repository<ItemDiscountEntity> {}
