import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CashierHeaderEntity } from './entities/cashier-header.entity';
import { CashiersController } from './cashiers.controller';
import { CashiersService } from './cashiers.service';
import { UsersModule } from '../users/users.module';
import { CashierHeaderRepository } from './repositories/cashier-header.repository';
import { CashierDetailRepository } from './repositories/cashier-detail.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CashierHeaderRepository,
      CashierDetailRepository,
    ]),
    UsersModule,
  ],
  controllers: [CashiersController],
  providers: [CashiersService],
})
export class CashiersModule {}
