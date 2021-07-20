import { Body, Get, Logger } from '@nestjs/common';
import { Param } from '@nestjs/common';
import { Put } from '@nestjs/common';
import { Controller } from '@nestjs/common';
import { ConfigurationService } from './configuration.service';
import { UpdateConfigurationDto } from './dto/update-request.dto';

@Controller('configuration')
export class ConfigurationController {
  private logger = new Logger(ConfigurationController.name);

  constructor(private configurationService: ConfigurationService) {}

  @Get('/current')
  async getLastConfiguration() {
    this.logger.log('current configuration');
    return this.configurationService.getLastConfiguration();
  }

  @Put('/:con_code')
  async updateConfiguration(
    @Param('con_code') con_code: string,
    @Body() updateConfigurationDto: UpdateConfigurationDto,
  ) {
    this.logger.log('update configuration ' + con_code);
    this.logger.log(
      'update configuration body ' + JSON.stringify(updateConfigurationDto),
    );
    return this.configurationService.updateConfiguration(
      con_code,
      updateConfigurationDto,
    );
  }
}
