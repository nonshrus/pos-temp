import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DateHelper } from '../../helpers/date.helper';
import DateUtils from '../../utils/date';
import NumberUtils from '../../utils/number';
import { Connection, Not, QueryRunner } from 'typeorm';
import { BiDetailEntity } from '../bills/entities/bi-detail.entity';
import { BiHeaderEntity } from '../bills/entities/bi-header.entity';
import { BlDetailEntity } from '../bills/entities/bl-detail.entity';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { CustomersService } from '../customers/customers.service';
import { CustomerBranchEntity, CustomerEntity } from '../customers/entities';
import { BlDetailHistoryEntity } from '../order-sales/entities/bld-acc.entity';
import { BlHeaderHistoryEntity } from '../order-sales/entities/blh-acc.entity';
import { ProductsService } from '../products/products.service';
import { RunningService } from '../running/running.service';
import { WarehouseEntity } from '../warehouses/entities/warehouse.entity';
import { WarehousesService } from '../warehouses/warehouses.service';
import { CreateTaxInvoiceV1Dto, GetAllTaxInvoice } from './dto';
import { UpdateTaxInvoiceDto } from './dto/update-tax-invoice.dto';
import { BiDetailHistoryEntity } from './entities/bid-acc.entity';
import { BiHeaderHistoryEntity } from './entities/bih-acc.entity';
import { BiHeaderRepository } from './repositories/bi-detail.repository';
import { BiDetailRepository } from './repositories/bi-header.repository';

@Injectable()
export class InvoicesService {
  private logger = new Logger(InvoicesService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly biHeaderRepository: BiHeaderRepository,
    private readonly biDetailRepository: BiDetailRepository,
    private readonly productsService: ProductsService,
    private readonly warehousesService: WarehousesService,
    private readonly customersService: CustomersService,
    private readonly runningService: RunningService
  ) {}

  // getAllTaxInvoice({ skip, take } = { skip: 0, take: 10 }) {
  //   return this.biHeaderRepository.find({
  //     skip,
  //     take,
  //     order: { bidate: 'DESC' },
  //   });
  // }

  async getAllTaxInvoice(option: GetAllTaxInvoice = { page: 1, pageSize: 20 }) {
    const { page, pageSize, date, pos_no, warehouse_code, status } = option;

    const _offset = (page && (page - 1) * pageSize) || 0;
    const _limit = pageSize || 20;

    const queryBuilder = this.biHeaderRepository.createQueryBuilder('bi');
    // queryBuilder.select();
    queryBuilder.leftJoinAndSelect('bi.items', 'i');
    queryBuilder.leftJoin('i.product', 'product');
    queryBuilder.leftJoin('i.unit', 'unit');
    queryBuilder.addSelect('product.iprod');
    queryBuilder.addSelect('product.idesc');
    queryBuilder.addSelect('unit.untcode');
    queryBuilder.addSelect('unit.untdesc');
    if (warehouse_code) {
      queryBuilder.andWhere({ bitowhs: warehouse_code });
    }
    if (status) {
      queryBuilder.andWhere({ bistatus: status });
    }
    if (date) {
      queryBuilder.andWhere({ bidate: DateHelper.getDateTimeFormat00(new Date(date)) });
    }
    queryBuilder.orderBy('bi.bidate', 'DESC');
    queryBuilder.skip(_offset);
    queryBuilder.take(_limit);

    const result = await queryBuilder.getMany();

    if (pos_no) {
      return result.filter((item) => {
        const posNoInRow = item.bisono.substring(5, 6);
        this.logger.log('pos_no : ' + posNoInRow);
        return '' + pos_no === posNoInRow;
      });
    }

    return result;
  }

  getAllItemTaxInvoice() {
    return this.biDetailRepository.find();
  }

  getOneTaxInvoiceBySono(bino: string) {
    const params = { bino: bino };
    return this.biHeaderRepository.findOne(params, { relations: ['items'] });
  }

  getTaxInvoiceItems(taxInvoiceNo: string) {
    const params = { bino: taxInvoiceNo };
    return this.biDetailRepository.find(params);
  }

