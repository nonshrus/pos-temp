import { EntityRepository, Repository } from 'typeorm';
import { ItemBarcodeEntity } from '../entities/item-barcode.entity';

@EntityRepository(ItemBarcodeEntity)
export class ItemBarcodeRepository extends Repository<ItemBarcodeEntity> {}
