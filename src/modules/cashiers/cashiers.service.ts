import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { BaseOptionParam } from 'src/common/query';
import { Connection, Repository } from 'typeorm';
import { CashierHeaderEntity } from './entities/cashier-header.entity';

@Injectable()
export class CashiersService {
  private logger = new Logger(CashiersService.name);

  constructor(
    private myposConnection: Connection,
    @InjectRepository(CashierHeaderEntity)
    private cashiersRepository: Repository<CashierHeaderEntity>,
  ) {}

  async getAllCashiers(
    option: BaseOptionParam = { take: 100 },
  ): Promise<CashierHeaderEntity[]> {
    return this.cashiersRepository.find(option);
  }

  // async getOneWarehouse(warehouseCode: string): Promise<WarehouseEntity> {
  //   return this.cashiersepository.findOne({ wmwhs: warehouseCode });
  // }

  // async searchWarehouseByCodeOrName(
  //   searchQuery: string,
  //   option: BaseOptionParam = { take: 10 },
  // ): Promise<any> {
  //   this.logger.log('search ' + searchQuery);
  //   const search = await this.warehousesRepository
  //     .createQueryBuilder('warehouse')
  //     .where('warehouse.wmwhs LIKE :wmwhs OR warehouse.wmdesc LIKE :wmdesc ', {
  //       wmwhs: '%' + searchQuery + '%',
  //       wmdesc: '%' + searchQuery + '%',
  //     })
  //     .take(option.take)
  //     .getMany();
  //   return search;
  // }

  // async countAllWarehouses(): Promise<number> {
  //   return this.warehousesRepository.count();
  // }
}
