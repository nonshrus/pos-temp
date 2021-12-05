import {
  Controller,
  Get,
  Logger,
  NotFoundException,
  Param,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CommonHttpException } from 'src/common/common-http.exception';
import { BaseOptionParam } from 'src/common/query';
import { ItemsService } from '../items/items.service';
import { GetAllGroupQueryDto } from './dto/get-all-group.query.dto';
import { ItemGroupsService } from './item-groups.service';

@Controller('item_groups')
export class ItemGroupsController {
  private logger = new Logger(ItemGroupsController.name);

  constructor(
    private readonly itemGroupsService: ItemGroupsService,
    private readonly itemsService: ItemsService,
  ) {}

  @Get('/')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getAllGroups(@Query() getAllGroupQueryDto: GetAllGroupQueryDto) {
    // const initOffset = 0;
    // const initLimit = 50;

    // query.offset = query.offset || initOffset;
    // query.limit = query.limit || initLimit;
    // const getAllGroupOptions = {
    //   limit: query.limit || initLimit,
    //   offset: query.offset || initOffset,
    // };

    try {
      const [groups, countAllGroup] = await Promise.all([
        this.itemGroupsService.getAllGroups(getAllGroupQueryDto),
        this.itemGroupsService.countAllGroup(),
      ]);

      return {
        // page: getAllGroupOptions.offset + 1,
        // page_size: getAllGroupOptions.limit,
        total: countAllGroup,
        data: groups,
      };
    } catch (error) {
      throw new CommonHttpException(error);
    }
  }

  @Get('/:group_code')
  async getOneGroup(@Param('group_code') groupCode: string) {
    try {
      const group = await this.itemGroupsService.getOneGroup(groupCode);
      if (!group) {
        throw new NotFoundException('Not found group ' + groupCode);
      }
      return group;
    } catch (error) {
      throw new CommonHttpException(error);
    }
  }

  @Get('/:group_code/items')
  async getAllItemsByGroup(
    @Param('group_code') groupCode: string,
    @Query() query: { limit?: string; offset?: string; order?: string },
  ) {
    let initQuerySort = 'DESC';
    let initQuerySortField = 'iupdate';

    if (query?.order) {
      const order = query.order.split(':');
      initQuerySort = order[1].toUpperCase();
      initQuerySortField = order[0];
    }

    const option: BaseOptionParam = {
      take: parseInt(query?.limit) || 20,
      skip: parseInt(query?.offset) || 0,
      order: {
        [`item.${initQuerySortField}`]: initQuerySort,
        'item.iprod': 'DESC',
      },
    };

    try {
      const group = await this.itemGroupsService.getOneGroup(groupCode);
      if (!group) {
        throw new NotFoundException('Not found group ' + groupCode);
      }

      const [items, countItems] = await Promise.all([
        this.itemsService.getAllItemsByGroup(groupCode, option),
        this.itemsService.countAllItemsByGroup(groupCode, option),
      ]);
      return { total: countItems, items: items };
    } catch (error) {
      throw new CommonHttpException(error);
    }
  }
}
