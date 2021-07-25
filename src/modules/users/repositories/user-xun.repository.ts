import { EntityRepository, Repository } from 'typeorm';
import { UserXunEntity } from '../entities/user-xun.entity';

@EntityRepository(UserXunEntity)
export class UserXunRepository extends Repository<UserXunEntity> {}
