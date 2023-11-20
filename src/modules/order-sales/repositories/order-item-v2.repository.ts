import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
// TODO: rewrite repository
// import { BlDetailEntity } from 'src/modules/bills/entities/bl-detail.entity';
// import { Repository } from 'typeorm';

// @Injectable()
// export class OrderItemV2Repository extends Repository<BlDetailEntity> {
//   constructor(
//     @InjectRepository(BlDetailEntity)
//     repository: Repository<BlDetailEntity>
//   ) {
//     // super()
//     super(repository.target, repository.manager, repository.queryRunner);
//   }
// }
