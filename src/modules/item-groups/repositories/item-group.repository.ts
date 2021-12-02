import { EntityRepository, Repository } from 'typeorm';
import { ItemGroupEntity } from '../entities/item-group.entity';

@EntityRepository(ItemGroupEntity)
export class ItemGroupRepository extends Repository<ItemGroupEntity> {}
