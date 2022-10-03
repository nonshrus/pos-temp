import { Injectable, Logger } from '@nestjs/common';
import { BlDetailEntity } from 'src/modules/bills/entities/bl-detail.entity';

@Injectable()
export class OrdersItemsHelper {
  private readonly logger = new Logger(OrdersItemsHelper.name);

  sumItemAmount(orderItem: Partial<BlDetailEntity>): number {
    const price = +orderItem.sopricunit,
      saleQty = +orderItem.soqty,
      discount = +orderItem.sopricdisc;
    this.logger.debug(`sumItemAmount ${price}`, orderItem);

    if (orderItem.solinetype === 'S') {
      return Math.round((price - discount) * saleQty);
    }
    // item price per unit
    return (price - discount) * saleQty;
  }

  sumItemQty(orderItem: Partial<BlDetailEntity>) {
    return parseFloat(orderItem.soqty) * parseFloat(orderItem.untconv);
  }
}
