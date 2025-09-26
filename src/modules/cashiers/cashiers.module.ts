import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CashierHeaderEntity } from './entities/cashier-header.entity';
import { CashiersController } from './cashiers.controller';
import { CashiersService } from './cashiers.service';
import { UsersModule } from '../users/users.module';
import { BillsService } from '../bills/bills.service';
import { BillsModule } from '../bills/bills.module';
import { CashierReceiveRepository } from './repositories/cashier-receive.repository';
import { CashierHeaderRepository } from './repositories/cashier-header.repository';
import { CashierDetailRepository } from './repositories/cashier-detail.repository';
import { CashierShiftSurveyRepository } from './repositories/cashier-shift-survey.repository';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { BlDetailRepository } from '../bills//repositories/bl-detail.repository';
import { RtHeaderRepository } from '../order-returns/repositories/rt-header.repository';
import { RtDetailRepository } from '../order-returns/repositories/rt-detail.repository';
import { RunningOnlineRepository } from '../running/repositories/running-online.repository';
import { RunningModule } from '../running/running.module';
import { OrderSalesModule } from '../order-sales/order-sales.module';
import { LoginMobileRepository } from '../login-mobile/repositories/login-mobile.repository';
@Module({
  imports: [
    TypeOrmModule.forFeature([
      CashierHeaderRepository,
      CashierDetailRepository,
      CashierShiftSurveyRepository,
      BlHeaderRepository,
      BlDetailRepository,
      CashierReceiveRepository,
      RtHeaderRepository,
      RtDetailRepository,
      RunningOnlineRepository,
      LoginMobileRepository
    ]),
    UsersModule,
    BillsModule,
    RunningModule,
    OrderSalesModule,
  ],
  controllers: [CashiersController],
  providers: [CashiersService, BillsService],
})
export class CashiersModule {}
