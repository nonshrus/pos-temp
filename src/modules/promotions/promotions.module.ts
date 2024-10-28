import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemMemberRepository } from '../item-members/repositories/item-member.repository';
import { ItemsModule } from '../items/items.module';
import { ItemDiscountRepository } from '../items/repositories/item-discount.repository';
import { ItemExchangeRepository } from '../items/repositories/item-exchange.repository';
import { ItemFreebiesEntityRepository } from '../items/repositories/item-freebies.repository';
import { ItemSetRepository } from '../items/repositories/item-set.repository';
import { ProductsModule } from '../products/products.module';
import { PromotionsItemFreeController } from './controllers/promotions-item-free.controller';
import { PromotionsController } from './promotions.controller';
import { PromotionsService } from './promotions.service';
import { PromotionDateRepository } from './repositories/promotion-date.repository';
import { PromotionRateRepository } from './repositories/promotion-rate.repository';
import { PromotionsItemExchangeService } from './services/promotions-item-exchange.service';
import { PromotionsItemFreeService } from './services/promotions-item-free.service';
import { PromotionsItemSetService } from './services/promotions-item-set.service';
import { PromotionsItemStepDiscountService } from './services/promotions-item-step-discount.service';
import { PromotionsItemMemberService } from './services/promotions-item.member.service';
import { PromotionsScoreService } from './services/promotions-score.service';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        return {
          baseURL: configService.get<string>('SALE_SERVICE_URL'),
        };
      },
    }),
    TypeOrmModule.forFeature([
      PromotionRateRepository,
      PromotionDateRepository,
      ItemFreebiesEntityRepository,
      ItemDiscountRepository,
      ItemExchangeRepository,
      ItemSetRepository,
    ]),
    ItemsModule,
    ProductsModule,
  ],
  controllers: [PromotionsController, PromotionsItemFreeController],
  providers: [
    PromotionsService,
    PromotionsItemFreeService,
    PromotionsItemMemberService,
    PromotionsItemStepDiscountService,
    PromotionsItemExchangeService,
    PromotionsItemSetService,
    PromotionsScoreService,
  ],
  exports: [
    PromotionsService,
    PromotionsItemFreeService,
    PromotionsItemMemberService,
    PromotionsItemStepDiscountService,
    PromotionsItemExchangeService,
    PromotionsItemSetService,
    PromotionsScoreService,
  ],
})
export class PromotionsModule {}
