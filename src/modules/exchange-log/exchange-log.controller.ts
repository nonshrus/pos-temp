import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { ExchangeLogService } from './exchange-log.service';
import { CreateExchangeLogDto } from './dto/create-exchange-log.dto';
import { UpdateExchangeLogDto } from './dto/update-exchange-log.dto';
import { GetExchangeLogDto } from './dto/get-exchange-log.dto';

@Controller('exchange-log')
export class ExchangeLogController {
  constructor(private readonly exchangeLogService: ExchangeLogService) {}

  @Post()
  async create(@Body() createExchangeLogDto: CreateExchangeLogDto) {
    return await this.exchangeLogService.create(createExchangeLogDto);
  }

  @Get()
  async findAll(@Query() query: GetExchangeLogDto) {
    const { warehouse_code, date, cashier_no } = query;
    this.exchangeLogService.validateDateFormate(date);
    const [year, month, day] = date.split('-');

    return await this.exchangeLogService.findAll(warehouse_code, year, month, day, cashier_no);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.exchangeLogService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateExchangeLogDto: UpdateExchangeLogDto) {
    return this.exchangeLogService.update(+id, updateExchangeLogDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.exchangeLogService.remove(+id);
  }
}
