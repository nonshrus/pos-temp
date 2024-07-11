import { Body, Param, Post, Put, Delete, UsePipes, ValidationPipe } from '@nestjs/common';
import { InternalServerErrorException } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import { Controller, Get, Logger, Query } from '@nestjs/common';
import {
  getDate,
  getDateTimeNowFormat,
  getDateTimeTZAsiaBangkok0,
  getMonth,
  getYear,
} from '../../utils/date';
import { UsersService } from '../users/users.service';
import { CashiersService } from './cashiers.service';
import { CashierHeaderDto, CashierRegisterDto } from './dto/cashier-header-request.dto';
import { CreateCashPullOutDto } from './dto/create-cash-pullout.dto';
import { CreateShiftSurveyDto } from './dto/create-shift-survey.dto';
import { CashierReceiveDto } from './dto/cashier-receive.dto';
import { OrderSalesService } from '../order-sales/order-sales.service';
import { DateHelper } from '../../helpers/date.helper';
import { CashierHeaderEntity } from './entities/cashier-header.entity';

@Controller('cashiers')
export class CashiersController {
  private logger = new Logger(CashiersController.name);

  constructor(
    private cashiersService: CashiersService,
    private userService: UsersService,
    private orderSalesService: OrderSalesService
  ) {}

  @Get('/:cashier_no/orders/count')
  async countOrderSaleWithCashier(
    @Param('cashier_no') cashierNo: string,
    @Query('warehouse_code') warehouseCode: string,
    @Query('pos_no') posNo: string,
    @Query('date') date: string
  ) {
    const filter = {
      warehouse_code: warehouseCode,
      username: cashierNo,
      pos_no: posNo,
      date: date || DateHelper.getDateFormat(),
    };
    const count = await this.orderSalesService.countOrder(filter);
    return {
      data: {
        count: count,
      },
    };
  }
  // get cashier header by date
  @Get('/:whs/date')
  async getCashierHeaderByWHSCodeAndDate(
    @Param('whs') ccfhwhs: string,
    @Query('date') ccfhdate: string,
    @Query('pos_no') pos_no: string
  ) {
    const date = ccfhdate.split('-');
    const cashierHeaderDto: any = {
      ccfhwhs: ccfhwhs,
      ccfhyyyy: date[0],
      ccfhmm: date[1],
      ccfhdd: date[2],
    };

    let cashierHeader = await this.cashiersService.getAllCashierHeaderByWHSCodeAndDate(
      cashierHeaderDto
    );

    if (pos_no) {
      cashierHeader = cashierHeader.filter((e) => pos_no == e.ccfhcashno.slice(0, 1));
    }

    return {
      cashiers: cashierHeader,
    };
  }

  // Get all cashiers register has status
  @Get('/registers/:warehouse/:status')
  async getAllCashiersRegisterStatus(
    @Param('warehouse') warehouse: string,
    @Param('status') status: string
  ) {
    const RegisterStatus = {
      available: 'available',
      unavailable: 'unavailable',
    };

    const cashiers = await this.userService.getAllCashierActiveByWarehouse(warehouse);

    let result = [];

    const cashiersRegistered = await this.cashiersService.getAllCashiersRegistered(warehouse);
    const cashiersUsers = cashiersRegistered.map((cashier) => cashier.ccfhuid);

    if (status === RegisterStatus.available) {
      result = cashiers.filter((cashier) => !cashiersUsers.includes(cashier.uname));
    }
    if (status === RegisterStatus.unavailable) {
      result = cashiers.filter((cashier) => cashiersUsers.includes(cashier.uname));
    }

    return { data: result };
  }

  // get all cashier
  @Get('/:warehouse/all/:pos_no')
  async getAllCashierHeaderByWHSCode(
    @Param('warehouse') warehouse: string,
    @Param('pos_no') pos_no: string
  ) {
    const cashiers = await this.cashiersService.getAllCashierHeaderByWHSCode(warehouse, pos_no);
    const result = cashiers;
    return {
      data: result,
      cashiers: result, // !FIXME: remove v1.2
    };
  }

  // get cashier put out
  @Get('/:ccf_header_whs/details/:ccfdcashno')
  async getAllCashPullOutByWHSCode(
    @Param('ccf_header_whs') ccf_header_whs: string,
    @Param('ccfdcashno') ccfdcashno: string
  ) {
    const details = await this.cashiersService.getAllCashierDetailByWHSCodeUid(
      ccf_header_whs,
      ccfdcashno
    );
    return {
      ccf_details: details,
    };
  }

