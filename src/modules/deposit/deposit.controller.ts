import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { DepositService } from './deposit.service';
import { CreateDepositDto } from './dto/create-deposit.dto';
import { UpdateDepositDto } from './dto/update-deposit.dto';
import { QueryDepositDto } from './dto/request.dto';

@Controller('deposit')
export class DepositController {
  constructor(private readonly depositService: DepositService) {}

  @Post('create')
  create(@Body() createDepositDto: CreateDepositDto) {
    return this.depositService.create(createDepositDto);
  }

  @Get('all')
  async findAll(@Query() query: QueryDepositDto) {
    return this.depositService.findAll(query);
  }

  @Get(':search/data')
  async findOne(@Param('search') id: string) {
    return await this.depositService.findOne(id);
  }

  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updateDepositDto: UpdateDepositDto) {
  //   return this.depositService.updateDeposit(updateDepositDto);
  // }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.depositService.remove(+id);
  }
}
