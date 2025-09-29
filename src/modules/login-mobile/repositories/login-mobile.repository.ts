import { EntityRepository } from 'typeorm';
import { LoginMobileEntity } from '../entities/login-mobile.entity';
import { Repository } from 'typeorm/index.js';

@EntityRepository(LoginMobileEntity)
export class LoginMobileRepository extends Repository<LoginMobileEntity> {}
