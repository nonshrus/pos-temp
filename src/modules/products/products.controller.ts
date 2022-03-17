import {
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Logger,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { GetAllProducts } from './dto/get-all-products.dto';
import { SearchProductsDto } from './dto/search-product.dto';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  private readonly logger = new Logger();

  constructor(private readonly productsService: ProductsService) {}

  @Get('/')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getAllProducts(@Query() query: GetAllProducts) {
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
      const products = await this.productsService.getProductsOnlyMember(
        query?.warehouse_code,
        options,
      );
      return {
        data: products,
      };
    }

    const products = await this.productsService.getAllProducts(options);

    return { data: products };
  }

  @Get('/search')
  @UsePipes(new ValidationPipe({ transform: true }))
  async searchProduct(@Query() query: SearchProductsDto) {
    this.logger.debug(`Search`, query);
    if (query?.q && query?.warehouse_code && query?.only_member) {
      const q = await this.productsService.searchProductsOnlyMember(
        query?.q,
        query?.warehouse_code,
      );
      return { data: q };
    }

    if (query?.q) {
      const q = await this.productsService.searchProducts(query?.q);
      return { data: q };
    }

    throw new HttpException('Query [q] is required', HttpStatus.BAD_REQUEST);
  }
}
