import {
  Body,
  Controller,
  Get,
  Logger,
  Param,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CreateTaxInvoice } from './dto/create-tax-invoice.dto';
import { InvoicesService } from './invoices.service';

@Controller('tax_invoices')
export class TaxInvoicesController {
  private logger = new Logger(TaxInvoicesController.name);

  constructor(private invoicesService: InvoicesService) {}

  @Get('/')
  async getAllTaxInvoices() {
    try {
      return {
        tax_invoices: await this.invoicesService.getAllTaxInvoice(),
      };
    } catch (error) {}
  }

  @Get('/:id')
  async getOneTaxInvoices(@Param('id') id: string) {
    const taxIId = +id;
    try {
      let tax_invoice = null;
      if (!isNaN(taxIId)) {
        tax_invoice = await this.invoicesService.getOneTaxInvoice(taxIId);
      }

      if (!tax_invoice) {
        tax_invoice = await this.invoicesService.getOneTaxInvoiceBySono(id);
      }
      return {
        tax_invoice: tax_invoice,
      };
    } catch (error) {}
  }

  @Post('/')
  @UsePipes(new ValidationPipe({ transform: true }))
  async createTaxInvoices(@Body() createTaxInvoices: CreateTaxInvoice) {
    this.logger.log('create tax invoices success');
    const orderId = createTaxInvoices.blh_pid;
    const username = createTaxInvoices.uname;
    const posNo = createTaxInvoices.pos_no || 1;
    try {
      const taxInvoice =
        await this.invoicesService.createTaxInvoiceWithTransaction(
          orderId,
          posNo,
          username,
        );
      return {
        message: 'create tax invoices success',
        tax_invoice: taxInvoice,
      };
    } catch (error) {}
  }
}
