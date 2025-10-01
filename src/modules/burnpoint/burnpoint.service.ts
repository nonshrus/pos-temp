import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateBurnpointDto, ExchangePointLogDto } from './dto/create-burnpoint.dto';
import { UpdateBurnpointDto } from './dto/update-burnpoint.dto';
import { ItemPointRepository } from './repositories/item-point.repository';
import { Connection, In, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { ItemRepository } from '../items/repositories/item.repository';
import { Item } from './interfaces/item.interface';
import { CustomerRepository } from '../customers/repositories/customer.repository';
import { StockWMS } from './dto/stock-wms.dto';
import { InjectConnection } from '@nestjs/typeorm';
import { CustomerEntity } from '../customers/entities';
import { ExchangePointLogRepository } from './repositories/exchange-point-log.repository';
import { OrdersService } from '../order-sales/services/orders.service';
import { OrderSalesService } from '../order-sales/order-sales.service';
import { NumberHelper } from 'src/helpers/number.helper';
import { ItemsService } from '../items/items.service';
import { CreateSaleOrderItemDto } from '../order-sales/dto/create-sale-order-item.dto';
import { UpdateOrderItemDto } from '../order-sales/dto/update-sale-order-item.dto';
import { OrdersItemsService } from '../order-sales/services/orders-items.service';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';

@Injectable()
export class BurnpointService {
  constructor(
    private itempointRepository: ItemPointRepository,
    private itemRepository: ItemRepository,
    private customerRepository: CustomerRepository,
    private exchangePointLogRepository: ExchangePointLogRepository,
    @InjectConnection('wms_tj') private wmsConnection: Connection,
    private readonly ordersService: OrdersService,
    private readonly orderSalesService: OrderSalesService,
    private readonly itemsService: ItemsService,
    private readonly orderItemsService: OrdersItemsService,
    private readonly myposConnection: Connection,
    private readonly blHeaderRepository: BlHeaderRepository,
    private readonly blDetailRepository: BlHeaderRepository
  ) {}
  create(createBurnpointDto: CreateBurnpointDto) {
    return 'This action adds a new burnpoint';
  }

  async findProductByWarehouseCode(warehouseCode: string) {
    const date = new Date();
    const result = await this.itempointRepository.find({
      warehouse_code: warehouseCode,
      start_date: LessThanOrEqual(date),
      end_date: MoreThanOrEqual(date),
    });
    const barcode = result.map((item) => item.barcode);
    const productData = await this.itemRepository.find({
      where: { iprod: In(barcode) },
      relations: ['unit'],
    });
    const pointMap = new Map(result.map((item) => [item.barcode, item.item_point]));
    const mappedData = productData.map((item) => {
      return {
        barcode: item.iprod,
        name: item.idesc,
        uom: item.unit.untdesc,
        price: item.ipunit3,
        point: Number(pointMap.get(item.iprod)) ?? null,
      };
    });
    return mappedData;
  }
  async updatePointCustomer(
    items: Item[],
    customer: string,
    warehouseCode: string,
    cashier_code: string,
    cashier_name: string
  ) {
    let totalPoint = 0;
    if (!Array.isArray(items)) {
      throw new Error('items must be an array');
    }
    const customerData = await this.customerRepository.findOne({
      cstcode: customer,
    });
    if (!customerData) {
      throw new NotFoundException('customer not found');
    }
    for (const item of items) {
      totalPoint += item.point;
    }
    if (customerData.score_aval < totalPoint) {
      throw new BadRequestException('point not enough');
    }

    console.log('customerData', customerData);
    customerData.score_aval -= totalPoint;
    console.log('totalPoint', totalPoint);
    console.log('customerData', customerData);
    await this.customerRepository.save(customerData);
    const result = await this.sendDatatoWMS(
      items,
      warehouseCode,
      customerData,
      cashier_code,
      cashier_name
    );
    return {
      message: 'Customer points updated',
      score_aval: customerData.score_aval,
      bill: result?.bill,
    };
  }
  async findCustomerPoint(customer: string) {
    const customerData = await this.customerRepository.findOne({
      cstcode: customer,
    });
    return {
      point: +customerData.score_aval,
    };
  }
  async sendDatatoWMS(
    items: Item[],
    warehouseCode: string,
    customer: CustomerEntity,
    cashier_code: string,
    cashier_name: string
  ) {
    const queryRunner = this.myposConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    let billNo = '';
    try {
      const barcodes = items.map((item) => item.barcode);
      const costdata = await this.wmsConnection.query(
        `
      SELECT
        iprod as barcode,
        iacst as cost
      from
        item
      where
        iprod IN (${barcodes})
      `
      );
      const costMap = new Map(costdata.map((row: any) => [row.barcode, row.cost]));
      const stockData: StockWMS[] = [];
      const exchangePointLogData: ExchangePointLogDto[] = [];

      for (const item of items) {
        const currentDate = new Date();
        const utcPlus7Time = new Date(currentDate.getTime() + 7 * 60 * 60 * 1000);
        /// ตัด stock ผ่านการขายปกติ like deposit service

        // create bill header
        const billHeader = await this.orderSalesService.createOrder({
          username: cashier_code,
          warehouse_code: warehouseCode,
          pos_no: '1',
          customer_code: customer.cstcode,
          flag: 'H', // ประเภทการขาย (H=wholesale , P=retailsale/piece)
          customer_branch_code: '00000',
        });
        billNo = billHeader.sono;
        let sequence = 1;
        for (const item of items) {
          const nextSeqNo = NumberHelper.numberFormatPrefix000(sequence);
          const unit = await this.itemsService.getItemAndUnitByBarcode(item.barcode);
          const billDetail: CreateSaleOrderItemDto = {
            barcode: item.barcode,
            sale_qty: '1.00',
            line_type: 'T',
            price_discount: item.price || '0.00',
            unit_code: unit.untcode,
            unit_conversion: unit.unit.unitconv || 1,
          };
          const itemBill: UpdateOrderItemDto = {
            sale_qty: '1.00',
            line_type: 'T',
            price_discount: item.price || '0.00',
            unit_code: unit.untcode,
            unit_conversion: unit?.unit?.unitconv.toString() || '1.00',
          };
          await this.orderItemsService.addOrderItem(billHeader.sono, billDetail);
          await this.orderItemsService.updateOrderItem(billHeader.sono, nextSeqNo, itemBill);
          sequence++;
          const logData: ExchangePointLogDto = {
            exchange_date: utcPlus7Time.toISOString(),
            warehouse_no: warehouseCode,
            customer_no: customer.cstcode,
            customer_name: customer.cstname,
            cashier_code: cashier_code,
            cashier_name: cashier_name,
            barcode: item.barcode,
            name: item.name,
            point_used: item.point,
            uom: item.uom,
          };
          exchangePointLogData.push(logData);
        }
        await this.orderSalesService.summaryOrderV2(billHeader.sono);
        const paymentData = {
          amount_credit: '0.00',
          amount_transfer: '0.00',
          cash_received: '0.00',
          score_discount: '0.00',
          is_delivery: false,
        };
        await this.ordersService.paymentOrder(billHeader.sono, paymentData);
        const completeBill = await this.ordersService.completedOrder(billHeader.sono);
        await queryRunner.commitTransaction();
        if (completeBill) {
          await this.exchangePointLogRepository.insert(exchangePointLogData);
        }

        return {
          status: 200,
          message: 'burn point successfully',
          bill: completeBill.sono,
        };
      }
    } catch (error) {
      await queryRunner.rollbackTransaction();
      await this.blDetailRepository.delete({ sono: billNo });
      await this.blHeaderRepository.delete({ sono: billNo });
      return { status: 400, message: 'Deposit updated fail' };
    } finally {
      await queryRunner.release();
    }

    // async sendTransactionToWarehouseTuenjai(stockItems: StockWMS[]) {
    //   if (stockItems.length === 0) return false;

    //   const queryRunner = this.wmsConnection.createQueryRunner();
    //   await queryRunner.connect();
    //   await queryRunner.startTransaction();

    //   try {
    //     const currentDate = new Date();
    //     const utcPlus7Time = new Date(currentDate.getTime() + 7 * 60 * 60 * 1000);

    //     const filteredStockItems = stockItems.filter((record) => {
    //       return Object.values(record).every((value) => value !== undefined);
    //     });

    //     const values = filteredStockItems
    //       .map(
    //         (record) =>
    //           `('${record.itd_parcode}','${record.itd_fr_whsno}',
    //         '${record.itd_fr_locno}', '${record.itd_fr_shelfno}',
    //         '${record.itd_to_whsno}','${record.itd_to_locno}',
    //         '${record.itd_to_shelfno}','${record.itd_type}',
    //         '${record.itd_group}', '${utcPlus7Time.toISOString()}',
    //         '${record.itd_refno}','${record.itd_parno}', '${record.itd_desc}',
    //         '${record.itd_qty}', '${record.itd_costunit}',
    //         '${record.itd_status}')`
    //       )
    //       .join(', ');

    //     await queryRunner.query(
    //       `INSERT INTO itd (itd_parcode,itd_fr_whsno, itd_fr_locno, itd_fr_shelfno, itd_to_whsno, itd_to_locno, itd_to_shelfno,itd_type,itd_group, itd_datetime, itd_refno, itd_parno, itd_desc, itd_qty, itd_costunit,itd_status) VALUES ${values}`
    //     );

    //     await queryRunner.commitTransaction();
    //     return true;
    //   } catch (error) {
    //     await queryRunner.rollbackTransaction();
    //     throw error;
    //   } finally {
    //     await queryRunner.release();
    //   }
    // }
  }
}
