import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { PartnerService } from './partner.service';
import { CreatePartnerDto, InvoiceAddress, ShipAddress } from './dto/create-partner.dto';
import { UpdatePartnerDto, UpdateStatePartnerBranch } from './dto/update-partner.dto';

@Controller('v1/wholesale/partner')
export class PartnerController {
  constructor(private readonly partnerService: PartnerService) {}
  @Post('')
  async create(@Body() payload: CreatePartnerDto) {
    // console.log(payload);
    return await this.partnerService.createPartner(payload);
  }

  @Get('')
  async getPartner(
    @Query() query: { page: number; limit: number; filter: string; search: string }
  ) {
    const page = query?.page ? Number(query.page) : 1;
    const limit = query?.limit ? Number(query.limit) : 20;
    const skip = (page - 1) * limit;

    const [result, count] = await this.partnerService.getPartner(
      skip,
      limit,
      query?.filter,
      query?.search
    );
    return {
      page: page,
      limit: limit,
      total: Number(count),
      data: result,
    };
  }

  @Get('province')
  async getProvince() {
    return await this.partnerService.getProvince();
  }
  @Get(':partner_id/detail')
  async getPartnerById(@Param('partner_id') partnerId: string) {
    const result = await this.partnerService.getPartnerById(partnerId);
    return result;
  }
  @Get(':partner_id/branch')
  async getPartnerBranchById(@Param('partner_id') partnerId: string) {
    const result = await this.partnerService.getPartnerBranchById(partnerId);
    return result;
  }
  @Get(':province_code/district')
  async getDistrict(@Param('province_code') provinceCode: string) {
    return await this.partnerService.getDistrict(provinceCode);
  }

  @Get(':district_code/sub-district')
  async getSubDistrict(@Param('district_code') districtCode: string) {
    return await this.partnerService.getSubDistrict(districtCode);
  }
  @Patch('update/:partner_id/detail')
  async updatePartnerDetail(
    @Param('partner_id') partnerId: number,
    @Body() body: UpdatePartnerDto
  ) {
    const result = await this.partnerService.updatePartnerDetail(partnerId, body);
    return result;
  }
  @Patch('update/:partner_id/state')
  async updateStatePartner(
    @Param('partner_id') partnerId: number,
    @Body() body: UpdateStatePartnerBranch
  ) {
    const result = await this.partnerService.updateStatePartner(partnerId, body);
    return result;
  }
  // @Patch('invoice-address/:partner_id/add')
  // async addInvoiceAddress(@Param('partner_id') partnerId: number, @Body() body: InvoiceAddress) {
  //   const result = await this.partnerService.addInvoicePartnerBranchByPartnerCode(body, partnerId);
  //   return result;
  // }
  // @Patch('ship-address/:partner_id/add')
  // async addShipAddress(@Param('partner_id') partnerId: number, @Body() body: ShipAddress) {
  //   const result = await this.partnerService.addShipPartnerBranchByPartnerCode(body, partnerId);
  //   return result;
  // }

  // @Patch('update/:partner_id/:partner_branch_id/invoice-address')
  // async updateStateInvoiceAddress(
  //   @Param('partner_id') partnerId: number,
  //   @Param('partner_branch_id') partnerBranchId: string,
  //   @Body() body: UpdateStatePartnerBranch
  // ) {
  //   const result = await this.partnerService.updateStateInvoicePartner(
  //     partnerBranchId,
  //     partnerId,
  //     body
  //   );
  //   return result;
  // }
  // @Patch('update/:partner_id/:partner_branch_id/ship-address')
  // async updateStateShipAddress(
  //   @Param('partner_id') partnerId: number,
  //   @Param('partner_branch_id') partnerBranchId: string,
  //   @Body() body: UpdateStatePartnerBranch
  // ) {
  //   const result = await this.partnerService.updateStateShipPartner(
  //     partnerBranchId,
  //     partnerId,
  //     body
  //   );
  //   return result;
  // }
}
