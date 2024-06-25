import { Injectable } from '@nestjs/common';
import { Connection } from 'typeorm';

@Injectable()
export class PartnerService {
  constructor(private readonly myposConnection: Connection) {}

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
}
