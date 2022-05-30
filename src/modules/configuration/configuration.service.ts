import { Injectable, Logger } from '@nestjs/common';
import { Connection } from 'typeorm';
import { CouponConfigEntity } from '../coupons/entities/coupon-config.entity';
import { CustomerCouponsService } from '../customers/customer-coupons.service';
import { UpdateConfigurationDto } from './dto/update-request.dto';
import { ConfigurationEntity } from './entities/configuration.entity';
import { ConfigurationRepository } from './repositories/configuration.repository';

@Injectable()
export class ConfigurationService {
  private logger = new Logger(ConfigurationService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly configurationRepository: ConfigurationRepository,
  ) {}

  async getLastConfiguration(): Promise<ConfigurationEntity> {
    return this.configurationRepository.findOne();
  }

  async getConfigCoupon() {
    const minBuy = await this.myposConnection.manager
      .createQueryBuilder<{ min_buy: string }>(CouponConfigEntity, 'cc')
      .select(['cc.min_buy'])
      .getOne();
    return parseFloat(minBuy?.min_buy) || 0.0;
  }

  async updateConfiguration(
    conCode: string,
    updateConfigurationDto: UpdateConfigurationDto,
  ): Promise<any> {
    const update: ConfigurationEntity = {
      con_code: conCode,
      ...updateConfigurationDto,
    };
    return this.configurationRepository.save(update);
  }
}
