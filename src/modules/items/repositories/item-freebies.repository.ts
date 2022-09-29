import { EntityRepository, Repository } from 'typeorm';
import { ItemFreebiesEntity } from '../entities/item-freebies.entity';

@EntityRepository(ItemFreebiesEntity)
export class ItemFreebiesEntityRepository extends Repository<ItemFreebiesEntity> {
  // findByWarehouse(warehouse: string): Promise<ItemFreebiesEntity[]> {
  //   return this.find({ warehouse: warehouse });
  // }
  // findBySkuForSale(sku: string): Promise<ItemFreebiesEntity[]> {
  //   return this.find({ sku_sale: sku });
  // }
  // findBySkuForSaleAndWarehouse(sku: string, warehouse: string): Promise<ItemFreebiesEntity | null> {
  //   return this.findOne({ sku_sale: sku, warehouse: warehouse });
  // }
  // findBySkuForFree(sku: string): Promise<ItemFreebiesEntity[]> {
  //   return this.find({ sku_free: sku });
  // }
}
