import { InjectRepository } from '@nestjs/typeorm';
import { BlDetailEntity } from 'src/modules/bills/entities/bl-detail.entity';
import { EntityRepository, QueryRunner, Repository } from 'typeorm';

export class OrderItemRepository {
  constructor(
    @InjectRepository(BlDetailEntity) private readonly repo: Repository<BlDetailEntity>
  ) {}

  async removeItems(orderNo: string, queryRunner?: QueryRunner): Promise<number> {
    const queryBuilder = queryRunner ? queryRunner.manager : this.repo.manager;
    const remove = await queryBuilder.delete(BlDetailEntity, { sono: orderNo });
    return remove.affected;
  }

  async saveItems(items: BlDetailEntity[], queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner
      ? queryRunner.manager.getRepository(BlDetailEntity)
      : this.repo.manager.getRepository(BlDetailEntity);
    const saveItems = await queryBuilder.save(items);
    return saveItems;
  }

  async addItems(items: BlDetailEntity[], queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner
      ? queryRunner.manager.getRepository(BlDetailEntity)
      : this.repo.manager.getRepository(BlDetailEntity);
    const saveItems = await queryBuilder.insert(items);
    return saveItems;
  }
}
