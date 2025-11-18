import { Injectable, Logger } from '@nestjs/common';
import { NumberHelper } from '../../../helpers';
import { BlDetailEntity } from '../../bills/entities/bl-detail.entity';

@Injectable()
export class OrdersItemsHelper {
  private readonly logger = new Logger(OrdersItemsHelper.name);

  sumItemAmount(orderItem: Partial<BlDetailEntity>): number {
    const price = +orderItem.sopricunit || 0.0,
      saleQty = +orderItem.soqty || 0.0,
      discount = +orderItem.sopricdisc || 0.0;

    if (orderItem.solinetype === 'S') {
      return +NumberHelper.numberFormat2digit(Math.round((price - discount) * saleQty)) || 0.0;
    }
    // item price per unit
    return +NumberHelper.numberFormat2digit((price - discount) * saleQty) || 0.0;
  }

  sumItemQty(orderItem: Partial<BlDetailEntity>): number {
    return (
      +NumberHelper.numberFormat2digit(
        parseFloat(orderItem.soqty) * parseFloat(orderItem.untconv)
      ) || 0
    );
  }

  sumItemTotalPrice(orderItem: Partial<BlDetailEntity>): number {
    // return parseFloat(orderItem.soqty) * parseFloat(orderItem.sopricunit) || 0;
    return (
      +NumberHelper.numberFormat2digit(
        parseFloat(orderItem.soqty) * parseFloat(orderItem.sopricunit)
      ) || 0
    );
  }

  sumItemTotalDiscount(orderItem: Partial<BlDetailEntity>): number {
    // return parseFloat(orderItem.soqty) * parseFloat(orderItem.sopricdisc) || 0;
    return (
      +NumberHelper.numberFormat2digitV2(
        parseFloat(orderItem.soqty) * parseFloat(orderItem.sopricdisc)
      ) || 0
    );
  }

  sumItemsNetAmount(
    beforeItems: Partial<BlDetailEntity>[],
    nextItems: Partial<BlDetailEntity>[]
  ): number {
    const lastAmount = beforeItems.reduce((sum, d) => parseFloat(d.solineamt) + sum, 0.0);
    const newAmount = nextItems.reduce((sum, line) => {
      return sum + parseFloat(line.solineamt);
    }, 0.0);

    const seqs = nextItems.map((newItem) => newItem.soserlno);
    const oldAmount = beforeItems
      .filter((oldItem) => seqs.includes(oldItem?.soserlno))
      .reduce((sum, d) => parseFloat(d.solineamt) + sum, 0.0);
    const oldTotal = lastAmount - oldAmount;
    const nextAmount = oldTotal + newAmount;
    return nextAmount;
    // return orderItems.reduce((sum, line) => {
    //   return sum + parseFloat(line.solineamt);
    // }, 0.0);
  }

  sumItemsTotalPrice(
    beforeItems: Partial<BlDetailEntity>[],
    nextItems: Partial<BlDetailEntity>[]
  ): number {
    const lastAmount = beforeItems.reduce((sum, d) => parseFloat(d.sopricamt) + sum, 0.0);
    const newAmount = nextItems.reduce((sum, line) => {
      return sum + parseFloat(line.sopricamt);
    }, 0.0);

    const seqs = nextItems.map((newItem) => newItem.soserlno);
    const oldAmount = beforeItems
      .filter((oldItem) => seqs.includes(oldItem?.soserlno))
      .reduce((sum, d) => parseFloat(d.sopricamt) + sum, 0.0);
    const oldTotal = lastAmount - oldAmount;
    const nextAmount = oldTotal + newAmount;
    return nextAmount;
    // return orderItems.reduce((sum, line) => {
    //   return sum + parseFloat(line.sopricamt);
    // }, 0.0);
  }

  sumItemsTotalDiscount(
    beforeItems: Partial<BlDetailEntity>[],
    nextItems: Partial<BlDetailEntity>[]
  ): number {
    const lastAmount = beforeItems.reduce((sum, d) => parseFloat(d.sodiscamt) + sum, 0.0);
    const newAmount = nextItems.reduce((sum, line) => {
      return sum + parseFloat(line.sodiscamt);
    }, 0.0);

    const seqs = nextItems.map((newItem) => newItem.soserlno);
    const oldAmount = beforeItems
      .filter((oldItem) => seqs.includes(oldItem?.soserlno))
      .reduce((sum, d) => parseFloat(d.sodiscamt) + sum, 0.0);
    const oldTotal = lastAmount - oldAmount;
    const nextAmount = oldTotal + newAmount;
    return nextAmount;
    // return orderItems.reduce((sum, line) => {
    //   return sum + parseFloat(line.sodiscamt);
    // }, 0.0);
  }
}
