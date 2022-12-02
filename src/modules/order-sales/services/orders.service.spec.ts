import { Test } from '@nestjs/testing';
import typeorm, { Connection } from 'typeorm';
import { OrderRepository } from '../repositories/order.repository';
import { VatService } from '../vat.service';
import { OrdersService } from './orders.service';
import { PromptpayService } from '../../payments/services/promptpay.service';
import { CustomerCouponsService } from '../../customers/customer-coupons.service';
import { CustomerScoresService } from '../../customers/customer-scores.service';
import { CustomersService } from '../../customers/customers.service';
import { OrderSalesHistoryService } from '../order-sales-history.service';
import { PaymentsService } from '../../payments/payments.service';
import { SaleCheckingService } from '../sale-checking.service';
import { getConnectionToken, getRepositoryToken } from '@nestjs/typeorm';
import { BlHeaderEntity } from '../../bills/entities/bl-header.entity';
import { OrderNotCorrectException } from '../exceptions/order-not-correct.exeption';

describe('OrdersService', () => {
  let promptpayService: PromptpayService;
  let ordersService: OrdersService;
  let myposConnection: Connection;
  let orderRepository: OrderRepository;
  let vatService: VatService;
  let customerCouponsService: CustomerCouponsService;
  let customerScoresService: CustomerScoresService;
  let customersService: CustomersService;
  let orderSalesHistoryService: OrderSalesHistoryService;
  let paymentsService: PaymentsService;
  let saleCheckingService: SaleCheckingService;

  // beforeEach(() => {
  //   promptpayService = new PromptpayService();
  //   ordersService = new OrdersService(
  //     myposConnection,
  //     orderRepository,
  //     vatService,
  //     customerCouponsService,
  //     customerScoresService,
  //     customersService,
  //     orderSalesHistoryService,
  //     paymentsService,
  //     saleCheckingService,
  //     promptpayService
  //   );
  // });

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
  // let mockMyposConnection = jest.fn(() => {
  //   return {
  //     manager: jest.fn(),
  //     // manager: jest.fn().mockReturnValue({
  //     //   findOne: jest.fn(),
  //     // }),
  //   };
  // });

  // const MockedRepository = {
  //   create: jest.fn(),
  //   save: jest.fn(),
  // };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: getConnectionToken(),
          useValue: mockMyposConnection,
          // useValue: {
          //   manager: jest.fn(() => {
          //     return {
          //       findOne: jest.fn(),
          //     };
          //   }),
          // },
        },
        {
          provide: OrderRepository,
          useClass: mockOrderRepository,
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
    promptpayService = moduleRef.get<PromptpayService>(PromptpayService);
    myposConnection = moduleRef.get<Connection>(Connection);
    // myposConnection = moduleRef.get<Connection>(getConnectionToken());
    // orderRepository = moduleRef.get<BlHeaderEntity>(getRepositoryToken(BlHeaderEntity));
  });

  describe('getPromptpay', () => {
    it('should return qrcode string', async () => {
      const result =
        '00020101021229370016A000000677010111011300668123456785802TH530376454044.2263045D49';
      const resultFindOne = {
        sonetamt: '4.22',
      };
      jest.spyOn(promptpayService, 'generateQrCode').mockImplementation(() => result);
      mockMyposConnection.manager.findOne.mockResolvedValue(resultFindOne);

      const qrcode = await ordersService.getPromptpay('BL111');
      console.log(qrcode);
      expect(qrcode).toBe(result);
    });

    it('should return throw', async () => {
      const result =
        '00020101021229370016A000000677010111011300668123456785802TH530376454044.2263045D49';
      const resultFindOne = undefined;

      jest.spyOn(promptpayService, 'generateQrCode').mockImplementation(() => result);
      mockMyposConnection.manager.findOne.mockResolvedValue(resultFindOne);

      await expect(ordersService.getPromptpay('BL111')).rejects.toThrow(OrderNotCorrectException);
    });
  });
});
