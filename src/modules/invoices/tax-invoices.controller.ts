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
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { UpdateTaxInvoiceDto } from './dto';
import { InvoicesService } from './invoices.service';

@Controller('tax_invoices')
export class TaxInvoicesController {
  private logger = new Logger(TaxInvoicesController.name);

  constructor(private invoicesService: InvoicesService) {}

  @Get('/')
  async getAllTaxInvoices() {
    try {
      return {
        data: await this.invoicesService.getAllTaxInvoice(),
      };
    } catch (error) {}
  }

  @Get('/:tax_invoice_no')
  async getTaxInvoice(@Param('tax_invoice_no') taxInvoiceNo: string) {
    const tax_invoice = await this.invoicesService.getOneTaxInvoiceBySono(taxInvoiceNo);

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
    @Body() updateTaxInvoice: UpdateTaxInvoiceDto,
  ) {
    this.logger.log(`update tax invoice ${taxInvoiceNo} success`);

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
