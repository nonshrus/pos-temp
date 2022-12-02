import { Test } from '@nestjs/testing';
import typeorm, { Connection } from 'typeorm';
import { OrderRepository } from './repositories/order.repository';
import { VatService } from './vat.service';
import { OrdersService } from './services/orders.service';
import { PromptpayService } from '../payments/services/promptpay.service';
import { CustomerCouponsService } from '../customers/customer-coupons.service';
import { CustomerScoresService } from '../customers/customer-scores.service';
import { CustomersService } from '../customers/customers.service';
import { OrderSalesHistoryService } from './order-sales-history.service';
import { PaymentsService } from '../payments/payments.service';
import { SaleCheckingService } from './sale-checking.service';
import { getConnectionToken, getRepositoryToken } from '@nestjs/typeorm';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { OrderNotCorrectException } from './exceptions/order-not-correct.exeption';
import { OrderSalesController } from './order-sales.controller';
import { OrderSalesService } from './order-sales.service';
import { InvoicesService } from '../invoices/invoices.service';
import { OrdersItemsService } from './services/orders-items.service';

describe('PromptpayService', () => {
  let promptpayService: PromptpayService;
  let ordersService: OrdersService;
  let orderSalesController: OrderSalesController;
  let orderSalesService: OrderSalesService;
  let invoicesService: InvoicesService;
  let customerCouponsService: CustomerCouponsService;
  let ordersItemsService: OrdersItemsService;
  let vatService: VatService;

  let mockOrderRepository = jest.fn(() => {
    return {
      findOne: jest.fn(),
    };
  });

  let mockMyposConnection = {
    manager: {
      findOne: jest.fn(),
    },
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [OrderSalesController],
      providers: [
        OrdersService,
        {
          provide: getConnectionToken(),
          useValue: mockMyposConnection,
        },
        {
          provide: OrderRepository,
          useClass: mockOrderRepository,
        },
        {
          provide: OrderSalesService,
          useValue: {},
        },
        {
          provide: OrdersItemsService,
          useValue: {},
        },
        {
          provide: InvoicesService,
          useValue: {},
        },
        {
          provide: VatService,
          useValue: {},
        },
        {
          provide: CustomerCouponsService,
          useValue: {},
        },
        {
          provide: CustomerScoresService,
          useValue: {},
        },
        {
          provide: CustomersService,
          useValue: {},
        },
        {
          provide: OrderSalesHistoryService,
          useValue: {},
        },
        {
          provide: PaymentsService,
          useValue: {},
        },
        {
          provide: SaleCheckingService,
          useValue: {},
        },
        {
          provide: PromptpayService,
          useValue: {
            generateQrCode: jest.fn(),
          },
        },
      ],
    }).compile();

    ordersService = moduleRef.get<OrdersService>(OrdersService);
    orderSalesController = moduleRef.get<OrderSalesController>(OrderSalesController);
    // orderRepository = moduleRef.get<BlHeaderEntity>(getRepositoryToken(BlHeaderEntity));
  });

  // describe('getPromptpay', () => {
  //   it('should return qrcode string', async () => {
  //     const mockGetPromptpayResult =
  //       '00020101021229370016A000000677010111011300668123456785802TH530376454044.2263045D49';
  //     const mockResult = { qrcode_string: mockGetPromptpayResult };
  //     jest.spyOn(ordersService, 'getPromptpay').mockResolvedValue(mockGetPromptpayResult);

  //     const qrcode = await orderSalesController.getPromptpay('BL111');
  //     console.log(qrcode);
  //     expect(qrcode).toEqual(mockResult);
  //   });

  //   it('should return throw', async () => {
  //     const result =
  //       '00020101021229370016A000000677010111011300668123456785802TH530376454044.2263045D49';

  //     // jest.spyOn(promptpayService, 'generateQrCode').mockImplementation(() => result);

  //     await expect(orderSalesController.getPromptpay('BL111')).rejects.toThrow(
  //       OrderNotCorrectException
  //     );
  //   });
  // });
});
