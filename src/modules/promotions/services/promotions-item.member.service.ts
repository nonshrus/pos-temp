import { Injectable } from '@nestjs/common';
import { ItemMember } from '../../../modules/item-members/entities/item-member.entity';
import { Connection, QueryRunner } from 'typeorm';
import { PromotionDateEntityV2 } from '../entities/promotion-date-v2.entity';

@Injectable()
export class PromotionsItemMemberService {
  constructor(private readonly myposConnection: Connection) {}

  async getProductForMemberActive(
    barcode: string,
    warehouseCode: string,
    queryRunner?: QueryRunner
  ) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;

    const isPromotionActive = await this.isPromotionActive(warehouseCode, queryRunner);
    if (!isPromotionActive) return;

    const productOnlyMember = await queryBuilder.findOne(ItemMember, {
      where: {
        member_warehouse: warehouseCode,
        member_barcode: barcode,
      },
    });

    return productOnlyMember;
  }

  async isPromotionActive(warehouseCode: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    // TODO: check date time
    const isPromotionActive = await queryBuilder.findOne(PromotionDateEntityV2, {
      where: { warehouse_code: warehouseCode },
    });
    return isPromotionActive;
  }
}
