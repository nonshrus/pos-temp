import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';
import { CustomerBranchRepository } from './repositories/customer-branch.repository';
import { CustomerRepository } from './repositories/customer.repository';
import { CustomerBranchesService } from './services/customer-branches/customer-branches.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([CustomerRepository, CustomerBranchRepository]),
  ],
  controllers: [CustomersController],
  providers: [CustomersService, CustomerBranchesService],
})
export class CustomersModule {}
