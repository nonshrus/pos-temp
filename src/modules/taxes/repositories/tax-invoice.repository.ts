import { EntityRepository, Repository } from 'typeorm';
import { TaxInvoiceEntity } from '../entities/tax-invoice.entity';

@EntityRepository(TaxInvoiceEntity)
export class TaxInvoiceRepository extends Repository<TaxInvoiceEntity> {}
