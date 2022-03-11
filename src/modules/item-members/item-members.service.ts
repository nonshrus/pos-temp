import { Injectable, Logger } from '@nestjs/common';
import { BaseOptionParam } from 'src/common/query';
import { ItemMember } from './entities/item-member.entity';
import { ItemMemberRepository } from './repositories/item-member.repository';

@Injectable()
export class ItemMembersService {
  private logger = new Logger(ItemMembersService.name);

  constructor(private readonly itemMemberRepository: ItemMemberRepository) {}

  getAllItems(
    warehouseCode: string,
    option: BaseOptionParam = { skip: 0, take: 20 },
  ): Promise<ItemMember[]> {
    this.logger.log(`get all items with ${warehouseCode} skip ${option.skip} take ${option.take}`);
    return this.itemMemberRepository.find({
      where: { member_warehouse: warehouseCode },
      skip: option.skip,
      take: option.take,
    });
  }

  countItems(warehouseCode: string): Promise<number> {
    this.logger.log(`count items with ${warehouseCode}`);
    return this.itemMemberRepository.count({ where: { member_warehouse: warehouseCode } });
  }

  getItemByBarcode(warehouseCode: string, barcode: string) {
    return this.itemMemberRepository.findOne({
      where: { member_warehouse: warehouseCode, member_barcode: barcode },
    });
  }
}
