import { EntityRepository, Repository } from 'typeorm';
import { ItemTypeEntity } from '../entities/item-type.entity';

@EntityRepository(ItemTypeEntity)
export class ItemTypeRepository extends Repository<ItemTypeEntity> {}
