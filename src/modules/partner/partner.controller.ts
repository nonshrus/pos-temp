import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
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

  @Get('')
  async getPartner(@Query() query: { page: number; limit: number; filter: string }) {
    const page = query?.page ? Number(query.page) : 1;
    const limit = query?.limit ? Number(query.limit) : 20;
    const skip = (page - 1) * limit;

    const [result, count] = await this.partnerService.getPartner(skip, limit, query?.filter);
    return {
      page: page,
      limit: limit,
      total: count,
      data: result,
    };
  }

  @Get(':partner_code/detail')
  async getPartnerByCode(@Param('partner_code') partnerCode: string) {
    const result = await this.partnerService.getPartnerByCode(partnerCode);
    return result;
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
