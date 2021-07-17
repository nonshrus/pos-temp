import { EntityRepository, Repository } from 'typeorm';
import { WarehouseEntity } from '../entities/warehouse.entity';

@EntityRepository(WarehouseEntity)
export class WarehouseRepository extends Repository<WarehouseEntity> {}
