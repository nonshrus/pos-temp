import { Controller, Get, Logger, Param } from '@nestjs/common';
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
}
