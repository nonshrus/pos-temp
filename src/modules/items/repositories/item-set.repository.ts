import { EntityRepository, Repository } from 'typeorm';
import { ItemSetEntity } from '../entities/item-set.entity';

@EntityRepository(ItemSetEntity)
export class ItemSetRepository extends Repository<ItemSetEntity> {}
