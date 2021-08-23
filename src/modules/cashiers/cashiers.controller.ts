import { Body, Param, Patch, Post, Put } from '@nestjs/common';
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
import { CashiersService } from './cashiers.service';
import { CashierHeaderDto } from './dto/cashier-header-request.dto';
import { CreateCashPullOutDto } from './dto/create-cash-pullout.dto';

@Controller('cashiers')
export class CashiersController {
  private logger = new Logger(CashiersController.name);

  constructor(
    private cashiersService: CashiersService,
    private userService: UsersService,
  ) {}

  // get all cashier
  @Get('/:ccfhwhs')
  async getAllCashierHeaderByWHSCode(@Param('ccfhwhs') ccfhwhs: string) {
    const cashiers = await this.cashiersService.getAllCashierHeaderByWHSCode(
      ccfhwhs,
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

  @Post('/')
  async saveCashierHeader(@Body() cashierHeaderDto: CashierHeaderDto) {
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
        cashierHeaderDto.ccfhwhs,
      ),
    ]);
    this.logger.debug(allCashierToDay.length);
    const posNo = '1';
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
    @Body() createCashPullOut: CreateCashPullOutDto,
  ) {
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

    try {
      await this.cashiersService.createCashPullOut(createCashPullOut);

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
}
