import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Connection, Repository } from 'typeorm';
import { Partner } from './entities/partner.entity';
import { PartnerId } from './entities/partner-id.entity';
import { PartnerBranch } from './entities/partner-branch.entity';
import { CreatePartnerDto, InvoiceAddress } from './dto/create-partner.dto';
import { create } from 'domain';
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
  async updateStatePartner(partnerId: number, payload: UpdateStatePartnerBranch) {
    try {
      const data = await this.partnerEntity.findOne({ partn_id: partnerId });
      if (!data) {
        return {
          status: 400,
          message: 'not found partner',
        };
      } else {
        if (data.partn_active === payload.state) {
          return {
            status: 404,
            message: 'state is same',
          };
        } else {
          await this.partnerEntity.update(
            { partn_id: partnerId },
            { partn_active: payload.state, partn_update: new Date() }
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
        partn_brn_id: payload.partn_brn_id,
      });
      if (data) {
        return {
          status: 400,
          message: 'Invoice address is already',
        };
      } else {
        const newData = { ...payload, partn_id: partnerId };
        await this.partnerBranchEntity.insert(newData);
        return {
          status: 201,
          message: 'created',
        };
      }
    } catch (error) {
      throw new Error(error);
    }
  }
  async addShipPartnerBranchByPartnerCode(payload: InvoiceAddress, partnerId: number) {
    try {
      const data = await this.partnerBranchEntity.findOne({
        partn_id: partnerId,
        partn_brn_id: '99999' + payload.partn_brn_id,
      });
      if (data) {
        return {
          status: 400,
          message: 'Ship address is already',
        };
      } else {
        payload.partn_brn_id = '99999' + payload.partn_brn_id;
        const newData = { ...payload, partn_id: partnerId };
        await this.partnerBranchEntity.insert(newData);
        return {
          status: 201,
          message: 'created',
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
      const data = await this.partnerEntity.update({ partn_id: partnerId }, payload);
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
}
