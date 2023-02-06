import { BlHeaderEntity } from '../../bills/entities/bl-header.entity';
import { EntityRepository, QueryRunner, Repository } from 'typeorm';
import { BlDetailEntity } from 'src/modules/bills/entities/bl-detail.entity';

@EntityRepository(BlHeaderEntity)
export class OrderRepository extends Repository<BlHeaderEntity> {
  async getOrderForSummary(orderNo: string, queryRunner: QueryRunner) {
    const [order, orderItems] = await Promise.all([
      queryRunner.manager.findOne(BlHeaderEntity, {
        where: { sono: orderNo },
      }),
      queryRunner.manager.find(BlDetailEntity, {
        where: { sono: orderNo },
      }),
    ]);

    return { order, orderItems };
  }
}
