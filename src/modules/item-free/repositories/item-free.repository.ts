import { EntityRepository, Repository } from 'typeorm/index.js';
import { ItemFreeEntity } from '../entities/item-free.entity';

@EntityRepository(ItemFreeEntity)
export class ItemFreeRepository extends Repository<ItemFreeEntity> {}
