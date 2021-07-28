import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemsModule } from '../items/items.module';
import { BillsController } from './bills.controller';
import { BillsService } from './bills.service';
import { BlDetailRepository } from './repositories/bl-detail.repository';
import { BlHeaderRepository } from './repositories/bl-header.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([BlHeaderRepository, BlDetailRepository]),
    ItemsModule,
  ],
  controllers: [BillsController],
  providers: [BillsService],
})
export class BillsModule {}
