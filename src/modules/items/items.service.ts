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

  async searchItemByBarcode(
    barcode: string,
    option: BaseOptionParam = { take: 10 },
  ): Promise<any> {
    this.logger.log('search barcode ' + barcode);
    const search = await this.itemRepository
      .createQueryBuilder('item')
      .where('item.iprod like :iprod', { iprod: '%' + barcode + '%' })
      .take(option.take)
      .getMany();
    return search;
  }

  async searchItem(
    searchQuery: string,
    option: BaseOptionParam = { take: 10, skip: 0 },
  ): Promise<any> {
    this.logger.log('search search query ' + searchQuery);
    const search = await this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.unit', 'unit')
      .leftJoinAndSelect('item.brand', 'brand')
      .leftJoinAndSelect('item.group', 'group')
      .where(
        '(item.iprod LIKE :iprod) OR (item.idesc LIKE :idesc) AND item.iactive =:iactive',
        {
          iprod: '%' + searchQuery + '%',
          idesc: '%' + searchQuery + '%',
          iactive: 'Y',
        },
      )

      .take(option.take)
      .skip(option.skip)
      .getMany();
    return search;
  }
}
