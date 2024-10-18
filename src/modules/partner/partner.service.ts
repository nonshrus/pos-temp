import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Connection, Repository } from 'typeorm';
import { Partner } from './entities/partner.entity';
import { PartnerId } from './entities/partner-id.entity';
import { PartnerBranch } from './entities/partner-branch.entity';
import { CreatePartnerDto, InvoiceAddress } from './dto/create-partner.dto';
import { UpdatePartnerDto, UpdateStatePartnerBranch } from './dto/update-partner.dto';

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
      const checkDuplicate = await this.partnerEntity.findOne({ partn_code: payload.partn_code });
      if (checkDuplicate) {
        return {
          status: 400,
          message: 'duplicate partner code',
        };
      }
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
      return {
        status: 201,
        message: 'created',
      };
    } catch (error) {
      console.log(error);
    }
  }
  async updateStatePartner(partnerId: number, payload: UpdateStatePartnerBranch) {
    try {
      const data = await this.partnerEntity.findOne({ partn_id: partnerId });
      if (!data) {
        return {
          status: 400,
          message: 'not found partner',
        };
      } else {
        if (data.partn_active === payload.state.toUpperCase()) {
          return {
            status: 404,
            message: 'state is same',
          };
        } else {
          await this.partnerEntity.update(
            { partn_id: partnerId },
            { partn_active: payload.state.toUpperCase(), partn_update: new Date() }
          );
          await this.partnerBranchEntity.update(
            { partn_id: partnerId },
            { partn_brn_active: payload.state.toUpperCase(), partn_brn_update: new Date() }
          );
          await this.partnerIdEntity.update(
            { pid: partnerId },
            { pactive: payload.state.toUpperCase() }
          );
        }
        return {
          status: 201,
          message: 'partner state updated successfully',
        };
      }
    } catch (error) {
      throw new Error(error);
    }
  }
  async addInvoicePartnerBranchByPartnerCode(payload: InvoiceAddress, partnerId: number) {
    try {
      const data = await this.partnerBranchEntity.findOne({
        partn_id: partnerId,
        partn_brn_type: 'I',
      });
      if (!data) {
        const newData = { ...payload, partn_id: partnerId };
        await this.partnerBranchEntity.insert(newData);
        return {
          status: 201,
          message: 'created',
        };
      } else {
        payload.partn_brn_update = new Date();
        await this.partnerBranchEntity.update(
          { partn_id: partnerId, partn_brn_type: 'I' },
          payload
        );
        return {
          status: 201,
          message: 'updated',
        };
      }
    } catch (error) {
      throw new Error(error);
    }
  }
  async addShipPartnerBranchByPartnerCode(payload: InvoiceAddress, partnerId: number) {
    try {
      if (payload.partn_brn_id.length > 5) {
        return {
          status: 400,
          message: 'length of partn_brn_id is over',
        };
      }
      const data = await this.partnerBranchEntity.findOne({
        partn_id: partnerId,
        partn_brn_type: 'S',
      });
      if (!data) {
        payload.partn_brn_id = '99999' + payload.partn_brn_id;
        const newData = { ...payload, partn_id: partnerId };
        await this.partnerBranchEntity.insert(newData);
        return {
          status: 201,
          message: 'created',
        };
      } else {
        payload.partn_brn_update = new Date();
        payload.partn_brn_id = '99999' + payload.partn_brn_id;
        await this.partnerBranchEntity.update(
          { partn_id: partnerId, partn_brn_type: 'S' },
          payload
        );
        return {
          status: 201,
          message: 'updated',
        };
      }
    } catch (error) {
      throw new Error(error);
    }
  }
  async updateStateInvoicePartner(
    partnerBranchId: string,
    partnerId: number,
    payload: UpdateStatePartnerBranch
  ) {
    try {
      const data = await this.partnerBranchEntity.findOne({
        partn_id: partnerId,
        partn_brn_id: partnerBranchId,
      });
      if (data.partn_brn_active === payload.state) {
        return {
          status: 400,
          message: 'state is same',
        };
      } else {
        await this.partnerBranchEntity.update(
          { partn_id: partnerId, partn_brn_id: partnerBranchId },
          { partn_brn_active: payload.state, partn_brn_update: new Date() }
        );
        return {
          status: 201,
          message: 'invoice state updated successfully',
        };
      }
    } catch (error) {
      throw new Error(error);
    }
  }
  async updateStateShipPartner(
    partnerBranchId: string,
    partnerId: number,
    payload: UpdateStatePartnerBranch
  ) {
    try {
      const data = await this.partnerBranchEntity.findOne({
        partn_id: partnerId,
        partn_brn_id: partnerBranchId,
      });
      if (data.partn_brn_active === payload.state) {
        return {
          status: 400,
          message: 'state is same',
        };
      } else {
        await this.partnerBranchEntity.update(
          { partn_id: partnerId, partn_brn_id: partnerBranchId },
          { partn_brn_active: payload.state, partn_brn_update: new Date() }
        );
        return {
          status: 201,
          message: 'ship state updated successfully',
        };
      }
    } catch (error) {
      throw new Error(error);
    }
  }
  async updatePartnerDetail(partnerId: number, payload: UpdatePartnerDto) {
    try {
      payload.partn_update = new Date();
      const source = await this.partnerEntity.findOne({
        where: {
          partn_id: partnerId,
        },
      });
      console.log(source);
      const data = await this.partnerEntity.update(
        { partn_id: partnerId },
        {
          partn_code: payload.partn_code,
          partn_type: payload.partn_type,
          partn_group: payload.partn_group,
          title_code: payload.title_code,
          partn_fname: payload.partn_fname,
          partn_lname: payload.partn_lname,
          partn_pname: payload.partn_pname,
          partn_addno: payload.partn_addno,
          partn_alley: payload.partn_alley,
          partn_street: payload.partn_street,
          partn_moo: payload.partn_moo,
          tmbn_code: payload.tmbn_code,
          ampr_code: payload.ampr_code,
          prvn_code: payload.prvn_code,
          partn_telno: payload.partn_telno,
          partn_taxid: payload.partn_taxid,
          partn_bthd: payload.partn_bthd,
          partn_startdate: payload.partn_startdate,
          partn_cdlimit: payload.partn_cdlimit,
          partn_debt_balance: payload.partn_debt_balance,
          partn_cdterm: payload.partn_cdterm,
          score_aval: payload.score_aval,
          owner_code: payload.owner_code,
          partn_update: payload.partn_update,
          partn_active: payload.partn_active,
        }
      );
      console.log(data);
      if (payload?.partner_invoice) {
        payload.partner_invoice.partn_brn_update = new Date();
        await this.partnerBranchEntity.update(
          { partn_id: partnerId, partn_brn_id: payload.partner_invoice.partn_brn_id },
          payload.partner_invoice
        );
      }
      if (payload?.partner_ship) {
        payload.partner_ship.partn_brn_update = new Date();
        await this.partnerBranchEntity.update(
          { partn_id: partnerId, partn_brn_id: payload.partner_ship.partn_brn_id },
          payload.partner_ship
        );
      }

      if (data.affected === 1) {
        return {
          status: 201,
          message: 'updated',
        };
      } else {
        return {
          status: 400,
          message: 'bad request',
        };
      }
    } catch (error) {
      throw new Error(error);
    }
  }

  async getPartner(skip: number, limit: number, filter: string, search: string) {
    let whereClause = '';
    const queryParams = [];

    if (filter) {
      const splitFilter = filter.split('-');
      if (splitFilter.length === 2) {
        whereClause = `WHERE ${splitFilter[0]} = ?`;
        queryParams.push(splitFilter[1]);
      }
    }

    let searchClause = '';
    if (search) {
      if (isNaN(Number(search))) {
        searchClause = `CONCAT(title_code, ' ', partn_fname, ' ', partn_lname) LIKE ?`;
        queryParams.push(`%${search}%`);
      } else {
        searchClause = `partn_code LIKE ?`;
        queryParams.push(`%${search}%`);
      }
    }

    const combinedWhereClause = whereClause
      ? `${whereClause} ${search ? `AND ${searchClause}` : ''}`
      : search
      ? `WHERE ${searchClause}`
      : '';

    const countQuery = `
      SELECT COUNT(*) as total
      FROM partner
      ${combinedWhereClause}
    `;
    const totalResult = await this.myposConnection.query(countQuery, queryParams);
    const totalCount = totalResult[0].total;

    const query = `
      SELECT 
        partn_id AS id,
        partn_code AS code,
        CASE 
          WHEN title_code = '-' AND partn_fname = '-' AND partn_lname = '-' THEN '-'
          ELSE CONCAT(title_code, ' ', partn_fname, ' ', partn_lname)
        END AS name 
      FROM partner 
      ${combinedWhereClause}
      LIMIT ?, ?
    `;
    queryParams.push(skip, limit);

    const result = (await this.myposConnection.query(query, queryParams)) as {
      id: string;
      code: string;
      name: string;
    }[];

    return [result, totalCount];
  }

  async getPartnerById(partnerId: string) {
    const result = (await this.myposConnection.query(
      `SELECT * FROM partner WHERE partn_id = ${partnerId}`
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
  async getPartnerBranchById(partnerId: string) {
    const result = (await this.myposConnection.query(
      `SELECT * FROM partner_branch WHERE partn_id = ${partnerId}`
    )) as {
      partn_brn_type: string;
      partn_brn_id: string;
      partn_brn_name: string;
      partn_brn_addno: string;
      partn_brn_alley: string;
      partn_brn_street: string;
      partn_brn_moo: string;
      tmbn_code: string;
      ampr_code: string;
      prvn_code: string;
      partn_brn_telno: Date;
      partn_brn_update: string;
      partn_brn_active: string;
    }[];
    if (result.length !== 0) {
      return {
        status: 200,
        data: result,
      };
    } else {
      return {
        status: 404,
        message: 'not found',
      };
    }
  }
}
