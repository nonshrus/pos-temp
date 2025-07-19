import { Injectable } from '@nestjs/common';
import { CreateDepositDto } from './dto/create-deposit.dto';
import { UpdateDepositDto } from './dto/update-deposit.dto';
import { DepositHeaderRepository } from './repositories/deposit-header.repository';
import { DepositDetailRepository } from './repositories/deposit-detail.repository';
import { DepositHeader } from './entities/deposit-header.entity';
import { DepositDetail } from './entities/deposit-detail.entity';
import { Brackets, Connection } from 'typeorm';
import { CustomerRepository } from '../customers/repositories/customer.repository';
import { QueryDepositDto } from './dto/request.dto';
import { OrderSalesService } from '../order-sales/order-sales.service';
import { ItemsService } from '../items/items.service';
import { OrdersItemsService } from '../order-sales/services/orders-items.service';
import { CreateSaleOrderItemDto } from '../order-sales/dto/create-sale-order-item.dto';
import { OrdersService } from '../order-sales/services/orders.service';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { BlDetailEntity } from '../bills/entities/bl-detail.entity';
import { NumberHelper } from 'src/helpers/number.helper';
import { UpdateOrderItemDto } from '../order-sales/dto/update-sale-order-item.dto';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';

@Injectable()
export class DepositService {
  constructor(
    private readonly depositHeaderRepository: DepositHeaderRepository,
    private readonly depositDetailRepository: DepositDetailRepository,
    private readonly blHeaderRepository: BlHeaderRepository,
    private readonly myposConnection: Connection,
    private readonly orderSalesService: OrderSalesService,
    private readonly itemsService: ItemsService,
    private readonly orderItemsService: OrdersItemsService,
    private readonly ordersService: OrdersService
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
      current_amount: createDepositDto.total_amount - createDepositDto.deposit_total,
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
      .where(
        new Brackets((qb) => {
          qb.where('deposit_header.deposit_no LIKE :search', { search: `%${search}%` }).orWhere(
            'deposit_header.customer_no LIKE :search',
            { search: `%${search}%` }
          );
        })
      )
      .getOne();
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
  async findAll(query: QueryDepositDto) {
    const { limit, page, search, sort } = query;
    const take = limit ? parseInt(limit, 10) : 10;
    const skip = page ? (parseInt(page, 10) - 1) * take : 0;
    const order = sort ? sort.split(':') : ['deposit_date', 'DESC'];
    const [field, direction] = order;
    // const [key, value] = search ? search.split(':') : [null, null];
    const deposits = await this.depositHeaderRepository
      .createQueryBuilder('deposit_header')
      // .leftJoinAndSelect('deposit_header.items', 'deposit_detail')
      .select(['deposit_header.deposit_no'])
      .where('deposit_header.deposit_state = :state', { state: 'N' })
      .andWhere(
        new Brackets((qb) => {
          qb.where('deposit_header.deposit_no LIKE :search', { search: `%${search}%` }).orWhere(
            'deposit_header.customer_no LIKE :search',
            { search: `%${search}%` }
          );
        })
      )
      .orderBy(`deposit_header.${field}`, direction.toUpperCase() as 'ASC' | 'DESC')
      .take(take)
      .skip(skip)
      .getMany();
    return {
      data: deposits,
    };
  }
  async updateDeposit(updateDepositDto: UpdateDepositDto) {
    const queryRunner = this.myposConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    let billNo = '';
    try {
      const depositHeader = await queryRunner.manager.getRepository(DepositHeader).findOne({
        where: { deposit_no: updateDepositDto.deposit_no, deposit_state: 'N' },
        relations: ['items'],
      });
      if (!depositHeader) {
        await queryRunner.rollbackTransaction();
        return false;
      }
      depositHeader.after_deposit_total = +updateDepositDto.after_deposit_total;
      depositHeader.after_deposit_payment_method = updateDepositDto.after_deposit_payment_method;
      depositHeader.updated_at = new Date();
      depositHeader.after_deposit_date = new Date();
      depositHeader.deposit_state = 'F';
      await queryRunner.manager.getRepository(DepositHeader).save(depositHeader);

      // create bill header
      const billHeader = await this.orderSalesService.createOrder({
        username: depositHeader.created_by,
        warehouse_code: depositHeader.warehouse_no,
        pos_no: '1',
        customer_code: depositHeader.customer_no,
        flag: 'H', // ประเภทการขาย (H=wholesale , P=retailsale/piece)
        customer_branch_code: '00000',
      });
      billNo = billHeader.sono;
      // create bill detail
      let sequence = 1;
      for (const item of depositHeader.items) {
        const nextSeqNo = NumberHelper.numberFormatPrefix000(sequence);
        const unit = await this.itemsService.getItemAndUnitByBarcode(item.barcode);
        const billDetail: CreateSaleOrderItemDto = {
          barcode: item.barcode,
          sale_qty: Number(item.qty).toFixed(2),
          line_type: item.type,
          price_discount: '0.00',
          unit_code: unit.untcode,
          unit_conversion: unit.unit.unitconv || 1,
        };
        const itemBill: UpdateOrderItemDto = {
          sale_qty: item.qty.toFixed(2),
          line_type: item.type,
          price_discount: '0.00',
          unit_code: unit.untcode,
          unit_conversion: unit?.unit?.unitconv.toString() || '1.00',
        };
        await this.orderItemsService.addOrderItem(billHeader.sono, billDetail);
        await this.orderItemsService.updateOrderItem(billHeader.sono, nextSeqNo, itemBill);
        sequence++;
      }
      await this.orderSalesService.summaryOrderV2(billHeader.sono);
      let allCash = 0;
      let allTransfer = 0;
      if (depositHeader.deposit_payment_method === 'cash') {
        allCash += +depositHeader.deposit_total;
      } else if (depositHeader.deposit_payment_method === 'transfer') {
        allTransfer += +depositHeader.deposit_total;
      }
      if (depositHeader.after_deposit_payment_method === 'cash') {
        allCash += depositHeader.after_deposit_total;
      } else if (depositHeader.after_deposit_payment_method === 'transfer') {
        allTransfer += depositHeader.after_deposit_total;
      }
      const paymentData = {
        amount_credit: '0.00',
        amount_transfer: allTransfer.toFixed(2),
        cash_received: allCash.toFixed(2),
        score_discount: '0.00',
        is_delivery: false,
      };
      await this.ordersService.paymentOrder(billHeader.sono, paymentData);
      const completeBill = await this.ordersService.completedOrder(billHeader.sono);
      await queryRunner.commitTransaction();
      // const [foundOrder, foundOrderDetail] = await Promise.all([
      //   queryRunner.manager.findOne(BlHeaderEntity, { where: { sono: billHeader.sono } }),
      //   queryRunner.manager.find(BlDetailEntity, { where: { sono: billHeader.sono } }),
      // ]);
      return {
        status: 200,
        message: 'Deposit updated successfully',
        bill: completeBill,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      await this.blHeaderRepository.delete({ sono: billNo });
      return { status: 400, message: 'Deposit updated fail' };
    } finally {
      await queryRunner.release();
    }
  }

  remove(id: number) {
    return `This action removes a #${id} deposit`;
  }
}
