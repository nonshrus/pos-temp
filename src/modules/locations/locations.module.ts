import { Module } from '@nestjs/common';
import { LocationsService } from './locations.service';
import { LocationsController } from './locations.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProvinceRepository } from './repositories/province.repository';
import { AmphurRepository } from './repositories/amphur.repository';
import { TambonRepository } from './repositories/tambon.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProvinceRepository,
      AmphurRepository,
      TambonRepository,
    ]),
  ],
  providers: [LocationsService],
  controllers: [LocationsController],
})
export class LocationsModule {}
