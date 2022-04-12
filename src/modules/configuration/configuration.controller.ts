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
    this.logger.log('Get Current Configuration');
    return this.configurationService.getLastConfiguration();
  }

  @Put('/:con_code')
  async updateConfiguration(
    @Param('con_code') con_code: string,
    @Body() updateConfigurationDto: UpdateConfigurationDto,
  ) {
    this.logger.log('Change Configuration ' + con_code, { updateConfigurationDto });
    return this.configurationService.updateConfiguration(con_code, updateConfigurationDto);
  }
}
