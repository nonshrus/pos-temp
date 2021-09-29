import { Body, Param, Patch, Post, Put, Delete  } from '@nestjs/common';
import { InternalServerErrorException } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import { Controller, Get, Logger, Query } from '@nestjs/common';
import {
  getDate,
  getDateTimeNowFormat,
  getMonth,
  getYear,
} from 'src/utils/date';
import { UsersService } from '../users/users.service';
import { BillsService } from '../bills/bills.service';
import { CashiersService } from './cashiers.service';
import { CashierHeaderDto } from './dto/cashier-header-request.dto';
import { CreateCashPullOutDto } from './dto/create-cash-pullout.dto';
import { CreateShiftSurveyDto } from './dto/create-shift-survey.dto';
import { CashierReceiveDto } from './dto/cashier-receive.dto';

@Controller('cashiers')
export class CashiersController {
  private logger = new Logger(CashiersController.name);

  constructor(
    private cashiersService: CashiersService,
    private userService: UsersService,
    private billService: BillsService,
  ) {}

  // get all cashier
  @Get('/:ccfhwhs/:pos_no')
  async getAllCashierHeaderByWHSCode(@Param('ccfhwhs') ccfhwhs: string,@Param('pos_no') pos_no: string) {
    const cashiers = await this.cashiersService.getAllCashierHeaderByWHSCode(
      ccfhwhs,pos_no
    );
    return {
      cashiers: cashiers,
    };
  }

  // get cashier put out
  @Get('/:ccf_header_whs/details/:ccfhuid')
  async getAllCashPullOutByWHSCode(
    @Param('ccf_header_whs') ccf_header_whs: string,
    @Param('ccfhuid') ccfhuid: string,
  ) {
    const details = await this.cashiersService.getAllCashierDetailByWHSCodeUid(
      ccf_header_whs,ccfhuid
    );
    return {
      ccf_details: details,
    };
  }

  @Post('/:pos_no')
  async saveCashierHeader( @Param('pos_no') pos_no: string,@Body() cashierHeaderDto: CashierHeaderDto) {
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
      throw new BadRequestException(
        'Invalid wrong ccfhamtchng_resve not empty',
      );
    }
    if (!cashierHeaderDto.ccfhamtchng) {
      throw new BadRequestException('Invalid wrong ccfhamtchng not empty');
    }

    const [userCashier, allCashierToDay] = await Promise.all([
      this.userService.getOneUser(cashierHeaderDto.ccfhuid),
      this.cashiersService.getAllCashierHeaderByWHSCode(
        cashierHeaderDto.ccfhwhs, pos_no
      ),
    ]);
    this.logger.debug(allCashierToDay.length);
    const posNo = pos_no;
    const seqNo: number = allCashierToDay.length + 1;
    const cashNo = posNo + seqNo;

    cashierHeaderDto.ccfhyyyy = getYear();
    cashierHeaderDto.ccfhmm = getMonth();
    cashierHeaderDto.ccfhdd = getDate();
    cashierHeaderDto.ccfhcashno = cashNo;
    cashierHeaderDto.ccfhdate = getDateTimeNowFormat();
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

