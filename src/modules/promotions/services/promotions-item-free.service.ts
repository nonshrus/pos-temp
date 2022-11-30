import { Injectable, Logger } from '@nestjs/common';
import { ItemFreebiesEntityRepository } from 'src/modules/items/repositories/item-freebies.repository';
import { ProductsService } from 'src/modules/products/products.service';
import { FindManyOptions } from 'typeorm';

@Injectable()
export class PromotionsItemFreeService {
  private readonly logger = new Logger(PromotionsItemFreeService.name);

  constructor(
    private itemFreebiesEntityRepository: ItemFreebiesEntityRepository,
    private productsService: ProductsService
  ) {}

  addItem(newItem: {
    warehouse: string;
    sale_item: { barcode: string; qty: string };
    free_item: { barcode: string; qty: string };
  }) {
    throw new Error('Not Implement');
  }

  updateItem(updateItem: {
    warehouse: string;
    sale_item: { barcode: string; qty: string };
    free_item: { barcode: string; qty: string };
  }) {
    throw new Error('Not Implement');
  }

  changeItemFree() {
    throw new Error('Not Implement');
  }

  removeItem() {
    throw new Error('Not Implement');
  }

  async getItemBySaleSku(sku: string, warehouse: string) {
    return this.itemFreebiesEntityRepository.findOne({ sale_sku: sku, warehouse: warehouse });
  }

  async getItemsBySaleSku(sku: string, warehouse: string) {
    return this.itemFreebiesEntityRepository.find({ sale_sku: sku, warehouse: warehouse });
  }

  async getItemsBySaleSkuWithProduct(sku: string, warehouse: string) {
    const items = await this.itemFreebiesEntityRepository.find({
      sale_sku: sku,
      warehouse: warehouse,
    });
    return Promise.all(
      items.map(async (item) => {
        const [productForSale, productForFree] = await Promise.all([
          this.productsService.getProductInfo(item.sale_sku),
          this.productsService.getProductInfo(item.free_sku),
        ]);

        return { ...item, product_info_sale: productForSale, product_info_free: productForFree };
      })
    );
  }

  async getAllItems(
    filter: { sale_sku?: string; free_sku?: string; warehouse?: string } = {},
    options: { limit?: number; offset?: number } = {}
  ) {
    const queryOptions: FindManyOptions = { where: filter };
    queryOptions.take ?? options.limit;
    queryOptions.skip ?? options.offset;

    return this.itemFreebiesEntityRepository.find(queryOptions);
  }

  keepItem(sku: string, warehouse: string) {
    throw new Error('Not Implement');
  }

  restoreItem(sku: string, warehouse: string) {
    throw new Error('Not Implement');
  }
}
