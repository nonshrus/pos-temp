import { EntityRepository, Repository } from 'typeorm';
import { ProvinceEntity } from '../entities/province.entity';

@EntityRepository(ProvinceEntity)
export class ProvinceRepository extends Repository<ProvinceEntity> {}
