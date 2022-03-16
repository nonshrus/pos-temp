import {
  Controller,
  Get,
  Logger,
  ParseBoolPipe,
  ParseIntPipe,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { GetAllProducts } from './dto/get-all-products.dto';
import { QueryOption } from './dto/query-option';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  private readonly logger = new Logger();

  constructor(private readonly prodcutsService: ProductsService) {}

  @Get('/')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getAllProducts(
    @Query() query: GetAllProducts,
    // @Query('warehouse_code') warehouseCode?: string,
    // @Query('only_member', ParseBoolPipe) onlyMember = false,
  ) {
    this.logger.log('is member', typeof query?.only_member);
    const limitParam = query.limit || 20;
    const pageParam = query.page || 1;
    const offsetParam = (pageParam - 1) * limitParam;
    this.logger.debug('limit', limitParam);
    this.logger.debug('offset', offsetParam);

    const options = {
      skip: offsetParam,
      take: limitParam,
    };

    if (query?.warehouse_code && query?.only_member) {
      const products = await this.prodcutsService.getProductsOnlyMember(
        query?.warehouse_code,
        options,
      );
      return {
        data: products,
      };
    }

    const products = await this.prodcutsService.getAllProducts(options);

    return { data: products };
  }
}
