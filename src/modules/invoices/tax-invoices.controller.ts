import {
  BadRequestException,
  Body,
  Controller,
  Get,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CommonHttpException } from 'src/common/common-http.exception';
import { GetAllTaxInvoice, UpdateTaxInvoiceDto } from './dto';
import { InvoicesService } from './invoices.service';

@Controller('tax_invoices')
export class TaxInvoicesController {
  private logger = new Logger(TaxInvoicesController.name);

  constructor(private invoicesService: InvoicesService) {}

  @Get('/')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getAllTaxInvoices(@Query() queryString: GetAllTaxInvoice) {
    const _page = queryString.page;
    const _pageSize = queryString.pageSize;
    this.logger.log(`Get list tax invoice page ${_page} and pageSize ${_pageSize}`);
    try {
      return {
        data: await this.invoicesService.getAllTaxInvoice(queryString),
      };
    } catch (error) {
      this.logger.error(error);
      throw new CommonHttpException(error);
    }
  }

  @Get('/:tax_invoice_no')
  async getTaxInvoice(@Param('tax_invoice_no') taxInvoiceNo: string) {
    const tax_invoice = await this.invoicesService.getTaxInvoiceWithItems(taxInvoiceNo);

    if (!tax_invoice) {
      throw new NotFoundException(`Not found ${taxInvoiceNo}`);
    }

    return {
      data: tax_invoice,
    };
  }

  @Get('/:tax_invoice_no/items')
  async getItemsTaxInvoices(@Param('tax_invoice_no') taxInvoiceNo: string) {
    const tax_invoice = await this.invoicesService.getTaxInvoiceItems(taxInvoiceNo);

    return {
      data: tax_invoice,
    };
  }

  @Put('/:tax_invoice_no')
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateTaxInvoices(
    @Param('tax_invoice_no') taxInvoiceNo: string,
    @Body() updateTaxInvoice: UpdateTaxInvoiceDto
  ) {
    this.logger.log(`Update tax invoice ${taxInvoiceNo}`);
    // this.logger.debug({ updateTaxInvoice });

    const taxInvoice = await this.invoicesService.updateTaxInvoice(taxInvoiceNo, updateTaxInvoice);
    return {
      message: 'update tax invoices success',
      data: taxInvoice,
    };
  }

  @Post('/:tax_invoice_no/completed')
  @UsePipes(new ValidationPipe({ transform: true }))
  async completedTaxInvoices(@Param('tax_invoice_no') taxInvoiceNo: string) {
    this.logger.log('start completed tax invoice success');

    const taxInvoice = await this.invoicesService.completedTaxInvoice(taxInvoiceNo);
    return {
      message: 'completed tax invoices success',
      data: taxInvoice,
    };
  }

  @Post('/:tax_invoice_no/cancel')
  @UsePipes(new ValidationPipe({ transform: true }))
  async cancelTaxInvoices(@Param('tax_invoice_no') taxInvoiceNo: string) {
    this.logger.log('start completed tax invoice success');

    const taxInvoice = await this.invoicesService.cancelTaxInvoice(taxInvoiceNo);
    return {
      message: 'cancel tax invoices success',
      data: taxInvoice,
    };
  }
}
