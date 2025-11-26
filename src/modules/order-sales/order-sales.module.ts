import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { CustomersModule } from '../customers/customers.module';
import { InvoicesModule } from '../invoices/invoices.module';
import { ItemsModule } from '../items/items.module';
import { OrderReturnsModule } from '../order-returns/order-returns.module';
import { RunningModule } from '../running/running.module';
import { UsersModule } from '../users/users.module';
import { WarehousesModule } from '../warehouses/warehouses.module';
import { BlHeaderHistoryEntity } from './entities/blh-acc.entity';
import { OrderSalesHistoryService } from './order-sales-history.service';
import { OrderSalesController } from './order-sales.controller';
import { OrderSalesService } from './order-sales.service';
import { VatService } from './vat.service';
import { DiscountBillsService } from './discount-bills.service';
import { ConfigurationModule } from '../configuration/configuration.module';
import { PaymentsModule } from '../payments/payments.module';
import { NotifyModule } from '../notify/notify.module';
import { SaleCheckingService } from './sale-checking.service';
import { PromotionsModule } from '../promotions/promotions.module';
import { OrdersItemsService } from './services/orders-items.service';
import { ProductsModule } from '../products/products.module';
import { OrdersItemsCancelService } from './services/orders-items-cancel.service';
import { OrdersItemsExchangeService } from './services/orders-items-exchage.service';
import { OrdersItemsFreeService } from './services/orders-items-free.service';
import { OrdersItemsMemberService } from './services/orders-items-member.service';
import { OrdersItemsSetService } from './services/orders-items-set.service';
import { OrdersItemsHelper } from './helpers/orders-items.helper';
import { OrdersHelper } from './helpers/orders.helper';
import { OrdersService } from './services/orders.service';
import { OrderRepository } from './repositories/order.repository';
import { OrderItemRepository } from './repositories/order-item.repository';
import { BlDetailEntity } from '../bills/entities/bl-detail.entity';
import { PromptpayService } from '../payments/services/promptpay.service';
import { WholesaleModule } from '../whole-sale/whole-sale.module';
import { ItemFreeBranchRepository } from '../item-free/repositories/item-free-branch.repository';
import { ItemPremium } from '../item-free/entities/item-premium.entity';
import { ItemPremiumRate } from '../item-free/entities/item-premium-rate.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BlHeaderRepository,
      BlHeaderHistoryEntity,
      OrderRepository,
      BlDetailEntity,
      ItemFreeBranchRepository,
      ItemPremiumRate,
      ItemPremium,
    ]),
    WholesaleModule,
    RunningModule,
    CustomersModule,
    InvoicesModule,
    WarehousesModule,
    UsersModule,
    OrderReturnsModule,
    ItemsModule,
    ConfigurationModule,
    PaymentsModule,
    NotifyModule,
    PromotionsModule,
    ProductsModule,
  ],
  controllers: [OrderSalesController],
  providers: [
    OrderSalesService,
    VatService,
    OrderSalesHistoryService,
    DiscountBillsService,
    SaleCheckingService,
    OrdersItemsService,
    OrdersItemsCancelService,
    OrdersItemsExchangeService,
    OrdersItemsFreeService,
    OrdersItemsMemberService,
    OrdersItemsSetService,
    OrdersItemsHelper,
    OrdersHelper,
    OrdersService,
    OrderItemRepository,
    PromptpayService,
  ],
  exports: [OrderSalesService, VatService, OrdersItemsService, OrdersService],
})
export class OrderSalesModule {}
