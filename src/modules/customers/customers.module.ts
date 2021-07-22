import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';
import { CustomerAgeRepository } from './repositories/customer-age.repository';
import { CustomerBranchRepository } from './repositories/customer-branch.repository';
import { CustomerGenderRepository } from './repositories/customer-gender.repository';
import { CustomerGroupRepository } from './repositories/customer-group.repository';
import { CustomerOccupationRepository } from './repositories/customer-occupation.repository';
import { CustomerReligionRepository } from './repositories/customer-religion.entity';
import { CustomerTitleRepository } from './repositories/customer-title.repository';
import { CustomerTypeRepository } from './repositories/customer-type.repository';
import { CustomerRepository } from './repositories/customer.repository';
import { CustomerBranchesService } from './services/customer-branches/customer-branches.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CustomerRepository,
      CustomerBranchRepository,
      CustomerAgeRepository,
      CustomerGenderRepository,
      CustomerGroupRepository,
      CustomerOccupationRepository,
      CustomerReligionRepository,
      CustomerTitleRepository,
      CustomerTypeRepository,
    ]),
  ],
  controllers: [CustomersController],
  providers: [CustomersService, CustomerBranchesService],
})
export class CustomersModule {}