  // get cashier shift survey
  @Get('/:whs/shift_survey/:cashno')
  async getAllCashShiftSurveyByWHSCode(@Param('whs') whs: string, @Param('cashno') cashno: string) {
    const details = await this.cashiersService.getAllCashShiftSurveyByWHSCodeUid(whs, cashno);
    return {
      details: details,
    };
  }
  // get cashier can sale
  // !FIXME: remove v1.2 -> can use : getAllCashiersRegister
  @Get('/:warehouse/active')
  async getAllCashierCanSale(@Param('warehouse') warehouse: string) {
    const cashiers = await this.userService.getAllCashierByWarehouse(warehouse);
    return { cashiers: cashiers };
  }

  // @Get('/:warehouse/sold')
  // async getAllCashiersSold(@Param('warehouse') warehouse: string, @Query('pos_no') posNo: string) {
  //   const cashiers = await this.cashiersService.getAllCashiersSold(warehouse, posNo);
  //   return { data: cashiers };
  // }

  // @Get('/:warehouse/registers')
  // async getAllCashiersRegister(
  //   @Param('warehouse') warehouse: string,
  //   @Query('pos_no') posNo: string,
  // ) {
  //   const cashiers = await this.cashiersService.getAllCashiersRegistered(warehouse, posNo);
  //   return { data: cashiers };
  // }

  @Post('/register/:pos_no')
  @UsePipes(new ValidationPipe({ transform: true }))
  async registerCashier(
    @Param('pos_no') pos_no: string,
    @Body() cashierRegisterDto: CashierRegisterDto
  ) {
    this.logger.log('register');
    const [userCashier, allCashierToDay] = await Promise.all([
      this.userService.getOneUser(cashierRegisterDto.ccfhuid),
      this.cashiersService.getAllCashierHeaderByWHSCode(cashierRegisterDto.ccfhwhs, pos_no),
    ]);
    this.logger.debug(allCashierToDay.length);
    const posNo = pos_no;
    const seqNo: number = allCashierToDay.length + 1;
    const cashNo = posNo + seqNo;

    const newCashier: Partial<CashierHeaderEntity> = {};
    newCashier.ccfhwhs = cashierRegisterDto.ccfhwhs;
    newCashier.ccfhuid = cashierRegisterDto.ccfhuid;
    newCashier.ccfhamtchng_resve = parseFloat(cashierRegisterDto.ccfhamtchng_resve);
    newCashier.ccfhamtchng = parseFloat(cashierRegisterDto.ccfhamtchng);

    newCashier.ccfhyyyy = getYear();
    newCashier.ccfhmm = getMonth();
    newCashier.ccfhdd = getDate();
    newCashier.ccfhcashno = cashNo;
    newCashier.ccfhdate = getDateTimeTZAsiaBangkok0();
    newCashier.ccfhuname = userCashier.ufname;

    try {
      const result = await this.cashiersService.saveCashierHeader(newCashier);
      return {
        msg: 'new cashier created successfully',
        data: result,
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new InternalServerErrorException(error.message);
      }
      throw new BadRequestException(error.message);
    }
  }

  // TODO: remove -> saveCashierHeader usd -> registerCashier
  @Post('/:pos_no/cash')
  async saveCashierHeader(
    @Param('pos_no') pos_no: string,
    @Body() cashierHeaderDto: CashierHeaderDto
  ) {
    /**
     *  "ccfhwhs": "${widget.userWarehouseCode}",
        "ccfhuid": "$userCode",
        "ccfhuname": "$userName",
        "ccfhamtchng_resve": "$ccfhamtchngResve",
        "ccfhamtchng": "$ccfhamtchng"

     */
    /**
     // รหัสคลัง
    "ccfhwhs": "991",
    // รหัสผู้ดึงเงิน
    "ccfhuid": "99101",
    // ชื่อผู้ทำรายการ
    "ccfhuname": "ผู้จัดการ1",
    // จำนวนเงินสำรองทอน
    "ccfhamtchng_resve": "5000",
    // จำนวนเงินทอน
    "ccfhamtchng": "2500"
     */
    if (!cashierHeaderDto.ccfhwhs) {
      throw new BadRequestException('Invalid wrong ccfhwhs not empty');
    }
    if (!cashierHeaderDto.ccfhuid) {
      throw new BadRequestException('Invalid wrong ccfhuid not empty');
    }
    if (!cashierHeaderDto.ccfhamtchng_resve) {
      throw new BadRequestException('Invalid wrong ccfhamtchng_resve not empty');
    }
    if (!cashierHeaderDto.ccfhamtchng) {
      throw new BadRequestException('Invalid wrong ccfhamtchng not empty');
    }

    const [userCashier, allCashierToDay] = await Promise.all([
      this.userService.getOneUser(cashierHeaderDto.ccfhuid),
      this.cashiersService.getAllCashierHeaderByWHSCode(cashierHeaderDto.ccfhwhs, pos_no),
    ]);
    this.logger.debug(allCashierToDay.length);
    const posNo = pos_no;
    const seqNo: number = allCashierToDay.length + 1;
    const cashNo = posNo + seqNo;

    cashierHeaderDto.ccfhyyyy = getYear();
    cashierHeaderDto.ccfhmm = getMonth();
    cashierHeaderDto.ccfhdd = getDate();
    cashierHeaderDto.ccfhcashno = cashNo;
    cashierHeaderDto.ccfhdate = getDateTimeTZAsiaBangkok0();
    cashierHeaderDto.ccfhuname = userCashier.ufname;
    this.logger.log(' saveCashierHeader ' + JSON.stringify(cashierHeaderDto));

    try {
      await this.cashiersService.saveCashierHeader(cashierHeaderDto);
      return {
        msg: 'create new cashier success',
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new InternalServerErrorException(error.message);
      }
      throw new BadRequestException(error.message);
    }
  }

