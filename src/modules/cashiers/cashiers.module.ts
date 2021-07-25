import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CashierHeaderEntity } from './entities/cashier-header.entity';
import { CashiersController } from './cashiers.controller';
import { CashiersService } from './cashiers.service';

@Module({
  imports: [TypeOrmModule.forFeature([CashierHeaderEntity])],
  controllers: [CashiersController],
  providers: [CashiersService],
})
export class CashiersModule {}
