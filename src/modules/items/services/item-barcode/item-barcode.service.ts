import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { BaseOptionParam } from 'src/common/query';
import { ItemBarcodeEntity } from 'src/modules/items/entities/item-barcode.entity';
import { Connection, Repository } from 'typeorm';

@Injectable()
export class ItemBarcodeService {
  private logger = new Logger(ItemBarcodeService.name);

  constructor(
    private myposConnection: Connection,
    @InjectRepository(ItemBarcodeEntity)
    private itemBarcodeRepository: Repository<ItemBarcodeEntity>,
  ) {}

  async getMultiBarcodeByParcode(
    parcode: string,
    option: BaseOptionParam = { take: 10 },
  ) {
    this.logger.log('find parcode ' + parcode);
    return this.itemBarcodeRepository.find({
      where: { parcode: parcode },
      ...option,
    });
  }
}
