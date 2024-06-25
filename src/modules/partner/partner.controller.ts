import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { PartnerService } from './partner.service';
import { CreatePartnerDto } from './dto/create-partner.dto';

@Controller('v1/wholesale/partner')
export class PartnerController {
  constructor(private readonly partnerService: PartnerService) {}
  @Post('')
  async create(@Body() payload: CreatePartnerDto) {
    console.log(payload);
    return await this.partnerService.createPartner(payload);
  }
  @Get('province')
  async getProvince() {
    return await this.partnerService.getProvince();
  }

  @Get(':province_code/district')
  async getDistrict(@Param('province_code') provinceCode: string) {
    return await this.partnerService.getDistrict(provinceCode);
  }

  @Get(':district_code/sub-district')
  async getSubDistrict(@Param('district_code') districtCode: string) {
    return await this.partnerService.getSubDistrict(districtCode);
  }
}