  async getTaxInvoiceWithItems(taxInvoiceNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;

    let [invoiceOrder, invoiceOrderItems] = await Promise.all([
      queryBuilder.findOne(BiHeaderEntity, {
        where: { bino: taxInvoiceNo },
      }),
      queryBuilder.find(BiDetailEntity, {
        where: { bino: taxInvoiceNo },
      }),
    ]);

    if (!invoiceOrder) {
      const [invoiceHistory, invoiceItemsHistory] = await Promise.all([
        queryBuilder.findOne(BiHeaderHistoryEntity, {
          where: { bino: taxInvoiceNo },
        }),
        queryBuilder.find(BiDetailHistoryEntity, {
          where: { bino: taxInvoiceNo },
        }),
      ]);

      invoiceOrder = invoiceHistory;
      invoiceOrderItems = invoiceItemsHistory;
    }

    if (!invoiceOrder) {
      throw new ForbiddenException(`Tax Invoice ${taxInvoiceNo} Not found`);
    }

    const [warehouse, customer, customerBranch] = await Promise.all([
      this.warehousesService.getWarehousePublic(invoiceOrder?.bitowhs),
      this.customersService.getOneCustomerPublic(invoiceOrder?.cstcode),
      this.customersService.getOneBranchesWithCustomerPublic(
        invoiceOrder?.cstcode,
        invoiceOrder?.cstbcode
      ),
    ]);

    const itemsWithProduct = await Promise.all(
      invoiceOrderItems.map(async (returnItem) => {
        const [product, unit] = await Promise.all([
          this.productsService.getProductWithBarcode(returnItem.iprod),
          this.productsService.getProductUnit(returnItem.untcode),
        ]);
        const productWithUnit = { iprod: product.iprod, idesc: product.idesc, unit };
        return { ...returnItem, product: productWithUnit };
      })
    );

    const result = {
      ...invoiceOrder,
      customer: customer,
      customer_branch: customerBranch,
      warehouse: warehouse,
      items: itemsWithProduct,
    };

    return result;
  }

  async countTaxInvoiceByWHSCode(
    warehouseCode: string,
    date = DateUtils.getDateTZAsiaBangkok()
  ): Promise<number> {
    const { count } = await this.biHeaderRepository
      .createQueryBuilder('bih')
      .select('count(bih.bih_pid)', 'count')
      .where('bih.bitowhs = :warehouseCode', { warehouseCode: warehouseCode })
      .where('DATE(bih.bidate) = :date', {
        date: date,
      })
      .getRawOne();
    return count;
  }

  async countTaxInvoiceByWHSCodeWithQueryRunner(
    queryRunner: QueryRunner,
    warehouseCode: string,
    date = DateUtils.getDateTZAsiaBangkok()
  ): Promise<number> {
    const { count } = await queryRunner.manager
      .createQueryBuilder(BiHeaderEntity, 'bih')
      .select('count(bih.bih_pid)', 'count')
      .where('bih.bitowhs = :warehouseCode', { warehouseCode: warehouseCode })
      .where('DATE(bih.bidate) = :date', {
        date: date,
      })
      .getRawOne();
    return count;
  }

  // update tax invoice
  async updateTaxInvoice(taxInvoiceNo: string, updateTaxInvoiceDto: UpdateTaxInvoiceDto) {
    this.logger.log('Start process update tax invoice ' + taxInvoiceNo);
    // const { pos_no, ...updateTaxInvoice } = updateTaxInvoiceDto;
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const params: Partial<BiHeaderEntity> = {};

      if (updateTaxInvoiceDto.username) params.biuname = updateTaxInvoiceDto.username;
      if (updateTaxInvoiceDto.term) params.bicdterm = updateTaxInvoiceDto.term;
      if (updateTaxInvoiceDto.remark) params.biremark = updateTaxInvoiceDto.remark;
      if (updateTaxInvoiceDto.customer_code) params.cstcode = updateTaxInvoiceDto.customer_code;
      if (updateTaxInvoiceDto.customer_branch_code)
        params.cstbcode = updateTaxInvoiceDto.customer_branch_code;

      params.biduedate = DateHelper.getDateTimeFormat();
      params.bitime = DateHelper.getTime();

      const resUpdateHeader = await queryRunner.manager.update(
        BiHeaderEntity,
        { bino: taxInvoiceNo },
        params
      );

      if (resUpdateHeader.affected < 1) {
        const resUpdateHeader = await queryRunner.manager.update(
          BiHeaderHistoryEntity,
          { bino: taxInvoiceNo },
          params
        );
        const headerAfterUpdate = await queryRunner.manager.findOne(
          BiHeaderHistoryEntity,
          {
            bino: taxInvoiceNo,
          },
          { relations: ['items'] }
        );

        await queryRunner.commitTransaction();
        return headerAfterUpdate;
      }

      const headerAfterUpdate = await queryRunner.manager.findOne(
        BiHeaderEntity,
        {
          bino: taxInvoiceNo,
        },
        { relations: ['items'] }
      );

      await queryRunner.commitTransaction();
      return headerAfterUpdate;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error.message);
      await queryRunner.rollbackTransaction();

