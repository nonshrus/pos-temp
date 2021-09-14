import { EntityRepository, Repository } from 'typeorm';
import { ItemLineDiscountEntity } from '../entities/item-line-discount.entity';

@EntityRepository(ItemLineDiscountEntity)
export class ItemLineDiscountRepository extends Repository<ItemLineDiscountEntity> {}
