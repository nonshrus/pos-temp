import { Module } from '@nestjs/common';
import { ExchangeLogService } from './exchange-log.service';
import { ExchangeLogController } from './exchange-log.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExchangeLogRepository } from './repositories/exchange-log.repository';
@Module({
  controllers: [ExchangeLogController],
  providers: [ExchangeLogService],
  imports: [TypeOrmModule.forFeature([ExchangeLogRepository])],
})
export class ExchangeLogModule {}
