import { EntityRepository, Repository } from 'typeorm';
import { ItemPoint } from '../entities/item-point.entity';

@EntityRepository(ItemPoint)
export class ItemPointRepository extends Repository<ItemPoint> {}
