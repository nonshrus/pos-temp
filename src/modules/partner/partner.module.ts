import { Module } from '@nestjs/common';
import { PartnerService } from './partner.service';
import { PartnerController } from './partner.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PartnerBranch } from './entities/partner-branch.entity';
import { PartnerId } from './entities/partner-id.entity';
import { Partner } from './entities/partner.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Partner, PartnerId, PartnerBranch])],
  controllers: [PartnerController],
  providers: [PartnerService],
})
export class PartnerModule {}
