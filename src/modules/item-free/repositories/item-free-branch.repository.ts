import { EntityRepository, Repository } from 'typeorm/index.js';
import { ItemFreeBranchEntity } from '../entities/item-free-branch.entity';

@EntityRepository(ItemFreeBranchEntity)
export class ItemFreeBranchRepository extends Repository<ItemFreeBranchEntity> {}
