import { Controller, Get, Logger, Query } from '@nestjs/common';
import { PromotionsItemFreeService } from '../services/promotions-item-free.service';

@Controller('promotions/items/frees')
export class PromotionsItemFreeController {
  private logger = new Logger(PromotionsItemFreeController.name);

  constructor(private readonly promotionsItemFreeService: PromotionsItemFreeService) {}

  @Get()
  async getItems(
    @Query()
    query: {
      limit?: string;
      offset?: string;
      sale_sku?: string;
      free_sku?: string;
      warehouse?: string;
    }
  ) {
    const filters: { sale_sku?: string; free_sku?: string; warehouse?: string } = {};
    filters.sale_sku ?? query.sale_sku;
    filters.free_sku ?? query.free_sku;
    filters.warehouse ?? query.warehouse;

    const options: { limit?: number; offset?: number } = {};
    options.limit ?? query.limit;
    options.offset ?? query.offset;

    // this.logger.debug(`Filter`, filters);

    try {
      const items = await this.promotionsItemFreeService.getAllItems(filters, options);
      return {
        data: items,
      };
    } catch (error) {
      this.logger.error(error.stack);
    }
  }
}