  // create cashier put out
  @Post('/cash_pull_out')
  async createCashPutOutByWHSCode(@Body() createCashPullOut: CreateCashPullOutDto) {
    //! ccfdwhs - รหัสคลัง
    //! ccfdcashno - Cashier ลำดับที่ ("01", "02", )
    //! ccfdseqno - ครั้งที่ดึงเงิน ("01", "02", )
    //! ccfduid - รหัสผู้ดึงเงิน,
    //! ccfdpickby - ทำรายการดึงเงินโดย
    //! ccfdamtpick - จำนวนเงินที่ดึงครั้งนี้
    if (!createCashPullOut.ccfdwhs) {
      throw new BadRequestException('Invalid wrong ccfdwhs not empty');
    }
    if (!createCashPullOut.ccfdcashno) {
      throw new BadRequestException('Invalid wrong ccfdcashno not empty');
    }
    if (!createCashPullOut.ccfdseqno) {
      throw new BadRequestException('Invalid wrong ccfdseqno not empty');
    }
    if (!createCashPullOut.ccfduid) {
      throw new BadRequestException('Invalid wrong ccfduid not empty');
    }
    if (!createCashPullOut.ccfdpickby) {
      throw new BadRequestException('Invalid wrong ccfdpickby not empty');
    }
    if (!createCashPullOut.ccfdamtpick) {
      throw new BadRequestException('Invalid wrong ccfdpickby not empty');
    }
    createCashPullOut.ccfdyyyy = getYear();
    createCashPullOut.ccfdmm = getMonth();
    createCashPullOut.ccfddd = getDate();
    createCashPullOut.ccfdpickdt = getDateTimeNowFormat();
    createCashPullOut.ccfdstatus = 'U';
    try {
      await this.cashiersService.createCashPullOutWithTransaction(createCashPullOut);
      return {
        msg: 'create cash pull out success',
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new InternalServerErrorException(error.message);
      }
      throw new BadRequestException(error.message);
    }
  }

  @Put('/')
  async updateCashierHeader(@Body() cashierHeaderDto: CashierHeaderDto) {
    this.logger.log(' updateCashierHeader ', { ...cashierHeaderDto });
    return this.cashiersService.updateCashierHeader(cashierHeaderDto);
  }

  @Delete('/')
  async deleteCashierHeader(@Body() cashierHeaderDto: CashierHeaderDto) {
    this.logger.log(' deleteCashierHeader ', { ...cashierHeaderDto });
    return this.cashiersService.deleteCashierHeader(cashierHeaderDto);
  }

  // post cashier shift survey
  @Post('/shift_survey')
  async createShiftSurvey(@Body() createShiftSurvey: CreateShiftSurveyDto) {
    //! shsrywhs - รหัสคลัง
    //! shsrycashno - Cashier ลำดับที่ ("01", "02", )
    //! shsryseqno - ครั้งที่ดึงเงิน ("01", "02", )
    //! shsryamt_chng_resve - จำนวนเงินสำรองทอนของ,
    //! shsryamt_chng - เงินทอนประจำ
    //! shsryamt_pick - จำนวนเงินที่ดึงทั้งหมด
    //! shsryamt_drawer - จำนวนเงินในลิ้นชักทั้งหมด
    //! shsryamt_com - จำนวนเงินขายสดตาม
    //! shsryshiftby - ทำรายการโดย
    if (!createShiftSurvey.shsrywhs) {
      throw new BadRequestException('Invalid wrong shsrywhs not empty');
    }
    if (!createShiftSurvey.shsrycashno) {
      throw new BadRequestException('Invalid wrong shsrycashno not empty');
    }
    if (!createShiftSurvey.shsryseqno) {
      throw new BadRequestException('Invalid wrong ccfdseqno not empty');
    }
    if (!createShiftSurvey.shsryamt_chng_resve) {
      throw new BadRequestException('Invalid wrong shsryamt_chng_resve not empty');
    }
    if (!createShiftSurvey.shsryamt_chng) {
      throw new BadRequestException('Invalid wrong shsryamt_chng not empty');
    }
    if (!createShiftSurvey.shsryamt_pick) {
      throw new BadRequestException('Invalid wrong shsryamt_pick not empty');
    }
    if (!createShiftSurvey.shsryamt_drawer) {
      throw new BadRequestException('Invalid wrong shsryamt_drawer not empty');
    }
    if (!createShiftSurvey.shsryamt_com) {
      throw new BadRequestException('Invalid wrong shsryamt_com not empty');
    }
    if (!createShiftSurvey.shsryshiftby) {
      throw new BadRequestException('Invalid wrong shsryshiftby not empty');
    }
    createShiftSurvey.shsryyyyy = getYear();
    createShiftSurvey.shsrymm = getMonth();
    createShiftSurvey.shsrydd = getDate();
    createShiftSurvey.shsryshiftdt = getDateTimeNowFormat();

    try {
      await this.cashiersService.createShiftSurvey(createShiftSurvey);

      return {
        msg: 'create shift survey success',
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new InternalServerErrorException(error.message);
      }
      throw new BadRequestException(error.message);
    }
  }

