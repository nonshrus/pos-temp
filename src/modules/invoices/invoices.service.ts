import { Injectable, Logger } from '@nestjs/common';
import { Connection } from 'typeorm';
import { BlDetailRepository } from '../bills/repositories/bl-detail.repository';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { BiHeaderRepository } from './repositories/bi-detail.repository';
import { BiDetailRepository } from './repositories/bi-header.repository';

@Injectable()
export class InvoicesService {
  private logger = new Logger(InvoicesService.name);

  constructor(
    private myposConnection: Connection,
    private blHeaderRepository: BlHeaderRepository,
    private blDetailRepository: BlDetailRepository,
    private biHeaderRepository: BiHeaderRepository,
    private biDetailRepository: BiDetailRepository,
  ) {}

  getAllTaxInvoice({ skip, take } = { skip: 0, take: 10 }) {
    return this.biHeaderRepository.find({
      skip,
      take,
      order: { bisono: 'DESC' },
    });
  }

  getAllItemTaxInvoice() {
    return this.biDetailRepository.find();
  }

  getOneTaxInvoice(texInvoiceId: number) {
    const params = { bih_pid: texInvoiceId };
    return this.biHeaderRepository.findOne(params);
  }

  getOneTaxInvoiceBySono(bino: string) {
    const params = { bino: bino };
    return this.biHeaderRepository.findOne(params);
  }

  getOneItemTaxInvoice(itemTexInvoiceId: number) {
    const params = { bid_pid: itemTexInvoiceId };
    return this.biDetailRepository.findOne(params);
  }

  createTaxInvoice() {}
}
