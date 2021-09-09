import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { UserXunRepository } from './repositories/user-xun.repository';
import { EmployeeRepository } from './repositories/employee.repository';

@Module({
  imports: [TypeOrmModule.forFeature([UserXunRepository,EmployeeRepository])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
