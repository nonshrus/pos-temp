import { Injectable, Logger } from '@nestjs/common';
import { FindManyOptions } from 'typeorm';
import { GetAllGroupQueryDto } from './dto/get-all-group.query.dto';
import { ItemGroupRepository } from './repositories/item-group.repository';

@Injectable()
export class ItemGroupsService {
  private logger = new Logger(ItemGroupsService.name);

  constructor(private readonly itemGroupRepository: ItemGroupRepository) {}

  getAllGroups({ offset, limit }: GetAllGroupQueryDto) {
    const option: FindManyOptions = { take: limit || 50, skip: offset, order: { igrcode: 'ASC' } };
    return this.itemGroupRepository.find(option);
  }

  getOneGroup(groupCode: string) {
    return this.itemGroupRepository.findOne({ igrcode: groupCode });
  }

  getAllGroupsByType(typeCode: string) {
    return this.itemGroupRepository.find({ itycode: typeCode });
  }

  countAllGroup() {
    return this.itemGroupRepository.count();
  }

  countAllGroupByType(typeCode: string) {
    return this.itemGroupRepository.count({ itycode: typeCode });
  }
}
