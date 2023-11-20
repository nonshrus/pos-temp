import { Test } from '@nestjs/testing';
import { PromptpayService } from '../../payments/services/promptpay.service';
import { Connection } from 'typeorm';
import { OrderRepository } from '../repositories/order.repository';
import { VatService } from '../vat.service';
import { OrdersService } from './orders.service';
import { CustomerCouponsService } from '../../customers/customer-coupons.service';
import { CustomerScoresService } from '../../customers/customer-scores.service';
import { CustomersService } from '../../customers/customers.service';
import { OrderSalesHistoryService } from '../order-sales-history.service';
import { PaymentsService } from '../../payments/payments.service';
import { SaleCheckingService } from '../sale-checking.service';
import { getConnectionToken, getRepositoryToken } from '@nestjs/typeorm';
import { BlHeaderEntity } from '../../bills/entities/bl-header.entity';
import { OrderNotCorrectException } from '../exceptions/order-not-correct.exeption';
import { OrderPaymentNotCorrectException } from '../exceptions/order-payment-not-correct.excaption';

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

  describe('isOrderPaymentCompleted', () => {
    it('should call success', async () => {
      const stubOrder = {
        sono: 'order1',
        sonetamt: '100',
        sonetamt_credit: '0',
        sonetamt_transfer: '0',
        sonetamt_cash: '100',
        sodisc_score: '0',
      };

      const stubOrder2 = {
        sono: 'order2',
        sonetamt: '100.11',
        sonetamt_credit: '50',
        sonetamt_transfer: '0',
        sonetamt_cash: '51',
        sodisc_score: '0',
      };

      const stubOrder3 = {
        sono: 'order3',
        sonetamt: '224.96',
        sonetamt_credit: '142',
        sonetamt_transfer: '0',
        sonetamt_cash: '82.96',
        sodisc_score: '0',
      };

      const stubOrder4 = {
        sono: 'order4',
        sonetamt: '73',
        sonetamt_credit: '0',
        sonetamt_transfer: '0',
        sonetamt_cash: '103',
        sodisc_score: '0',
      };

      const stubOrder5 = {
        sono: 'order5',
        sonetamt: '73',
        sonetamt_credit: '0',
        sonetamt_transfer: '0',
        sonetamt_cash: '73',
        sodisc_score: '60',
      };

      expect(ordersService.isOrderPaymentCompleted(stubOrder)).toBeDefined();
      expect(ordersService.isOrderPaymentCompleted(stubOrder2)).toBeDefined();
      expect(ordersService.isOrderPaymentCompleted(stubOrder3)).toBeDefined();
      expect(ordersService.isOrderPaymentCompleted(stubOrder4)).toBeDefined();
      expect(ordersService.isOrderPaymentCompleted(stubOrder5)).toBeDefined();
    });

    it('should return throw', async () => {
      const stubOrder = {
        sono: 'order1',
        sonetamt: '224.96',
        sonetamt_credit: '142',
        sonetamt_transfer: '0',
        sonetamt_cash: '82.95',
        sodisc_score: '0',
      };

      const stubOrder2 = {
        sono: 'order2',
        sonetamt: '100.11',
        sonetamt_credit: '50',
        sonetamt_transfer: '0',
        sonetamt_cash: '50',
        sodisc_score: '0',
      };

      // const stubOrder3 = {
      //   sono: 'order3',
      //   sonetamt: '224.96',
      //   sonetamt_credit: '142',
      //   sonetamt_transfer: '0',
      //   sonetamt_cash: '82.96',
      //   sodisc_score: '60',
      // };

      expect(ordersService.isOrderPaymentCompleted(stubOrder)).rejects.toThrow(
        OrderPaymentNotCorrectException
      );
      expect(ordersService.isOrderPaymentCompleted(stubOrder2)).rejects.toThrow(
        OrderPaymentNotCorrectException
      );
      // expect(ordersService.isOrderPaymentCompleted(stubOrder3)).rejects.toThrow(
      //   OrderPaymentNotCorrectException
      // );
    });
  });
});
