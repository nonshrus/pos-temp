import { Injectable } from '@nestjs/common';
import { ItemExchangeRepository } from '../../../modules/items/repositories/item-exchange.repository';
import { Connection, QueryRunner } from 'typeorm';
import { ItemExchangeEntity } from '../../../modules/items/entities/item-exchange.entity';

@Injectable()
export class PromotionsItemExchangeService {
  constructor(
    private readonly myposConnection: Connection,
    private readonly itemExchangeRepository: ItemExchangeRepository
  ) {}

  async getAllItemExchanges(warehouseCode: string, barcode?: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const queryCommand = queryBuilder.createQueryBuilder(ItemExchangeEntity, 'ex');
    if (barcode) {
      queryCommand.andWhere('ex.ieiprod = :barcode', { barcode });
    }

    if (warehouseCode) {
      queryCommand.andWhere('ex.iewhs = :warehouseCode', { warehouseCode });
    }

    const exchanges = await queryCommand.getMany();
    return exchanges;
  }
}
