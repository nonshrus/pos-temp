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
import { GetAllGroupQueryDto } from './dto/get-all-group.query.dto';
import { ItemGroupsService } from './item-groups.service';

@Controller('item_groups')
export class ItemGroupsController {
  private logger = new Logger(ItemGroupsController.name);

  constructor(private readonly itemGroupsService: ItemGroupsService) {}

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
}
