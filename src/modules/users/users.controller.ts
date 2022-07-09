import { Controller, Get, Body, Logger, Param, Post } from '@nestjs/common';
import { WarehousesService } from '../warehouses/warehouses.service';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  private logger = new Logger(UsersController.name);

  constructor(
    private usersService: UsersService,
    private readonly warehousesService: WarehousesService,
  ) {}

  @Get('/:uname')
  async getOneUser(@Param('uname') uname: string) {
    const user = await this.usersService.getOneUser(uname);
    this.logger.log(' getOneUser ' + JSON.stringify(user));
    return this.usersService.getOneUser(uname);
  }

  @Post('/')
  async getUserByLogin(@Body() user: Array<any>) {
    return this.usersService.getOneUserByLogin(user['uname'], user['upword'], user['uwhs']);
  }

  @Get('/:uwhs/warehouse')
  async getUsersByWarehouse(@Param('uwhs') uwhs: string) {
    const users = await this.usersService.getUsersByWarehouse(uwhs);
    return {
      users: users,
    };
  }

  @Get('/employee/:uwhs/warehouse')
  async getEmployeesByWarehouse(@Param('uwhs') uwhs: string) {
    const users = await this.usersService.getEmployeesByWarehouse(uwhs);
    return {
      employee: users,
    };
  }

  @Post('/signin')
  async signin(@Body('username') username: string, @Body('password') password: string) {
    const userActive = await this.usersService.getOneUserBySignin(username, password);
    if (!userActive) {
      return { success: false };
    }

    const warehouseCode = userActive.uwhs;
    const warehouse = await this.warehousesService.getWarehousePublic(warehouseCode);

    return {
      success: true,
      expire_in: 60 * 60 * 24 * 5,
      warehouse: this.warehousesService.publicWarehouseInfo(warehouse),
      user: this.usersService.publicUserInfo(userActive),
    };
  }
}
