import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { BaseOptionParam } from 'src/common/query';
import { Connection, Repository } from 'typeorm';
import { ItemEntity } from './entities/item.entity';

@Injectable()
export class ItemsService {
  private logger = new Logger(ItemsService.name);

  constructor(
    private myposConnection: Connection,
    @InjectRepository(ItemEntity)
    private itemRepository: Repository<ItemEntity>,
  ) {}

  async getAllItems(option: BaseOptionParam): Promise<ItemEntity[]> {
    return this.itemRepository.find(option);
  }

  async getOneItem(barcode: string): Promise<ItemEntity> {
    return this.itemRepository.findOne({ iprod: barcode });
  }
}
