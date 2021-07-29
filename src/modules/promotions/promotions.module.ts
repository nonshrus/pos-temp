import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemsModule } from '../items/items.module';
import { PromotionsController } from './promotions.controller';
import { PromotionsService } from './promotions.service';
import { PromotionDateRepository } from './repositories/promotion-date.repository';
import { PromotionRateRepository } from './repositories/promotion-rate.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PromotionRateRepository,
      PromotionDateRepository,
    ]),
    ItemsModule,
  ],
  controllers: [PromotionsController],
  providers: [PromotionsService],
})
export class PromotionsModule {}
