import { Injectable, Logger } from '@nestjs/common';
import { Connection } from 'typeorm';
import { AmphurRepository } from './repositories/amphur.repository';
import { ProvinceRepository } from './repositories/province.repository';
import { TambonRepository } from './repositories/tambon.repository';

@Injectable()
export class LocationsService {
  private logger = new Logger(LocationsService.name);

  constructor(
    private myposConnection: Connection,
    private provinceRepository: ProvinceRepository,
    private amphurRepository: AmphurRepository,
    private tambonRepository: TambonRepository,
  ) {}

  async getAllProvinces() {
    return this.provinceRepository.find();
  }

  async getOneProvince(provinceCode: string) {
    return this.provinceRepository.findOne({ prvn_code: provinceCode });
  }

  async getAmphuresWithProvince(provinceCode: string) {
    return this.amphurRepository.find({ prvn_code: provinceCode });
  }

  async getOneAmphur(amphurCode: string) {
    return this.amphurRepository.findOne({ ampr_code: amphurCode });
  }

  async getTambonesWithAmphur(amphurCode: string) {
    return this.tambonRepository.find({ ampr_code: amphurCode });
  }

  async getOneTambon(tambonCode: string) {
    return this.tambonRepository.findOne({ tmbn_code: tambonCode });
  }
}
