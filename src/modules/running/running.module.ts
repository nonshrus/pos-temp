import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RunningOnlineRepository } from './repositories/running-online.repository';
import { RunningController } from './running.controller';
import { RunningService } from './running.service';

@Module({
  imports: [TypeOrmModule.forFeature([RunningOnlineRepository])],
  controllers: [RunningController],
  providers: [RunningService],
  exports: [RunningService],
})
export class RunningModule {}
