import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Connection, Repository } from 'typeorm';
import { Partner } from './entities/partner.entity';
import { PartnerId } from './entities/partner-id.entity';
import { PartnerBranch } from './entities/partner-branch.entity';
import { CreatePartnerDto } from './dto/create-partner.dto';

@Injectable()
export class PartnerService {
  constructor(
    private readonly myposConnection: Connection,
    @InjectRepository(Partner)
    private partnerEntity: Repository<Partner>,
    @InjectRepository(PartnerId)
    private partnerIdEntity: Repository<PartnerId>,
    @InjectRepository(PartnerBranch)
    private partnerBranchEntity: Repository<PartnerBranch>
  ) {}
  async getProvince() {
    const result = await this.myposConnection.query(
      `SELECT prvn_code as province_code ,prvn_name as province_name FROM province WHERE prvnactive = 'Y' AND prvn_code != '00' `
    );
    return { data: result };
  }

  async getDistrict(provinceCode: string) {
    const result = await this.myposConnection.query(
      `SELECT ampr_code AS district_code,ampr_name as district_name FROM amphur WHERE ampractive = 'Y' AND prvn_code = ${provinceCode} AND prvn_code != '00'`
    );
    return { data: result };
  }

  async getSubDistrict(districtCode: string) {
    const result = await this.myposConnection.query(
      `SELECT tmbn_code AS district_code,tmbn_name AS district_name ,tmbn_zipcode AS zip_code FROM tambon WHERE tmbnactive = 'Y' AND ampr_code = ${districtCode} AND ampr_code != '00'`
    );
    return { data: result };
  }
  async createPartner(payload: CreatePartnerDto) {
    try {
      // console.log(payload);
      const partner = this.partnerEntity.create(payload);
      const partnerData = await this.partnerEntity.save(partner);
      if (partnerData) {
        if (!!payload.partner_invoice) {
          const data = { ...payload.partner_invoice, partn_id: +partnerData.partn_id };
          await this.partnerBranchEntity.insert(data);
        }
        if (!!payload.partner_ship) {
          payload.partner_ship.partn_brn_id = '99999' + payload.partner_ship.partn_brn_id;
          const data = { ...payload.partner_ship, partn_id: +partnerData.partn_id };
          await this.partnerBranchEntity.insert(data);
        }
      }
    } catch (error) {
      console.log(error);
    }
  }
}
