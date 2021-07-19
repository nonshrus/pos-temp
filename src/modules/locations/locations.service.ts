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

  async getOneProvinceByName(name: string) {
    const province = await this.provinceRepository
      .createQueryBuilder('province')
      .where('province.prvn_name like :prvn_name', { prvn_name: `%${name}%` })
      .getOne();
    return province;
    // return this.provinceRepository.findOne({ prvn_name: name });
  }

  async getAmphuresWithProvince(provinceCode: string) {
    return this.amphurRepository.find({ prvn_code: provinceCode });
  }

  async getOneAmphur(amphurCode: string) {
    return this.amphurRepository.findOne({ ampr_code: amphurCode });
  }

  async getOneAmphurByName(name: string) {
    const amphur = await this.amphurRepository
      .createQueryBuilder('amphur')
      .where('amphur.ampr_name like :ampr_name', { ampr_name: `%${name}%` })
      .getOne();
    return amphur;
    // return this.amphurRepository.findOne({ ampr_name: name });
  }

  async getTambonesWithAmphur(amphurCode: string) {
    return this.tambonRepository.find({ ampr_code: amphurCode });
  }

  async getOneTambon(tambonCode: string) {
    return this.tambonRepository.findOne({ tmbn_code: tambonCode });
  }

  async getOneTambonByName(name: string) {
    const tambone = await this.tambonRepository
      .createQueryBuilder('tambon')
      .where('tambon.tmbn_name like :tmbn_name', { tmbn_name: `%${name}%` })
      .getOne();
    return tambone;
    // return this.tambonRepository.findOne({ tmbn_name: name });
  }

  async getOneTambonByZip(zipCode: string) {
    return this.tambonRepository.findOne({ tmbn_zipcode: zipCode });
  }
}
