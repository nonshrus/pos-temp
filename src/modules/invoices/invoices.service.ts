import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import DateUtils from 'src/utils/date';
import NumberUtils from 'src/utils/number';
import { Connection, Not, QueryRunner } from 'typeorm';
import { BiDetailEntity } from '../bills/entities/bi-detail.entity';
import { BiHeaderEntity } from '../bills/entities/bi-header.entity';
import { BlDetailEntity } from '../bills/entities/bl-detail.entity';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { BlDetailRepository } from '../bills/repositories/bl-detail.repository';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { CompletedTaxInvoiceDto } from './dto/completed-tax-invoice.dto';
import { CreateTaxInvoice } from './dto/create-tax-invoice.dto';
import { UpdateTaxInvoice } from './dto/update-tax-invoice.dto';
import { BiHeaderRepository } from './repositories/bi-detail.repository';
import { BiDetailRepository } from './repositories/bi-header.repository';

@Injectable()
export class InvoicesService {
  private logger = new Logger(InvoicesService.name);

  constructor(
    private myposConnection: Connection,
    private blHeaderRepository: BlHeaderRepository,
    private blDetailRepository: BlDetailRepository,
    private biHeaderRepository: BiHeaderRepository,
    private biDetailRepository: BiDetailRepository,
  ) {}

  getAllTaxInvoice({ skip, take } = { skip: 0, take: 10 }) {
    return this.biHeaderRepository.find({
      skip,
      take,
      order: { bisono: 'DESC' },
    });
  }

  getAllItemTaxInvoice() {
    return this.biDetailRepository.find();
  }

  getOneTaxInvoice(texInvoiceId: number) {
    const params = { bih_pid: texInvoiceId };
    return this.biHeaderRepository.findOne(params);
  }

  getOneTaxInvoiceBySono(bino: string) {
    const params = { bino: bino };
    return this.biHeaderRepository.findOne(params);
  }

  getOneItemTaxInvoice(itemTexInvoiceId: number) {
    const params = { bid_pid: itemTexInvoiceId };
    return this.biDetailRepository.findOne(params);
  }

  async countTaxInvoiceByWHSCode(
    warehouseCode: string,
    date = DateUtils.getDateTZAsiaBangkok(),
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
    date = DateUtils.getDateTZAsiaBangkok(),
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

  async createTaxInvoiceWithTransaction(createTaxInvoices: CreateTaxInvoice) {
    const orderId = parseInt(createTaxInvoices.blh_pid);
    const username = createTaxInvoices.uname;
    const posNo = createTaxInvoices.pos_no || '1';
    const warehouseCode = createTaxInvoices.warehouse_code

    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const [bill, billItems] = await Promise.all([
        queryRunner.manager.findOne(BlHeaderEntity, { blh_pid: orderId }),
        queryRunner.manager.find(BlDetailEntity, {
          blh_pid: orderId,
          solinetype: Not('C'),
        }),
      ]);
      this.logger.debug({ ...billItems });
      const fromBillWarehouseCode = bill.sotowhs;

      const countCurrentTaxInvoice = await this.countTaxInvoiceByWHSCodeWithQueryRunner(
        queryRunner,
        warehouseCode,
      );

      const nextBiNo = this.generateBiNo(countCurrentTaxInvoice, warehouseCode, posNo);
      const currentDate = DateUtils.getDateTimeHasTime00();
      const currentDateTime = DateUtils.getDateTimeNowFormat();
      const currentTime = DateUtils.getCurrentTime();
      const currentCustomer = bill.cstcode;
      const currentBranchCustomer = bill.cstbcode;
      const fromBillNumber = bill.sono;
      const fromBillDate = DateUtils.getDateTimeNowFormat(new Date(bill.sodate));
      const fromBillAmount = bill.soamount;
      const fromBillDiscount = bill.sodisc;
      const fromBillAfterDiscount = NumberUtils.numberFormat2digit(
        parseFloat(bill.soamount) - parseFloat(bill.sodisc),
      );

      const taxAmount = NumberUtils.numberFormat2digit((7.0 * parseFloat(fromBillAmount)) / 107.0);
      const productAmount = NumberUtils.numberFormat2digit(
        parseFloat(fromBillAmount) - parseFloat(taxAmount),
      );
      // (parseFloat(fromBillAmount) / 107.0) * 100,

      const taxInvoiceNetAmount = NumberUtils.numberFormat2digit(
        parseFloat(productAmount) + parseFloat(taxAmount),
      );
      const mark = '-';

      const prepareParamsHeader = this.biHeaderRepository.create({
        bino: nextBiNo,
        bidate: currentDate,
        cstcode: currentCustomer,
        cstbcode: currentBranchCustomer,
        biamount: fromBillAmount,
        bidisc: fromBillDiscount,
        biafterdisc: fromBillAfterDiscount,
        biduedate: currentDateTime,
        bitowhs: fromBillWarehouseCode,
        bisono: fromBillNumber,
        bisodate: fromBillDate,
        biuname: username,
        bitime: currentTime,
        biprodamt: productAmount,
        bitax: taxAmount,
        binetamt: taxInvoiceNetAmount,
        biremark: mark,
      });

      const resBiHeaderInsert = await queryRunner.manager.insert(
        BiHeaderEntity,
        prepareParamsHeader,
      );
      this.logger.log('after insert tax invoice');
      const headerInsertId = resBiHeaderInsert.raw.insertId;

      // เตรียมข้อมูลรายงานไว้สร้าง
      const prepareParamsItems: BiDetailEntity[] = [];
      billItems.forEach((item) => {
        const biDetail = this.biDetailRepository.create({
          bih_pid: headerInsertId,
          bino: prepareParamsHeader.bino,

          bilineamt: item.solineamt,
          iprod: item.iprod,
          biqty: item.soqty,
          bipricunit: item.sopricunit,
          biserlno: item.soserlno,
          bicstunit: item.socstunit,
          untcode: item.untcode,
          untconv: item.untconv,
          qty: item.qty,
        });

        prepareParamsItems.push(biDetail);
      });

      const resBiDetailInsert = await queryRunner.manager.insert(
        BiDetailEntity,
        prepareParamsItems,
      );
      this.logger.log('after insert items tax invoice');
      const itemIds = resBiDetailInsert.generatedMaps.map((itemId) => {
        return itemId.bid_pid;
      });

      this.logger.debug({ ...itemIds });

      const newTaxInvoice = await queryRunner.manager.findOne(
        BiHeaderEntity,
        {
          bih_pid: headerInsertId,
        },
        { relations: ['items'] },
      );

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
      this.logger.log('end process create new tax invoice from bill');
      await queryRunner.release();
    }
  }

