import { Injectable } from '@nestjs/common';
import { CreateDepositDto } from './dto/create-deposit.dto';
import { UpdateDepositDto } from './dto/update-deposit.dto';
import { DepositHeaderRepository } from './repositories/deposit-header.repository';
import { DepositDetailRepository } from './repositories/deposit-detail.repository';
import { DepositHeader } from './entities/deposit-header.entity';
import { DepositDetail } from './entities/deposit-detail.entity';
import { Brackets, Connection } from 'typeorm';
import { CustomerRepository } from '../customers/repositories/customer.repository';

@Injectable()
export class DepositService {
  constructor(
    private readonly depositHeaderRepository: DepositHeaderRepository,
    private readonly depositDetailRepository: DepositDetailRepository,
    private readonly customerRepository: CustomerRepository,
    private readonly myposConnection: Connection
  ) {}
  async create(createDepositDto: CreateDepositDto) {
    const now = new Date();
    const yy = now.getFullYear().toString().slice(-2);
    const mm = (now.getMonth() + 1).toString().padStart(2, '0');
    const dd = now.getDate().toString().padStart(2, '0');
    const prefix = `DP-${yy}${mm}${dd}-`;

    const lastDeposit = await this.depositHeaderRepository
      .createQueryBuilder('deposit_header')
      .where('deposit_header.deposit_no LIKE :prefix', { prefix: `${prefix}%` })
      .orderBy('deposit_header.deposit_no', 'DESC')
      .getOne();

    let runningNumber = '00001';
    if (lastDeposit && lastDeposit.deposit_no) {
      // Extract the last 5 digits and increment
      const lastNumber = parseInt(lastDeposit.deposit_no.slice(-5), 10);
      runningNumber = (lastNumber + 1).toString().padStart(5, '0');
    }

    const newDepositNo = `${prefix}${runningNumber}`;
    const depositDetails = [];
    for (const item of createDepositDto.items) {
      const depositDetail = {
        deposit_no: newDepositNo,
        barcode: item.barcode,
        name: item.name,
        type: item.type,
        uom: item.uom,
        discount: item.discount,
        price: item.price,
        qty: item.qty,
      };
      depositDetails.push(depositDetail);
    }
    const depositHeader = {
      deposit_no: newDepositNo,
      customer_no: createDepositDto.customer_no,
      customer_name: createDepositDto.customer_name,
      warehouse_no: createDepositDto.warehouse_no,
      total_amount: createDepositDto.total_amount,
      current_amount: createDepositDto.current_amount - createDepositDto.deposit_total,
      deposit_total: createDepositDto.deposit_total,
      deposit_date: createDepositDto.deposit_date,
      deposit_payment_method: createDepositDto.deposit_payment_method,
      created_by: createDepositDto.created_by,
      created_at: now,
      updated_at: now,
      deposit_state: 'N',
      after_deposit_date: null,
      after_deposit_total: null,
      after_deposit_payment_method: null,
    };
    const queryRunner = this.myposConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      await queryRunner.manager.getRepository(DepositHeader).insert(depositHeader);
      await queryRunner.manager.getRepository(DepositDetail).insert(depositDetails);
      await queryRunner.commitTransaction();
      return { deposit_no: newDepositNo };
    } catch (error) {
      console.log(error);
      await queryRunner.rollbackTransaction();
      return {
        status: 400,
        message: 'create failed',
      };
    } finally {
      await queryRunner.release();
    }
  }

  async findOne(search: string) {
    const depositHeader = await this.depositHeaderRepository
      .createQueryBuilder('deposit_header')
      .where('deposit_header.deposit_state = :state', { state: 'N' })
      .andWhere(
        new Brackets((qb) => {
          qb.where('deposit_header.deposit_no LIKE :search', { search: `%${search}%` }).orWhere(
            'deposit_header.customer_no LIKE :search',
            { search: `%${search}%` }
          );
        })
      )
      .getOne();
    console.log(depositHeader);
    if (!depositHeader) {
      return { status: 404, message: 'Deposit not found' };
    }
    const items = await this.depositDetailRepository
      .createQueryBuilder('deposit_detail')
      .where('deposit_detail.deposit_no = :deposit_no', { deposit_no: depositHeader.deposit_no })
      .getMany();
    return {
      ...depositHeader,
      items,
    };
  }
  async findAll() {
    return this.depositHeaderRepository.find({
      where: { deposit_state: 'N' },
      order: { created_at: 'DESC' },
    });
  }
  update(id: number, updateDepositDto: UpdateDepositDto) {
    return `This action updates a #${id} deposit`;
  }

  remove(id: number) {
    return `This action removes a #${id} deposit`;
  }
}