  @Put('/shift_survey/:uid')
  async updateShiftSurvey(
    @Body() createShiftSurvey: CreateShiftSurveyDto,
    @Param('uid') uid: string
  ) {
    this.logger.log(' updateShiftSurvey ' + JSON.stringify(createShiftSurvey));
    return this.cashiersService.updateShiftSurveyTransaction(createShiftSurvey, uid);
  }

  @Delete('/shift_survey')
  async deleteShiftSurvey(@Body() createShiftSurvey: CreateShiftSurveyDto) {
    this.logger.log(' deleteShiftSurvey ' + JSON.stringify(createShiftSurvey));
    return this.cashiersService.deleteShiftSurvey(createShiftSurvey);
  }

  // get cashier receive
  @Get('/:whs/receive')
  async getDateCashReceiveByWHSCode(@Param('whs') whs: string, @Query('status') status: string) {
    const details = await this.cashiersService.getDateCashierReceiveByWHSCode(whs, status);
    return {
      details: details,
    };
  }

  // get cashier receive report ccf
  @Get('/:whs/ccf/report')
  async getDateCashReceiveByWHSCodeAndDate(
    @Param('whs') whs: string,
    @Query('whsddyyyy') whsddyyyy: string,
    @Query('whsddmm') whsddmm: string
  ) {
    const cashReceive: Partial<CashierReceiveDto> = {
      whsddno: whs,
      whsddyyyy: whsddyyyy,
      whsddmm: whsddmm,
    };
    const details = await this.cashiersService.getDateCashierReceiveByWHSCodeAndDate(cashReceive);
    return {
      details: details,
    };
  }

  @Get(':whs/:target/:date/close/sale')
  async getSummaryDataCloseSale(
    @Param('whs') warehouseCode: string,
    @Param('target') target: number,
    @Param('date') date: string
  ) {
    const result = await this.cashiersService.getSummaryDataCloseSale(warehouseCode, target, date);
    return { data: result };
  }

  // get cashier receive ccf
  @Get('/:whs/ccf')
  async getAllDateCashReceiveByWHSCodeAndDate(
    @Param('whs') whs: string,
    @Query('date') date: string
  ) {
    const details = await this.cashiersService.getAllDateCashierReceiveByWHSCodeAndDate(whs, date);
    return {
      details: details,
    };
  }

  @Put('/cash_com')
  async updateCashCom(@Body() cashierHeaderDto: CashierHeaderDto) {
    try {
      await this.cashiersService.updateCashDailyWithTransaction(cashierHeaderDto);
      return {
        msg: 'update cash com success',
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new InternalServerErrorException(error.message);
      }
      throw new BadRequestException(error.message);
    }
  }

  @Put('/receive')
  async updateCashReceive(@Body() receiveData: Array<any>) {
    try {
      await this.cashiersService.updateCashCloseWithTransaction(
        receiveData['whscode'],
        receiveData['whsdate']
      );
      return {
        msg: 'update cash close receive success',
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new InternalServerErrorException(error.message);
      }
      throw new BadRequestException(error.message);
    }
  }

  @Put('/deposite')
  async updateCashDeposite(@Body() receiveData: Array<any>) {
    try {
      await this.cashiersService.updateCashDepositeWithTransaction(
        receiveData['whscode'],
        receiveData['whsdate'],
        receiveData['whsddtrnbank']
      );
      return {
        msg: 'update cash deposite success',
      };
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new InternalServerErrorException(error.message);
      }
      throw new BadRequestException(error.message);
    }
  }
}
