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
import { CompletedTaxInvoiceDto } from './dto/completed-tax-invoice.dto';
import { CreateTaxInvoice } from './dto/create-tax-invoice.dto';
import { UpdateTaxInvoice } from './dto/update-tax-invoice.dto';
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
    this.logger.log('create tax invoices start process');
    const orderId = parseInt(createTaxInvoices.blh_pid);
    const username = createTaxInvoices.uname;
    const posNo = createTaxInvoices.pos_no || '1';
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

  @Put('/:tax_invoice_id')
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateTaxInvoices(
    @Param('tax_invoice_id') tax_invoice_id: string,
    @Body() updateTaxInvoice: UpdateTaxInvoice,
  ) {
    this.logger.log('update tax invoice success');
    const orderId = parseInt('' + tax_invoice_id);

    try {
      const taxInvoice =
        await this.invoicesService.updateTaxInvoiceWithTransaction(
          orderId,
          updateTaxInvoice,
        );
      return {
        message: 'update tax invoices success',
        tax_invoice: taxInvoice,
      };
    } catch (error) {}
  }

  // * เริ่ม completed tax invoice 2021-09-27
  @Post('/completed')
  @UsePipes(new ValidationPipe({ transform: true }))
  async completedTaxInvoices(
    @Body()
    completedTaxInvoice: CompletedTaxInvoiceDto,
  ) {
    this.logger.log('start completed tax invoice success');

    try {
      const taxInvoice =
        await this.invoicesService.completedTaxInvoiceWithTransaction(
          completedTaxInvoice,
        );
      return {
        message: 'completed tax invoices success',
        tax_invoice: taxInvoice,
      };
    } catch (error) {
      this.logger.error(error);

      if (error.code === 400) {
        throw new BadRequestException('Wrong Param');
      }

      if (error.code === 404 || error.code === undefined) {
        throw new NotFoundException('Not Found');
      }

      throw new InternalServerErrorException('Something wrong');
    }
  }

  // ! delicate ยกเลิกการใช้งาน 2021-09-27
  @Put('/:tax_invoice_id/issued')
  @UsePipes(new ValidationPipe({ transform: true }))
  async issuedTaxInvoices(
    @Param('tax_invoice_id') tax_invoice_id: string,
    // @Body() updateTaxInvoice: UpdateTaxInvoice,
  ) {
    this.logger.log('start issued tax invoice success');
    const orderId = parseInt('' + tax_invoice_id);

    try {
      const taxInvoice =
        await this.invoicesService.issuedTaxInvoiceWithTransaction(orderId);
      return {
        message: 'issued tax invoices success',
        tax_invoice: taxInvoice,
      };
    } catch (error) {}
  }
}