  // get cashier put out
  @Post('/cash_pull_out')
  async createCashPutOutByWHSCode(
    @Body() createCashPullOut: CreateCashPullOutDto
  ) {
    const cashPullLists = await this.cashiersService.getAllCashierDetailByWHSCodeUid(
      createCashPullOut.ccfdwhs,createCashPullOut.ccfduid
    );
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
    const sumPick = cashPullLists.reduce(
      (sum, d) =>  Number(d.ccfdamtpick) + sum,
      0.0,
    );
    var cashierHeaderDto: CashierHeaderDto = {
      ...cashierHeaderDto,
      "ccfhstatus": "U",
      "ccfhwhs": createCashPullOut.ccfdwhs,
      "ccfhuid": createCashPullOut.ccfduid,
      "ccfhamtpick":sumPick+Number(createCashPullOut.ccfdamtpick),
      
    };
   
  
    try {
      await this.cashiersService.createCashPullOut(createCashPullOut);
      await this.cashiersService.updateCashierHeader(cashierHeaderDto);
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
    this.logger.log(' updateCashierHeader ' + JSON.stringify(cashierHeaderDto));
    return this.cashiersService.updateCashierHeader(cashierHeaderDto);
  }

  @Delete('/')
  async deleteCashierHeader(@Body() cashierHeaderDto: CashierHeaderDto) {
    this.logger.log(' deleteCashierHeader ' + JSON.stringify(cashierHeaderDto));
    return this.cashiersService.deleteCashierHeader(cashierHeaderDto);
  }

  // get cashier shift survey
  @Get('/:whs/shift_survey/:cashno')
  async getAllCashShiftSurveyByWHSCode(
    @Param('whs') whs: string,
    @Param('cashno') cashno: string,
  ) {
    const details = await this.cashiersService.getAllCashShiftSurveyByWHSCodeUid(
      whs,cashno
    );
    return {
      details: details,
    };
  }

  // post cashier shift survey
  @Post('/shift_survey')
  async createShiftSurvey(
    @Body() createShiftSurvey: CreateShiftSurveyDto,
  ) {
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
  @Param('uid') uid: string) {
    this.logger.log(' updateShiftSurvey ' + JSON.stringify(createShiftSurvey));
    createShiftSurvey.shsryyyyy = getYear();
    createShiftSurvey.shsrymm = getMonth();
    createShiftSurvey.shsrydd = getDate();
    if(createShiftSurvey.shsrystatus == "U"){
     const bills = await this.billService.getAllBlHeaderByWHSCodeAndCashier(createShiftSurvey.shsrywhs,uid)
     const sumCash = bills.reduce(
      (sum, d) =>  Number(d.sonetamt_cash) + sum,
      0.0,
    );
    createShiftSurvey.shsryamt_com = sumCash    
    }
    return this.cashiersService.updateShiftSurvey(createShiftSurvey);
  }

  @Delete('/shift_survey')
  async deleteShiftSurvey(@Body() createShiftSurvey: CreateShiftSurveyDto) {
    this.logger.log(' deleteShiftSurvey ' + JSON.stringify(createShiftSurvey));
    return this.cashiersService.deleteShiftSurvey(createShiftSurvey);
  }

  // get cashier receive
  @Get('/:whs/receive')
  async getDateCashReceiveByWHSCode(
    @Param('whs') whs: string,
    @Query('status') status: string,
  ) {
    const details = await this.cashiersService.getDateCashierReceiveByWHSCode(
      whs,status
    );
    return {
      details: details,
    };
  }

  // get cashier receive report ccf
  @Get('/:whs/ccf/report')
  async getDateCashReceiveByWHSCodeAndDate(
    @Param('whs') whs: string,
    @Query('whsddyyyy') whsddyyyy: string,
    @Query('whsddmm') whsddmm: string,
  ) {
    var cashReceive: CashierReceiveDto = {
      ...cashReceive,
      "whsddno": whs,
      "whsddyyyy": whsddyyyy,
      "whsddmm": whsddmm,
    };
    const details = await this.cashiersService.getDateCashierReceiveByWHSCodeAndDate(
      cashReceive
    );
    return {
      details: details,
    };
  }

  // get cashier receive ccf
  @Get('/:whs/ccf')
  async getAllDateCashReceiveByWHSCodeAndDate(
    @Param('whs') whs: string,
    @Query('date') date: string,
  ) {
    const details = await this.cashiersService.getAllDateCashierReceiveByWHSCodeAndDate(
      whs, date
    );
    return {
      details: details,
    };
  }

  // get cashier header by date
  @Get('/:whs/date')
  async getCashierHeaderByWHSCodeAndDate(
    @Param('whs') ccfhwhs: string,
    @Query('date') ccfhdate: string,
  ) {
    const date = ccfhdate.split('-'); 
    var cashierHeaderDto: CashierHeaderDto = {
      ...cashierHeaderDto,
      "ccfhwhs": ccfhwhs,
      "ccfhyyyy": date[0],
      "ccfhmm": date[1],
      "ccfhdd": date[2],
    };
    const details = await this.cashiersService.getAllCashierHeaderByWHSCodeAndDate(
      cashierHeaderDto
    );
    return {
      cashiers: details,
    };
  }
 
  @Put('/cash_com')
  async updateCashCom(
    @Body() cashierHeaderDto: CashierHeaderDto
  ) {
      var sumCom = 0.00;
      var sumNonCash = 0.00;
      const date = cashierHeaderDto.ccfhdate.split('-'); 
      const bills = await this.billService.getAllBlHeaderByWHSCodeAndCashierAndDate(cashierHeaderDto.ccfhwhs,cashierHeaderDto.ccfhuid,cashierHeaderDto.ccfhdate)
      const rtBills = await this.billService.getAllRtHeaderByWHSCodeAndCashierAndDate(cashierHeaderDto.ccfhwhs,cashierHeaderDto.ccfhuid,cashierHeaderDto.ccfhdate)
      
      const sumRtCash = rtBills.reduce(
       (sum, d) =>  Number(d.rtnetamt) + sum,
       0.0,
     );
     
     bills.forEach(e => {
      sumCom+=Number(e.sonetamt);
      sumNonCash+=Number(e.sonetamt_credit)+Number(e.sonetamt_transfer);
     });
     cashierHeaderDto.ccfhamtcom = sumCom;
     cashierHeaderDto.ccfhamtcom_noncash = sumNonCash;
     cashierHeaderDto.ccfhrtnetamt_com = sumRtCash;
     cashierHeaderDto.ccfhyyyy = date[0];
     cashierHeaderDto.ccfhmm = date[1];
     cashierHeaderDto.ccfhdd = date[2];
     cashierHeaderDto.ccfhcloseby = "F";
     cashierHeaderDto.ccfhclosedt = getDateTimeNowFormat();
     cashierHeaderDto.ccfhstatus = "F";
     cashierHeaderDto.ccfh_link = "U"

     var createShiftSurvey: CreateShiftSurveyDto = {
      ...createShiftSurvey,
      "shsrywhs": cashierHeaderDto.ccfhwhs,
      "shsryyyyy": date[0],
      "shsrymm": date[1],
      "shsrydd": date[2],
      "shsrycashno": cashierHeaderDto.ccfhcashno,
      "shsrystatus": "F",
      "shsry_link": "U",
    };

    var createCashPullOutDto: CreateCashPullOutDto = {
      ...createCashPullOutDto,
      "ccfdwhs": cashierHeaderDto.ccfhwhs,
      "ccfdyyyy": date[0],
      "ccfdmm": date[1],
      "ccfddd": date[2],
      "ccfdcashno": cashierHeaderDto.ccfhcashno,
      "ccfdstatus": "F",
      "ccfd_link": "U",
    };
     try {
      await this.cashiersService.updateCashierHeaderByDate(cashierHeaderDto);
      await this.cashiersService.updateShiftSurveyByDate(createShiftSurvey);
      await this.cashiersService.updateCashPullOutByDate(createCashPullOutDto);
      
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
  async updateCashReceive(
    @Body() receiveData: Array<any>,
  ) {    
      const date = receiveData['whsdate'].split('-'); 
      var cashierHeaderDto: CashierHeaderDto = {
        ...cashierHeaderDto,
        "ccfhwhs": receiveData['whscode'],
        "ccfhyyyy": date[0],
        "ccfhmm": date[1],
        "ccfhdd": date[2],
      };
      const cashiers = await this.cashiersService.getAllCashierHeaderByWHSCodeAndDate(
        cashierHeaderDto
      );
      const bills = await this.billService.getAllBlHeaderByWHSCodeAndDate(cashierHeaderDto.ccfhwhs,receiveData['whsdate'])
      const rtBills = await this.billService.getAllRtHeaderByWHSCodeAndDate(cashierHeaderDto.ccfhwhs,receiveData['whsdate'])
      var ccfhamtcom  = 0.00;
      var ccfhamtcom_noncash  = 0.00;
      cashiers.forEach(e => {
        if(e.ccfhstatus == 'F'){
          ccfhamtcom+=Number(e.ccfhamtcom)
          ccfhamtcom_noncash+=Number(e.ccfhamtcom_noncash)
        }      
       });
      var index = 0 ;
      var soamount = 0.00
      var sodisc_bill = 0.00
      var soafterdisc = 0.00
      var soprodamt = 0.00
      var sotax = 0.00
      var sonetamt = 0.00
      var sototcost = 0.00
      var sonetamt_cash = 0.00
      var sonetamt_credit = 0.00
      var sonetamt_transfer = 0.00
      bills.forEach(e => {
          soamount+=Number(e.soamount)
          sodisc_bill+=Number(e.sodisc_bill)
          soafterdisc+=Number(e.soafterdisc)
          soprodamt+=Number(e.soprodamt)
          sotax+=Number(e.sotax)
          sonetamt+=Number(e.sonetamt)
          sototcost+=Number(e.sototcost)
          sonetamt_cash+=Number(e.sonetamt_cash)
          sonetamt_credit+=Number(e.sonetamt_credit)
          sonetamt_transfer+=Number(e.sonetamt_transfer)
          index++
      });
      var rtnetamt = 0.00
      var rttotcost = 0.00
      rtBills.forEach(e => {
        if(e.rtstatus == 'U'){
          rtnetamt+=Number(e.rtnetamt)
          rttotcost+=Number(e.rttotcost)
        }      
      });

     var createCashierReceiveDto: CashierReceiveDto = {
      ...createCashierReceiveDto,
      "whsddno": receiveData['whscode'],
      "whsddyyyy": date[0],
      "whsddmm": date[1],
      "whsdddd": date[2],
      "whsddpact": ccfhamtcom+ccfhamtcom_noncash,
      "whsddpact_cash": ccfhamtcom,
      "whsddpamount": soamount,
      "whsddpdisc": sodisc_bill,
      "whsddpafterdisc": soafterdisc,
      "whsddpprodamt": soprodamt,
      "whsddptax": sotax,
      "whsddpnetamt": sonetamt,
      "whsddpnetcost": sototcost,
      "whsddpnetamtonline": sototcost,
      "whsddpnetamt_cash": sonetamt_cash,
      "whsddpnetamt_credit": sonetamt_credit,
      "whsddpnetamt_transfer": sonetamt_transfer,
      "whsddprct": rtnetamt,
      "whsddprctcost": rttotcost,
      "whsddprctonline": rtnetamt,
      "whsddtotdoc": index,
      // "whsddtrnbank": "U",
      "whsddstatus": "U",
      "whsdd_link": "N",
      
    };

     try {
      await this.cashiersService.updateCashierReceiveByDate(createCashierReceiveDto);
   
      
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
  async updateCashDeposite(
    @Body() receiveData: Array<any>,
  ) {    
    const date = receiveData['whsdate'].split('-'); 
    if (!receiveData['whsddtrnbank']) {
      throw new BadRequestException('Invalid wrong whsddtrnbank not empty');
    }
     var createCashierReceiveDto: CashierReceiveDto = {
      ...createCashierReceiveDto,
      "whsddno": receiveData['whscode'],
      "whsddyyyy": date[0],
      "whsddmm": date[1],
      "whsdddd": date[2],
      "whsddtrnbank": receiveData['whsddtrnbank'],
      "whsddstatus": "F",
      "whsdd_link": "U",
      
    };

     try {
      await this.cashiersService.updateCashierReceiveByDate(createCashierReceiveDto);
   
      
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
