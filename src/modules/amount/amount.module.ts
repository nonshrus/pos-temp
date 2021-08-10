import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AmountController } from './amount.controller';
import { AmountService } from './amount.service';
import { AmountRepository } from './repositories/amount.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([AmountRepository]),
  ],
  controllers: [AmountController],
  providers: [AmountService]
})
export class AmountModule {}
