import { Injectable } from '@nestjs/common';
import { Connection } from 'typeorm';
import { ItemTypeRepository } from './repositories/item-type.repository';

@Injectable()
export class ItemTypesService {
  constructor(
    private myposConnection: Connection,
    private itemTypeRepository: ItemTypeRepository,
  ) {}

  getAllItemType() {
    return this.itemTypeRepository.find({ ityactive: 'Y' });
  }
}
