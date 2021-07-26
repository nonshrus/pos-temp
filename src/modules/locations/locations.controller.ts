import { BadRequestException, Get, Logger, Param, Query } from '@nestjs/common';
import { Controller } from '@nestjs/common';
import { LocationsService } from './locations.service';

@Controller('locations')
export class LocationsController {
  private logger = new Logger(LocationsController.name);

  constructor(private locationService: LocationsService) {}

  @Get('/provinces')
  async getAllProvinces() {
    const provinces = await this.locationService.getAllProvinces();
    return {
      provinces: provinces,
    };
  }

  @Get('/provinces/search')
  async searchOneProvince(@Query('name') name: string) {
    const province = await this.locationService.getOneProvinceByName(name);
    return province;
  }

  @Get('/provinces/:province_code')
  async getOneProvince(
    @Param('province_code') province_code: string,
    @Query('name') name: string,
  ) {
    const province = await this.locationService.getOneProvince(province_code);
    return province;
  }

  @Get('/provinces/:province_code/amphures')
  async getAmphures(@Param('province_code') province_code: string) {
    const amphures = await this.locationService.getAmphuresWithProvince(
      province_code,
    );
    return { amphures: amphures };
  }

  @Get('/amphures')
  async getAllAmphur() {
    const amphures = await this.locationService.getAllAmphur();
    return {
      amphures: amphures,
    };
  }

  @Get('/amphures/search')
  async searchOneAmphur(@Query('name') name: string) {
    const amphure = await this.locationService.getOneAmphurByName(name);
    return amphure;
  }

  @Get('/amphures/:amphure_code')
  async getOneAmphur(@Param('amphure_code') amphure_code: string) {
    this.logger.log('get one amphur ' + amphure_code);
    const amphure = await this.locationService.getOneAmphur(amphure_code);
    return amphure;
  }

  @Get('/amphures/:amphure_code/tambones')
  async getTambones(@Param('amphure_code') amphure_code: string) {
    const tambones = await this.locationService.getTambonesWithAmphur(
      amphure_code,
    );
    return { tambones: tambones };
  }

  @Get('/tambones')
  async getAllTambon() {
    const tambones = await this.locationService.getAllTambon();
    return {
      tambones: tambones,
    };
  }

  @Get('/tambones/search')
  async searchOneTambones(
    @Query('name') name: string,
    @Query('zip_code') zip_code: string,
  ) {
    if (name) {
      const tambone = await this.locationService.getOneTambonByName(name);
      return tambone;
    }
    if (zip_code) {
      const tambone = await this.locationService.getOneTambonByZip(zip_code);
      const amphure = await this.locationService.getOneAmphur(
        tambone.ampr_code,
      );
      const province = await this.locationService.getOneProvince(
        amphure.prvn_code,
      );
      return {
        ...tambone,
        amphure: this.locationService.formatAmphur(amphure),
        province: this.locationService.formatProvince(province),
      };
    }

    throw new BadRequestException('Invalid');
  }

  @Get('/tambones/:tambon_code')
  async getOneTambon(@Param('tambon_code') tambon_code: string) {
    const tambone = await this.locationService.getOneTambon(tambon_code);
    return tambone;
  }
}