  private generateBiNo(currentRunningNumber: number, warehouseCode: string, posNo = '1') {
    const dateFormat = DateUtils.getDateFormatYYMMDD();
    const nextRunningNumber = NumberUtils.numberFormatPrefix0000(currentRunningNumber + 1);
    const whsCodeFormat = NumberUtils.numberFormatPrefix000(+warehouseCode);
    const no = `BI${whsCodeFormat}${posNo}-${dateFormat}-${nextRunningNumber}`;
    return no;
  }

  // update tax invoice
  async updateTaxInvoiceWithTransaction(
    taxInvoiceId: number,
    updateTaxInvoiceDto: UpdateTaxInvoice,
  ) {
    this.logger.log('start process update tax invoice ' + taxInvoiceId);
    const { pos_no, ...updateTaxInvoice } = updateTaxInvoiceDto;
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      // const [taxInvoice, taxInvoiceItems] = await Promise.all([
      //   queryRunner.manager.findOne(BiHeaderEntity, { bih_pid: taxInvoiceId }),
      //   queryRunner.manager.find(BiDetailEntity, {
      //     bih_pid: taxInvoiceId,
      //   }),
      // ]);

      const prepareParamsHeader = { ...updateTaxInvoice };
      const resUpdateHeader = await queryRunner.manager.update(
        BiHeaderEntity,
        { bih_pid: taxInvoiceId },
        prepareParamsHeader,
      );

      this.logger.debug('after update tax invoice');
      this.logger.debug({ ...resUpdateHeader });

      const headerAfterUpdate = await queryRunner.manager.findOne(
        BiHeaderEntity,
        {
          bih_pid: taxInvoiceId,
        },
        { relations: ['items'] },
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
      this.logger.log('end process update tax invoice ' + taxInvoiceId);
      await queryRunner.release();
    }
  }

