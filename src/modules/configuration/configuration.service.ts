import { Injectable, Logger } from '@nestjs/common';
import { Connection } from 'typeorm';
import { UpdateConfigurationDto } from './dto/update-request.dto';
import { ConfigurationEntity } from './entities/configuration.entity';
import { ConfigurationRepository } from './repositories/configuration.repository';

@Injectable()
export class ConfigurationService {
  private logger = new Logger(ConfigurationService.name);

  constructor(
    private myposConnection: Connection,
    private configurationRepository: ConfigurationRepository,
  ) {}

  async getLastConfiguration(): Promise<ConfigurationEntity> {
    return this.configurationRepository.findOne();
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
