import { EntityRepository, Repository } from 'typeorm';
import { ItemExchangeEntity } from '../entities/item-exchange.entity';

@EntityRepository(ItemExchangeEntity)
export class ItemExchangeRepository extends Repository<ItemExchangeEntity> {}