  // ! delicate ยกเลิก
  // issued process tax invoice
  async issuedTaxInvoiceWithTransaction(
    taxInvoiceId: number,
    // updateTaxInvoiceDto: UpdateTaxInvoice,
  ) {
    this.logger.log('start process update tax invoice ' + taxInvoiceId);
    // const { pos_no, ...updateTaxInvoice } = updateTaxInvoiceDto;
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const taxInvoice = await queryRunner.manager.findOne(BiHeaderEntity, {
        bih_pid: taxInvoiceId,
      });

      // const [taxInvoice, taxInvoiceItems] = await Promise.all([
      //   queryRunner.manager.findOne(BiHeaderEntity, { bih_pid: taxInvoiceId }),
      //   queryRunner.manager.find(BiDetailEntity, {
      //     bih_pid: taxInvoiceId,
      //   }),
      // ]);

      if (taxInvoice.bistatus === 'C') {
        this.logger.log('not process because tax invoice cancel');
        const headerAfterUpdate = await queryRunner.manager.findOne(
          BiHeaderEntity,
          {
            bih_pid: taxInvoiceId,
          },
          { relations: ['items'] },
        );

        return headerAfterUpdate;
      }

      this.logger.log('update tax invoice to link');
      const prepareParamsHeader = { bistatus: 'U', bih_link: 'U' };
      const resUpdateHeader = await queryRunner.manager.update(
        BiHeaderEntity,
        { bih_pid: taxInvoiceId },
        prepareParamsHeader,
      );
      this.logger.log('after update tax invoice');
      this.logger.debug({ ...resUpdateHeader });
      this.logger.log('update item tax invoice to link');
      const prepareParamsDetail = { bid_link: 'U' };
      const resUpdateDetail = await queryRunner.manager.update(
        BiDetailEntity,
        { bih_pid: taxInvoiceId },
        prepareParamsDetail,
      );

      this.logger.log('after update item tax invoice');
      this.logger.debug({ ...resUpdateDetail });

      const headerAfterUpdate = await queryRunner.manager.findOne(
        BiHeaderEntity,
        {
          bih_pid: taxInvoiceId,
        },
        { relations: ['items'] },
      );

      this.logger.log('update bino tax invoice to bl header');
      // อัพเดค bino ไปยัง bill
      await queryRunner.manager.update(
        BlHeaderEntity,
        { sono: headerAfterUpdate.bisono },
        { sobino: headerAfterUpdate.bino },
      );
      this.logger.log('after update bino tax invoice to bl header');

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
      this.logger.log('end process update tax invoice ' + taxInvoiceId);
      await queryRunner.release();
    }
  }

  // process tax invoice completed
  async completedTaxInvoiceWithTransaction(
    // taxInvoiceId: number,
    completedTaxInvoiceDto: CompletedTaxInvoiceDto,
  ) {
    this.logger.log('start process completed tax invoice ' + completedTaxInvoiceDto.tax_invoice_id);
    // const { pos_no, ...updateTaxInvoice } = updateTaxInvoiceDto;
    const queryRunner = this.myposConnection.createQueryRunner();
    const taxInvoiceId = parseInt(completedTaxInvoiceDto.tax_invoice_id);
    const taxInvoiceNo = completedTaxInvoiceDto.tax_invoice_no;

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      let taxInvoice = null;
      if (taxInvoiceId > 0) {
        taxInvoice = await queryRunner.manager.findOne(BiHeaderEntity, {
          bih_pid: taxInvoiceId,
        });
      }

      if (taxInvoiceNo && taxInvoiceNo !== '') {
        taxInvoice = await queryRunner.manager.findOne(BiHeaderEntity, {
          bino: taxInvoiceNo,
        });
      }

      if (!taxInvoice) {
        throw new BadRequestException('Not Key to check tax invoice');
      }

      if (taxInvoice.bistatus === 'C') {
        this.logger.log('not process because tax invoice cancel');
        const headerAfterUpdate = await queryRunner.manager.findOne(
          BiHeaderEntity,
          {
            bih_pid: taxInvoiceId,
          },
          { relations: ['items'] },
        );

        return headerAfterUpdate;
      }

      this.logger.log('update tax invoice to link U');
      const prepareParamsHeader = { bistatus: 'U', bih_link: 'U' };
      const resUpdateHeader = await queryRunner.manager.update(
        BiHeaderEntity,
        { bih_pid: taxInvoiceId },
        prepareParamsHeader,
      );
      this.logger.log('after update tax invoice');
      this.logger.debug({ ...resUpdateHeader });
      this.logger.log('update item tax invoice to link');
      const prepareParamsDetail = { bid_link: 'U' };
      const resUpdateDetail = await queryRunner.manager.update(
        BiDetailEntity,
        { bih_pid: taxInvoiceId },
        prepareParamsDetail,
      );

      this.logger.log('after update item tax invoice');
      this.logger.debug({ ...resUpdateDetail });

      const headerAfterUpdate = await queryRunner.manager.findOne(
        BiHeaderEntity,
        {
          bih_pid: taxInvoiceId,
        },
        { relations: ['items'] },
      );

      this.logger.log('update bino tax invoice to bl header');
      // อัพเดค bino ไปยัง bill
      await queryRunner.manager.update(
        BlHeaderEntity,
        { sono: headerAfterUpdate.bisono },
        { sobino: headerAfterUpdate.bino },
      );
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

      throw new InternalServerErrorException('something wrong');
    } finally {
      this.logger.log('end process update tax invoice ' + taxInvoiceId);
      await queryRunner.release();
    }
  }
}
