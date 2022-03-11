import { EntityRepository, Repository } from 'typeorm';
import { ItemMember } from '../entities/item-member.entity';

@EntityRepository(ItemMember)
export class ItemMemberRepository extends Repository<ItemMember> {}
