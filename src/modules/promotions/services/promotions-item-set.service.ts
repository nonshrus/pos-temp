import { Injectable } from '@nestjs/common';
import { ItemSetEntity } from 'src/modules/items/entities/item-set.entity';
import { ItemSetRepository } from '../../../modules/items/repositories/item-set.repository';

@Injectable()
export class PromotionsItemSetService {
  constructor(private readonly itemSetRepository: ItemSetRepository) {}

  async getAllSet(warehouseCode: string, barcode?: string) {
    const queryCommand = this.itemSetRepository.createQueryBuilder('s');
    if (barcode) {
      queryCommand.andWhere('s.setprod = :barcode', { barcode });
    }

    if (warehouseCode) {
      queryCommand.andWhere('s.setwhs = :warehouseCode', { warehouseCode });
    }

    return await queryCommand.orderBy('s.setid', 'DESC').getMany();
  }

f  async getAllSetBySetId(warehouseCode: string, setid: string): Promise<ItemSetEntity[]> {
    const queryCommand = this.itemSetRepository.createQueryBuilder('s');
    queryCommand.where('s.setid = :setid', { setid });
    queryCommand.andWhere('s.setwhs = :warehouseCode', { warehouseCode });

    return await queryCommand.orderBy('s.setprod', 'DESC').getMany();
  }
}
