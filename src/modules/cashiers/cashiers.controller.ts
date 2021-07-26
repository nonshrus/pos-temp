import { Body, Param, Patch, Post, Put } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import { Controller, Get, Logger, Query } from '@nestjs/common';
import { CashiersService } from './cashiers.service';
import { CashierHeaderDto } from './dto/cashier-header-request.dto';

@Controller('cashiers')
export class CashiersController {
  private logger = new Logger(CashiersController.name);

  constructor(private cashiersService: CashiersService) {}

  @Get('/:ccfhwhs')
  async getAllCashierHeaderByWHSCode(@Param('ccfhwhs') ccfhwhs: string) {
    const cashiers = await this.cashiersService.getAllCashierHeaderByWHSCode(ccfhwhs);
    return {
      cashiers: cashiers
    }
  }

  @Post('/')
  async saveCashierHeader(
    @Body() cashierHeaderDto: CashierHeaderDto,
  ) {
    const date = new Date();  
    cashierHeaderDto.ccfhyyyy =  `${date.getFullYear().toString().padStart(4, '0')}`
    cashierHeaderDto.ccfhmm = `${(date.getMonth()+1).toString().padStart(2, '0')}`
    cashierHeaderDto.ccfhdd = `${date.getDate().toString().padStart(2, '0')}`
    cashierHeaderDto.ccfhdate = date
    this.logger.log(
      ' saveCashierHeader ' + JSON.stringify(cashierHeaderDto),
    );
    return this.cashiersService.saveCashierHeader(
      cashierHeaderDto,
    );
  }

  @Put('/')
  async updateCashierHeader(
    @Body() cashierHeaderDto: CashierHeaderDto,
  ) {
    this.logger.log(
      ' updateCashierHeader ' + JSON.stringify(cashierHeaderDto),
    );
    return this.cashiersService.updateCashierHeader(
      cashierHeaderDto,
    );
  }

}
