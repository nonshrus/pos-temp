import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { ItemFreeService } from './item-free.service';
import { CreateItemFreeDto } from './dto/create-item-free.dto';
import { UpdateItemFreeDto } from './dto/update-item-free.dto';

@Controller('item-free')
export class ItemFreeController {
  constructor(private readonly itemFreeService: ItemFreeService) {}

  @Post('create-branch')
  async createItemFreeBranch(@Body() createItemFreeDto: CreateItemFreeDto) {
    return this.itemFreeService.createItemFreeDto(createItemFreeDto);
  }

  @Post('create-item')
  async createITemFree(@Body() createItemFreeDto: CreateItemFreeDto) {
    return this.itemFreeService.createItemFree(createItemFreeDto);
  }

  @Patch('update-status')
  async updateItemFreeStatus(@Body() updateItemFreeDto: CreateItemFreeDto) {
    return this.itemFreeService.updateItemFreeStatus(updateItemFreeDto);
  }

  @Get('branch')
  async findWarehouses(@Query('is_created_branch') isCreatedBranch: string) {
    return this.itemFreeService.findAllWarehouses(isCreatedBranch);
  }

  @Get('is-check-price')
  async findIsCheckPrice(@Query('branch') branch: string, @Query('price') price: string) {
    return this.itemFreeService.findIsCheckPrice(branch, price);
  }

  @Get('')
  async findItemFree(
    @Query()
    query: {
      page: number;
      limit: number;
      search: string;
      branch: string;
      filter: string;
      status: string;
    }
  ) {
    const page = query.page ? Number(query.page) : 1;
    const limit = query.limit ? Number(query.limit) : 20;
    const skip = (page - 1) * limit;
    query.page = page;
    query.limit = limit;
    return this.itemFreeService.findItemFree(query, skip);
  }

  @Get('parcode')
  async findItemParcodeByBarcode(@Query('barcode') barcode: string) {
    return this.itemFreeService.findItemParcodeByBarcode(barcode);
  }

  @Delete('')
  async removeItemFree(@Body() body: { ifwhs: string[]; ifbarcode: string[] }) {
    return this.itemFreeService.removeItemFree(body);
  }
}
