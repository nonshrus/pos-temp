import {
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Logger,
  Param,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ProductResponse } from './dto';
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

  @Get('/:barcode')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getProduct(@Param('barcode') barcode: string) {
    const product = await this.productsService.getProductByBarcode(barcode);

    if (!product) throw new HttpException(`Product ${barcode} Not Found`, HttpStatus.NOT_FOUND);
    const [unit, group, brand] = await Promise.all([
      this.productsService.getProductUnit(product.unit_code),
      this.productsService.getProductGroup(product.group_code),
      this.productsService.getProductBrand(product.brand_code),
    ]);

    const type = await this.productsService.getProductType(group.itycode);
    const isTypeMinimart = this.productsService.isTypeMinimart(group.itycode);

    const response: ProductResponse = {
      barcode: product.barcode,
      parcode: product.parcode,
      product_name: product.product_name,
      price: product.price,
      cost: product.cost,
      unit_code: product.unit_code,
      brand_code: product.brand_code,
      group_code: product.group_code,
      active: product.active,
      status: product.status,
      is_product_minimart: isTypeMinimart,
      unit: { unit_code: unit.untcode, unit_name: unit.untdesc },
      group: { group_code: group.igrcode, group_name: group.igrdesc, type_code: group.itycode },
      brand: { brand_code: brand.brncode, brand_name: brand.brndesc },
      type: { type_code: type.itycode, type_name: type.itydesc },
    };

    return { data: response };
  }
}
