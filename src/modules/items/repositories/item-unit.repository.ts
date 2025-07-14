import { EntityRepository, Repository } from 'typeorm';
import { ItemUnitEntity } from '../entities/item-unit.entity';

@EntityRepository(ItemUnitEntity)
export class ItemUnitRepository extends Repository<ItemUnitEntity> {}
