import { Controller, Get, Body, Logger, Param, Post, Query, Put } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
    private logger = new Logger(UsersController.name);

    constructor(private usersService: UsersService) {}

    @Get('/:uname')
    async getOneUser(
        @Param('uname') uname: string
    ) {
        const user = await this.usersService.getOneUser(uname);
        this.logger.log(
            ' getOneUser ' + JSON.stringify(user),
          );
        return this.usersService.getOneUser(uname);
    }

    @Post('/')
    async getUserByLogin(
        @Body() user: Array<any>,
    ) {
        return this.usersService.getOneUserByLogin(user['uname'],user['upword'],user['uwhs']);
    }

    @Get('/:uwhs/warehouse')
    async getUsersByWarehouse(
        @Param('uwhs') uwhs: string
    ) {
        const users = await this.usersService.getUsersByWarehouse(uwhs);
        return {
            users: users,
          };
    }

    @Get('/employee/:uwhs/warehouse')
    async getEmployeesByWarehouse(
        @Param('uwhs') uwhs: string
    ) {
        const users = await this.usersService.getEmployeesByWarehouse(uwhs);
        return {
            employee: users,
          };
    }
}
