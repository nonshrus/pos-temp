import { MiddlewareConsumer, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import configuration, { getEnvNumber, requireEnv } from './config/configuration';
import { ItemsModule } from './modules/items/items.module';
import { WarehousesModule } from './modules/warehouses/warehouses.module';
import { CustomersModule } from './modules/customers/customers.module';
import { BillsModule } from './modules/bills/bills.module';
import { AmountModule } from './modules/amount/amount.module';
import { PromotionsModule } from './modules/promotions/promotions.module';
import { CashiersModule } from './modules/cashiers/cashiers.module';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { LocationsModule } from './modules/locations/locations.module';
import { ConfigurationModule } from './modules/configuration/configuration.module';
import { InvoicesModule } from './modules/invoices/invoices.module';
import { RunningModule } from './modules/running/running.module';
import { OrderReturnsModule } from './modules/order-returns/order-returns.module';
import { ItemTypesModule } from './modules/item-types/item-types.module';
import { ItemGroupsModule } from './modules/item-groups/item-groups.module';
import { ItemBrandsModule } from './modules/item-brands/item-brands.module';
import { ItemMembersModule } from './modules/item-members/item-members.module';
import { OrderSalesModule } from './modules/order-sales/order-sales.module';
import { ProductsModule } from './modules/products/products.module';
import { CouponsModule } from './modules/coupons/coupons.module';
import { DiscountsModule } from './modules/discounts/discounts.module';
import { PricesModule } from './modules/prices/prices.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { LoggerMiddleware } from './middleware/logger.middleware';
import { NotifyModule } from './modules/notify/notify.module';
import { TrainingModule } from './modules/training/training.module';
import { AdminModule } from './admin/admin.module';
import { LoggerModule } from 'nestjs-pino';
import { BillingsModule } from './modules/billings/billings.module';
import { PartnerModule } from './modules/partner/partner.module';
import { DomainCheckMiddleware } from './middleware/domain.middleware';
import { HealthController } from './controllers/health.controller';
import { ExchangeLogModule } from './modules/exchange-log/exchange-log.module';
import { BurnpointModule } from './modules/burnpoint/burnpoint.module';
import { WholesaleModule } from './modules/whole-sale/whole-sale.module';
import { DepositModule } from './modules/deposit/deposit.module';
import { LoginMobileModule } from './modules/login-mobile/login-mobile.module';
import { ItemFreeModule } from './modules/item-free/item-free.module';

const transport = {
  target: 'pino-pretty',
  options: {
    singleLine: true,
  },
};

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        customProps: (req, res) => ({
          context: 'HTTP',
        }),
        transport: !process.env.NODE_ENV && transport,
        serializers: {
          req(req) {
            req.body = req.raw.body;
            // console.log(req.raw);
            return req;
          },
          // res(res) {
          //   // console.log(res.raw.response);
          //   // res.body = res.raw.body;
          //   return res;
          // },
        },
      },
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: [`.env.${process.env.NODE_ENV || 'local'}`, '.env'],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => {
        return {
          ...config.get('databaseMypos'),
          extra: {
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 10000,
            max: 50,
            min: 2,
          },
        };
      },
      inject: [ConfigService],
    }),
    TypeOrmModule.forRootAsync({
      name: 'wms_tj',
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        return {
          type: 'mysql',
          username: requireEnv('MYWMS_MYSQL_DB_USERNAME'),
          password: requireEnv('MYWMS_MYSQL_DB_PASSWORD'),
          host: requireEnv('MYWMS_MYSQL_DB_HOST'),
          port: getEnvNumber('MYWMS_MYSQL_DB_PORT', 13306),
          database: requireEnv('MYWMS_MYSQL_DB_NAME'),
          entities: [],
          synchronize: false,
        };
      },
    }),
    ItemsModule,
    WarehousesModule,
    CustomersModule,
    BillsModule,
    PromotionsModule,
    CashiersModule,
    AmountModule,
    UsersModule,
    AuthModule,
    LocationsModule,
    ConfigurationModule,
    InvoicesModule,
    RunningModule,
    OrderReturnsModule,
    ItemTypesModule,
    ItemGroupsModule,
    ItemBrandsModule,
    ItemMembersModule,
    OrderSalesModule,
    ProductsModule,
    CouponsModule,
    DiscountsModule,
    PricesModule,
    PaymentsModule,
    TrainingModule,
    NotifyModule,
    AdminModule,
    BillingsModule,
    PartnerModule,
    ExchangeLogModule,
    BurnpointModule,
    WholesaleModule,
    DepositModule,
    LoginMobileModule,
    ItemFreeModule,
    // MetricsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(DomainCheckMiddleware).forRoutes('*');
  }
}
