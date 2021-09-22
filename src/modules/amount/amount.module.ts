import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AmountController } from './amount.controller';
import { AmountService } from './amount.service';
import { MoneyController } from './money.controller';
import { MoneyService } from './money.service';
import { AmountRepository } from './repositories/amount.repository';

@Module({
  imports: [TypeOrmModule.forFeature([AmountRepository])],
  controllers: [AmountController, MoneyController],
  providers: [AmountService, MoneyService],
})
export class AmountModule {}
