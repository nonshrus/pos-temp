import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class ItemBarcodeService {
  private logger = new Logger(ItemBarcodeService.name);
}
