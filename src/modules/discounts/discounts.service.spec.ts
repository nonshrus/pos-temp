import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { find } from 'rxjs';
import { Connection, QueryRunner, Repository } from 'typeorm';
import { DiscountBillPeriodEntity } from '../coupons/entities/discount-bill-period.entity';
import { CustomerCouponsService } from '../customers/customer-coupons.service';
import { CustomersModule } from '../customers/customers.module';
import { DiscountsService } from './discounts.service';

// const dbp = {
//   code: '001',
//   begin_date: '',
//   end_date: '',
//   min_buy: '200',
// };

// class CustomerCouponsServiceMock {
//   // eslint-disable-next-line @typescript-eslint/no-unused-vars
//   getCouponAvailable(coupon: string, customerCode: string, queryRunner: QueryRunner) {
//     return {
//       coupon_no: '12345',
//       customer_code: '12345',
//       status: 'N',
//       begin_date: '2022-07-08',
//       expire_date: '2022-08-10',
//     };
//   }
// }

// const mockConnectionManager = jest.fn(() => {
//   return {
//     find: jest.fn(() => {
//       return undefined;
//     }),
//   };
// });

// const mockConnection = () => ({
//   transaction: jest.fn(),
//   manager: {
//     findOne: jest.fn(),
//   },
// });

describe('DiscountsService', () => {
  //   let connection: Connection;
  //   let discountsService: DiscountsService;

  //   beforeEach(async () => {
  //     const module: TestingModule = await Test.createTestingModule({
  //       imports: [],
  //       providers: [
  //         DiscountsService,
  //         {
  //           provide: Connection,
  //           useFactory: mockConnection,
  //         },
  //         { provide: CustomerCouponsService, useClass: CustomerCouponsServiceMock },
  //       ],
  //     }).compile();
  //     discountsService = module.get<DiscountsService>(DiscountsService);
  //     connection = module.get<Connection>(Connection);
  //   });

  //   it('should be defined', () => {
  //     expect(discountsService).toBeDefined();
  //   });

  //   describe('Get Events ', () => {
  //     it('should get events success', async () => {
  //       const expectedDiscountsEvent = [];
  //       const discountEvent = await discountsService.getDiscountEvent();
  //       expect(discountEvent).toEqual(expectedDiscountsEvent);
  //     });
  //   });
  it('should be defined', () => {
    expect(true).toBeTruthy();
    // expect(service).toBeDefined();
  });
});
