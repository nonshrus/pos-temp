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
    const result = (await this.myposConnection.query(
      `SELECT prvn_code as province_code ,prvn_name as province_name FROM province WHERE prvnactive = 'Y' AND prvn_code != '00' `
    )) as {
      province_code: string;
      province_name: string;
    }[];
    return { data: result };
  }

  async getDistrict(provinceCode: string) {
    const result = (await this.myposConnection.query(
      `SELECT ampr_code AS district_code,ampr_name as district_name FROM amphur WHERE ampractive = 'Y' AND prvn_code = ${provinceCode} AND prvn_code != '00'`
    )) as {
      district_code: string;
      district_name: string;
    }[];
    return { data: result };
  }

  async getSubDistrict(districtCode: string) {
    const result = (await this.myposConnection.query(
      `SELECT tmbn_code AS sub_district_code,tmbn_name AS sub_district_name ,tmbn_zipcode AS zip_code FROM tambon WHERE tmbnactive = 'Y' AND ampr_code = ${districtCode} AND ampr_code != '00'`
    )) as {
      sub_district_code: string;
      sub_district_name: string;
      zip_code: string;
    }[];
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

  async getPartner(skip: number, limit: number, filter: string) {
    const splitFilter = filter.split('-');
    let where = '';
    if (splitFilter[0] && splitFilter[1]) {
      where = `WHERE ${splitFilter[0]} = ${splitFilter[1]}`;
    }
    let result = (await this.myposConnection.query(
      `SELECT 
        partn_id as id ,
        CASE 
            WHEN title_code = '-' AND partn_fname = '-' AND partn_lname = '-' THEN '-'
            ELSE title_code || ' ' || partn_fname || ' ' || partn_lname 
        END AS name 
       FROM partner ${where}`
    )) as {
      id: string;
      name: string;
    }[];
    return [result.slice(skip, limit + skip), result.length];
  }

  async getPartnerByCode(partnerCode: string) {
    const result = (await this.myposConnection.query(
      `SELECT * FROM partner WHERE partn_code = ${partnerCode}`
    )) as {
      partn_code: string;
      partn_type: string;
      partn_group: string;
      title_code: string;
      partn_fname: string;
      partn_lname: string;
      partn_pname: string;
      partn_addno: string;
      partn_alley: string;
      partn_street: string;
      partn_moo: string;
      tmbn_code: string;
      ampr_code: string;
      prvn_code: string;
      partn_telno: string;
      partn_taxid: string;
      partn_bthd: Date;
      partn_startdate: Date;
      partn_cdlimit: number;
      partn_debt_balance: number;
      partn_cdterm: number;
      score_aval: number;
      owner_code: string;
      partn_update: Date;
      partn_active: string;
    }[];
    if (result[0]) {
      return {
        status: 200,
        data: result[0],
      };
    } else {
      return {
        status: 404,
        message: 'not found',
      };
    }
  }
}
