import { Injectable } from '@nestjs/common';
import { Connection, QueryRunner } from 'typeorm';
import { CustomerEntity } from '../entities';
import { CustomerRepository } from '../repositories/customer.repository';

@Injectable()
export class MembersReferenceService {
  constructor(
    private readonly myposConnection: Connection,
    private readonly customerRepository: CustomerRepository
  ) {}

  getAllMembersReferenced(queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection;
    return queryBuilder
      .createQueryBuilder(CustomerEntity, 'member')
      .where(`(member.ref_mem_code IS NOT NULL OR member.ref_mem_code != '')`)
      .getMany();
  }

  getMemberReferenced(memberCode: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection;
    return queryBuilder
      .createQueryBuilder(CustomerEntity, 'member')
      .where(`member.ref_mem_code = :member_code`, { member_code: memberCode })
      .getOne();
  }

  existMemberReferenced(memberCode: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection;
    return queryBuilder
      .createQueryBuilder(CustomerEntity, 'member')
      .where(`member.ref_mem_code = :member_code`, { member_code: memberCode })
      .getOne();
  }

  async isExistMemberReferenced(memberCode: string) {
    const exist = await this.customerRepository
      .createQueryBuilder('member')
      .select(`member.cstcode`, `member_code`)
      .where(`member.ref_mem_code = :member_code`, { member_code: memberCode })
      .getRawOne<{ member_code: string }>();

    if (!exist?.member_code) {
      return false;
    }
    return true;
  }
}
