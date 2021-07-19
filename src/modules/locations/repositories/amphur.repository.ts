import { EntityRepository, Repository } from 'typeorm';
import { AmphurEntity } from '../entities/amphur.entity';

@EntityRepository(AmphurEntity)
export class AmphurRepository extends Repository<AmphurEntity> {}
