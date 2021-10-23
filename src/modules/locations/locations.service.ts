import { Injectable, Logger } from '@nestjs/common';
import { Connection } from 'typeorm';
import { AmphurEntity } from './entities/amphur.entity';
import { ProvinceEntity } from './entities/province.entity';
import { TambonEntity } from './entities/tambon.entity';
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
      .where('province.prvn_name = :prvn_name', { prvn_name: name })
      .select(['province.prvn_code', 'province.prvn_name'])
      .getOne();

    return province;
  }

  async getAllAmphur() {
    return this.amphurRepository.find();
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
      .where('amphur.ampr_name = :ampr_name', { ampr_name: name })
      .select(['amphur.ampr_code', 'amphur.ampr_name', 'amphur.prvn_code'])
      .getOne();

    return amphur;
  }

  async getTambonesWithAmphur(amphurCode: string) {
    return this.tambonRepository.find({ ampr_code: amphurCode });
  }

  async getAllTambon() {
    return this.tambonRepository.find();
  }

  async getOneTambon(tambonCode: string) {
    return this.tambonRepository.findOne({ tmbn_code: tambonCode });
  }

  async getOneTambonByName(name: string) {
    const tambone = await this.tambonRepository
      .createQueryBuilder('tambon')
      .where('tambon.tmbn_name = :tmbn_name', { tmbn_name: name })
      .select([
        'tambon.tmbn_code',
        'tambon.tmbn_name',
        'tambon.tmbn_zipcode',
        'tambon.ampr_code',
      ])
      .getOne();
    return tambone;
  }

  async getAllTambonsByName(name: string) {
    const tambone = await this.tambonRepository
      .createQueryBuilder('tambon')
      .where('tambon.tmbn_name = :tmbn_name', { tmbn_name: name })
      .select([
        'tambon.tmbn_code',
        'tambon.tmbn_name',
        'tambon.tmbn_zipcode',
        'tambon.ampr_code',
        'tambon.amphur.ampr_name',
      ])
      .getMany();
    return tambone;
  }

  async getOneTambonByZip(zipCode: string) {
    const tambone = await this.tambonRepository
      .createQueryBuilder('tambon')
      .where('tambon.tmbn_zipcode = :tmbn_zipcode', {
        tmbn_zipcode: zipCode,
      })
      .select([
        'tambon.tmbn_code',
        'tambon.tmbn_name',
        'tambon.tmbn_zipcode',
        'tambon.ampr_code',
      ])
      .getOne();
    return tambone;
  }

  formatProvinceList(provinces: ProvinceEntity[]) {
    return provinces.map((province) => this.formatProvince(province));
  }

  formatProvince(province: ProvinceEntity) {
    return {
      prvn_code: province.prvn_code,
      prvn_name: province.prvn_name,
    };
  }

  formatAmphursList(amphurs: AmphurEntity[]) {
    return amphurs.map((amphur) => this.formatAmphur(amphur));
  }

  formatAmphur(amphur: AmphurEntity) {
    return {
      ampr_code: amphur.ampr_code,
      ampr_name: amphur.ampr_name,
      prvn_code: amphur.prvn_code,
    };
  }

  formatTambonList(tambons: TambonEntity[]) {
    return tambons.map((tambon) => this.formatTambon(tambon));
  }

  formatTambon(tambon: TambonEntity) {
    return {
      tmbn_code: tambon.tmbn_code,
      tmbn_name: tambon.tmbn_name,
      tmbn_zipcode: tambon.tmbn_zipcode,
      ampr_code: tambon.ampr_code,
    };
  }
}