      if (error.code === 'ER_DUP_ENTRY') {
        throw new BadRequestException('duplicate entity');
      }

      throw new InternalServerErrorException('something wrong');
    } finally {
      this.logger.log('end process update tax invoice ' + taxInvoiceNo);
      await queryRunner.release();
    }
  }

  // process tax invoice completed
  async completedTaxInvoice(taxInvoiceNo: string) {
    this.logger.log('Start process completed tax invoice ' + taxInvoiceNo);
    // const { pos_no, ...updateTaxInvoice } = updateTaxInvoiceDto;
    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      let [taxInvoice] = await Promise.all([
        queryRunner.manager.findOne(BiHeaderEntity, {
          bino: taxInvoiceNo,
        }),
      ]);

      if (!taxInvoice) {
        const [taxInvoiceHistory] = await Promise.all([
          queryRunner.manager.findOne(BiHeaderHistoryEntity, {
            bino: taxInvoiceNo,
          }),
        ]);

        taxInvoice = taxInvoiceHistory;
      }

      if (!taxInvoice) {
        throw new BadRequestException('Not Key to check tax invoice ' + taxInvoiceNo);
      }

      if (taxInvoice.bistatus === 'C') {
        this.logger.log('not process because tax invoice cancel');
        // let headerAfterUpdate = null;
        let [invoice] = await Promise.all([
          queryRunner.manager.findOne(
            BiHeaderEntity,
            {
              bino: taxInvoiceNo,
            },
            { relations: ['items'] }
          ),
        ]);

        if (!invoice) {
          const history = await queryRunner.manager.findOne(
            BiHeaderHistoryEntity,
            {
              bino: taxInvoiceNo,
            },
            { relations: ['items'] }
          );

          invoice = history;
        }

        // headerAfterUpdate = daily;

        // if (!headerAfterUpdate) headerAfterUpdate = history;

        return invoice;
      }

      this.logger.log('update tax invoice to link U');
      // TODO: add date time to update
      const prepareParamsHeader = { bistatus: 'U', bih_link: 'U' };
      const resUpdateHeader = await queryRunner.manager.update(
        BiHeaderEntity,
        { bino: taxInvoiceNo },
        prepareParamsHeader
      );
      if (resUpdateHeader.affected < 1) {
        await queryRunner.manager.update(
          BiHeaderHistoryEntity,
          { bino: taxInvoiceNo },
          prepareParamsHeader
        );
      }
      // this.logger.log('after update tax invoice');
      // this.logger.debug({ ...resUpdateHeader });
      this.logger.log('update item tax invoice to link');
      const prepareParamsDetail = { bid_link: 'U' };
      const resUpdateDetail = await queryRunner.manager.update(
        BiDetailEntity,
        { bino: taxInvoiceNo },
        prepareParamsDetail
      );

      // let headerAfterUpdate = null;
      // const [daily, history] = await Promise.all([
      //   queryRunner.manager.findOne(
      //     BiHeaderEntity,
      //     {
      //       bino: taxInvoiceNo,
      //     },
      //     { relations: ['items'] }
      //   ),
      //   queryRunner.manager.findOne(
      //     BiHeaderHistoryEntity,
      //     {
      //       bino: taxInvoiceNo,
      //     },
      //     { relations: ['items'] }
      //   ),
      // ]);

      // headerAfterUpdate = daily;

      // if (!headerAfterUpdate) headerAfterUpdate = history;

      let [headerAfterUpdate] = await Promise.all([
        queryRunner.manager.findOne(
          BiHeaderEntity,
          {
            bino: taxInvoiceNo,
          },
          { relations: ['items'] }
        ),
      ]);

      if (!headerAfterUpdate) {
        const history = await queryRunner.manager.findOne(
          BiHeaderHistoryEntity,
          {
            bino: taxInvoiceNo,
          },
          { relations: ['items'] }
        );

        headerAfterUpdate = history;
      }
      this.logger.log('update bino tax invoice to bl header');
      // อัพเดค bino ไปยัง bill
      const updated = DateHelper.getDateTimeNowFormat();
      const billUpdateParam: Partial<BlHeaderEntity> = {
        sobino: headerAfterUpdate.bino,
        soduedate: updated,
      };
      const billUpdateFilter = { sono: headerAfterUpdate.bisono };

      let billUpdated = await queryRunner.manager.update(
        BlHeaderEntity,
        billUpdateFilter,
        billUpdateParam
      );

      if (billUpdated.affected < 1) {
        billUpdated = await queryRunner.manager.update(
          BlHeaderHistoryEntity,
          billUpdateFilter,
          billUpdateParam
        );
      }
      this.logger.log('after update bino tax invoice to bl header');

      await queryRunner.commitTransaction();
      return headerAfterUpdate;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error.message);
      await queryRunner.rollbackTransaction();

      if (error.code === 'undefined') {
        throw new BadRequestException(error.message);
      }

      if (error.code === 'ER_DUP_ENTRY') {
        throw new BadRequestException('duplicate entity');
      }

      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 403) {
        throw new ForbiddenException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('something wrong');
    } finally {
      this.logger.log('end process update tax invoice ' + taxInvoiceNo);
      await queryRunner.release();
    }
  }

  async getTaxInvoiceRunningNo() {
    return this.myposConnection.query('CALL usp_document_running_bi()');
    // return this.myposConnection.query('EXEC procedures.usp_document_running_bi');
  }

  async createTaxInvoice(orderNo: string, createTaxInvoice: CreateTaxInvoiceV1Dto) {
    this.logger.log(`Order ${orderNo} ----> Create tax invoice <------`);
    const username = createTaxInvoice.username;
    const posNo = createTaxInvoice.pos_no || '1';
    const warehouseCode = createTaxInvoice.warehouse_code;

    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      let [order, orderItems] = await Promise.all([
        queryRunner.manager.findOne(BlHeaderEntity, { sono: orderNo }),
        queryRunner.manager.find(BlDetailEntity, {
          sono: orderNo,
          solinetype: Not('C'),
        }),
      ]);

      if (!order) {
        const [orderHistory, orderItemsHistory] = await Promise.all([
          queryRunner.manager.findOne(BlHeaderHistoryEntity, { sono: orderNo }),
          queryRunner.manager.find(BlDetailHistoryEntity, {
            sono: orderNo,
            solinetype: Not('C'),
          }),
        ]);
        order = orderHistory;
        orderItems = orderItemsHistory;
      }

      if (!order) {
        throw new BadRequestException(`Order ${order} Not Found`);
      }
      // this.logger.log({ ...orderItems });
      const fromBillWarehouseCode = order.sotowhs;

      const dateFormat = DateHelper.getDateFormatYYMMDD();
      const runningType = 'BI';
      const runningNo = await this.runningService.getRunningNo(warehouseCode, posNo, runningType);
      const runningNoFormat = NumberUtils.numberFormatPrefix0000(parseInt(runningNo));
      const whsCodeFormat = NumberUtils.numberFormatPrefix000(+warehouseCode);
      const nextBiNo = `BI${whsCodeFormat}${posNo}-${dateFormat}-${runningNoFormat}`;

      const currentDate = DateUtils.getDateTimeHasTime00();
      const currentDateTime = DateUtils.getDateTimeNowFormat();
      const currentTime = DateUtils.getCurrentTime();
      const currentCustomer = order.cstcode;
      const currentBranchCustomer = order.cstbcode;
      const fromBillNumber = order.sono;
      const fromBillDate = DateUtils.getDateTimeNowFormat(new Date(order.sodate));
      // amount
      const fromBillAmount = order.soamount;
      // Discount
      const fromBillDiscount = order.sodisc;
      const fromBillAfterDiscount = order.soafterdisc;
      const taxAmount = order.sotax;
      const productAmount = order.soprodamt;
      const taxInvoiceNetAmount = order.sonetamt;

      const mark = '-';

      const prepareParamsHeader = this.biHeaderRepository.create({
        bino: nextBiNo,
        bidate: currentDate,
        bitype: '1',
        cstcode: currentCustomer,
        cstbcode: currentBranchCustomer,
        birectype: order.sorectype,
        biamount: fromBillAmount,
        bidisc: fromBillDiscount,
        biafterdisc: fromBillAfterDiscount,
        biprodamt: productAmount,
        bitax: taxAmount,
        biduedate: currentDateTime,
        bitowhs: fromBillWarehouseCode,
        bisono: fromBillNumber,
        bisodate: fromBillDate,
        bistatus: 'N',
        biuname: username,
        bitime: currentTime,
        binetamt: taxInvoiceNetAmount,
        biremark: mark,
      });

      const resBiHeaderInsert = await queryRunner.manager.insert(
        BiHeaderEntity,
        prepareParamsHeader
      );
      // this.logger.log('after insert tax invoice');
      // const headerInsertId = resBiHeaderInsert.raw.insertId;

      // เตรียมข้อมูลรายงานไว้สร้าง
      const prepareParamsItems: BiDetailEntity[] = [];
      orderItems.forEach((item) => {
        const biDetail = this.biDetailRepository.create({
          // bih_pid: headerInsertId,
          bino: prepareParamsHeader.bino,
          biserlno: item.soserlno,
          iprod: item.iprod,
          biqty: item.soqty,
          bipricunit: item.sopricunit,
          bipricdisc: item.sopricdisc,
          bilineamt: item.solineamt,
          bicstunit: item.socstunit,
          untcode: item.untcode,
          untconv: item.untconv,
          qty: item.qty,
          bilinetype: item.solinetype,
          bidstatus: 'N',
        });

        prepareParamsItems.push(biDetail);
      });

      const resBiDetailInsert = await queryRunner.manager.insert(
        BiDetailEntity,
        prepareParamsItems
      );
      // this.logger.log('after insert items tax invoice');
      // const itemIds = resBiDetailInsert.generatedMaps.map((itemId) => {
      //   return itemId.bid_pid;
      // });

      // this.logger.debug({ ...itemIds });

      const newTaxInvoice = await queryRunner.manager.findOne(
        BiHeaderEntity,
        {
          bino: nextBiNo,
        },
        { relations: ['items'] }
      );
      this.logger.log(`Order ${orderNo} ----> New Tax invoice ${nextBiNo} <------`);
      await queryRunner.commitTransaction();
      return newTaxInvoice;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error.message);
      await queryRunner.rollbackTransaction();

      if (error.code === 'ER_DUP_ENTRY') {
        throw new BadRequestException('duplicate entity');
      }

      throw new InternalServerErrorException('something wrong');
    } finally {
      // this.logger.log('end process create new tax invoice from bill');
      this.logger.log(`Order ${orderNo} ----> Completed Create tax invoice <------`);
      await queryRunner.release();
    }
  }

  async cancelTaxInvoice(taxInvoiceNo: string) {
    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      let [invoice, invoiceItems] = await Promise.all([
        queryRunner.manager.findOne(BiHeaderEntity, { bino: taxInvoiceNo }),
        queryRunner.manager.find(BiDetailEntity, {
          bino: taxInvoiceNo,
          bilinetype: Not('C'),
        }),
      ]);

      if (!invoice) {
        const [invoiceHistory, invoiceItemsHistory] = await Promise.all([
          queryRunner.manager.findOne(BiHeaderHistoryEntity, { bino: taxInvoiceNo }),
          queryRunner.manager.find(BiDetailHistoryEntity, {
            bino: taxInvoiceNo,
            bilinetype: Not('C'),
          }),
        ]);

        invoice = invoiceHistory;
        invoiceItems = invoiceItemsHistory;
      }

      if (!invoice) {
        throw new ForbiddenException(`tax invoice ${taxInvoiceNo} is wrong`);
      }

      const params: Partial<BiHeaderEntity> = {};
      params.bistatus = 'C';

      await queryRunner.manager.update(BiHeaderEntity, { bino: taxInvoiceNo }, params);

      let response = await queryRunner.manager.findOne(
        BiHeaderEntity,
        {
          bino: taxInvoiceNo,
        },
        { relations: ['items'] }
      );

      if (response) {
        const responseFromHistory = await queryRunner.manager.findOne(
          BiHeaderHistoryEntity,
          {
            bino: taxInvoiceNo,
          },
          { relations: ['items'] }
        );

        response = responseFromHistory;
      }
      await queryRunner.commitTransaction();
      return response;
    } catch (error) {
      this.logger.error(error.code);
      this.logger.error(error.message);
      await queryRunner.rollbackTransaction();
      if (error.status === 400) {
        throw new BadRequestException(error.message);
      }

      if (error.status === 403) {
        throw new ForbiddenException(error.message);
      }

      if (error.status === 404) {
        throw new NotFoundException(error.message);
      }

      throw new InternalServerErrorException('something wrong');
    } finally {
      this.logger.log('end process cancel new tax invoice ' + taxInvoiceNo);
      await queryRunner.release();
    }
  }
}
