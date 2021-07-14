import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import configuration from './config/configuration';
// import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomersModule } from './customers/customers.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: [`.env.${process.env.NODE_ENV || 'local'}`, '.env'],
    }),
    // TypeOrmModule.forRootAsync({
    //   imports: [ConfigModule],
    //   useFactory: (config: ConfigService) => {
    //     return config.get('databaseRequisitionBranch');
    //   },
    //   inject: [ConfigService],
    // }),
    // OdooModule,
    // UsersModule,
    // OrdersModule,
    // StocksModule,
    // ProductsModule,
    // BranchModule,
    // RequisitionModule,
    // WarehouseModule,
    // LogsModule
    CustomersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
  // RequisitionLineService
})
export class AppModule {}
