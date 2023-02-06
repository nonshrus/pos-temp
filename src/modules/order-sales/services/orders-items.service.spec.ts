import { Test } from '@nestjs/testing';
import { ProductsService } from '../../products/products.service';
import { PromotionsItemExchangeService } from '../../promotions/services/promotions-item-exchange.service';
import { PromotionsItemFreeService } from '../../promotions/services/promotions-item-free.service';
import { PromotionsItemSetService } from '../../promotions/services/promotions-item-set.service';
import { PromotionsItemStepDiscountService } from '../../promotions/services/promotions-item-step-discount.service';
import { PromotionsItemMemberService } from '../../promotions/services/promotions-item.member.service';
import { Connection } from 'typeorm';
import { OrderSalesService } from '../order-sales.service';
import { OrderItemRepository } from '../repositories/order-item.repository';
import { OrdersItemsFreeService } from './orders-items-free.service';
import { OrdersItemsService } from './orders-items.service';
import { BlDetailEntity } from '../../bills/entities/bl-detail.entity';

describe('OrdersItemsService', () => {
  let ordersItemsService: OrdersItemsService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [],
      providers: [
        OrdersItemsService,
        {
          provide: Connection,
          useValue: {},
        },
        {
          provide: PromotionsItemFreeService,
          useValue: {},
        },
        {
          provide: ProductsService,
          useValue: {},
        },
        {
          provide: OrderSalesService,
          useValue: {},
        },
        {
          provide: PromotionsItemMemberService,
          useValue: {},
        },
        {
          provide: PromotionsItemStepDiscountService,
          useValue: {},
        },
        {
          provide: PromotionsItemExchangeService,
          useValue: {},
        },

        {
          provide: PromotionsItemExchangeService,
          useValue: {},
        },
        {
          provide: PromotionsItemSetService,
          useValue: {},
        },
        {
          provide: OrdersItemsFreeService,
          useValue: {},
        },
        {
          provide: OrderItemRepository,
          useValue: {},
        },
      ],
    }).compile();

    ordersItemsService = moduleRef.get<OrdersItemsService>(OrdersItemsService);
  });

  describe('sumItemPriceTotal', () => {
    it('case soqty 2 and sopricunit 27, return 54', async () => {
      const stubOrderItem: Partial<BlDetailEntity> = {
        soqty: '2',
        sopricunit: '27',
      };
      expect(ordersItemsService.sumItemTotalPrice(stubOrderItem)).toEqual(54);
    });
    it('case soqty 24 and sopricunit 35, return 840', async () => {
      const stubOrderItem: Partial<BlDetailEntity> = {
        soqty: '24',
        sopricunit: '35',
      };
      expect(ordersItemsService.sumItemTotalPrice(stubOrderItem)).toEqual(840);
    });
    it('case soqty 1 and sopricunit 0, return 0', async () => {
      const stubOrderItem: Partial<BlDetailEntity> = {
        soqty: '1',
        sopricunit: '0',
      };
      expect(ordersItemsService.sumItemTotalPrice(stubOrderItem)).toEqual(0);
    });
  });

  describe('sumItemDiscountTotal', () => {
    it('case soqty 2 and sopricdisc 2, return 4', async () => {
      const stubOrderItem: Partial<BlDetailEntity> = {
        soqty: '2',
        sopricdisc: '2',
      };
      expect(ordersItemsService.sumItemTotalDiscount(stubOrderItem)).toEqual(4);
    });
    it('case soqty 24 and sopricdisc 3.33, return 79.92', async () => {
      const stubOrderItem: Partial<BlDetailEntity> = {
        soqty: '24',
        sopricdisc: '3.33',
      };
      expect(ordersItemsService.sumItemTotalDiscount(stubOrderItem)).toEqual(79.92);
    });
    it('case soqty 1 and sopricdisc 0, return 0', async () => {
      const stubOrderItem: Partial<BlDetailEntity> = {
        soqty: '1',
        sopricdisc: '0',
      };
      expect(ordersItemsService.sumItemTotalDiscount(stubOrderItem)).toEqual(0);
    });
  });

  describe('sumItemAmount', () => {
    it('case soqty 2 and sopricdisc 2 and sopricunit 27, return 50', async () => {
      const stubOrderItem: Partial<BlDetailEntity> = {
        soqty: '2',
        sopricdisc: '2',
        sopricunit: '27',
      };
      expect(ordersItemsService.sumItemAmount(stubOrderItem)).toEqual(50);
    });
    it('case soqty 24 and sopricdisc 3.33 and sopricunit 10, return 160.08', async () => {
      const stubOrderItem: Partial<BlDetailEntity> = {
        soqty: '24',
        sopricdisc: '3.33',
        sopricunit: '10',
      };
      expect(ordersItemsService.sumItemAmount(stubOrderItem)).toEqual(160.08);
    });
  });

  describe('sumItemQty', () => {
    it('case soqty 2 and untconv 1, return 2', async () => {
      const stubOrderItem: Partial<BlDetailEntity> = {
        soqty: '2',
        untconv: '1',
      };
      expect(ordersItemsService.sumItemQty(stubOrderItem)).toEqual(2);
    });
    it('case soqty 24 and untconv 6, return 144', async () => {
      const stubOrderItem: Partial<BlDetailEntity> = {
        soqty: '24',
        untconv: '6',
      };
      expect(ordersItemsService.sumItemQty(stubOrderItem)).toEqual(144);
    });
  });
  describe('sumItemsNetAmount', () => {
    it('case solineamt [150.00, 133.00, 140.00], return 423', async () => {
      const stubOrderItems: Partial<BlDetailEntity>[] = [
        {
          solineamt: '150.00',
        },
        {
          solineamt: '133.00',
        },
        {
          solineamt: '140.00',
        },
      ];
      expect(ordersItemsService.sumItemsNetAmount(stubOrderItems, stubOrderItems)).toEqual(423);
    });
    it('case solineamt [24.56, 15.00, 79.98], return 119.54', async () => {
      const stubOrderItems: Partial<BlDetailEntity>[] = [
        {
          solineamt: '24.56',
        },
        {
          solineamt: '15',
        },
        {
          solineamt: '79.98',
        },
      ];
      expect(ordersItemsService.sumItemsNetAmount(stubOrderItems, stubOrderItems)).toEqual(119.54);
    });
  });
});
