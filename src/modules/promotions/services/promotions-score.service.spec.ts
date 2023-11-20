import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/typeorm';
import { Connection } from 'typeorm';
import MockDate from 'mockdate';
import { PromotionsScoreService } from './promotions-score.service';

describe('PromotionsScoreService', () => {
  let promotionsScoreService: PromotionsScoreService;
  let connection: Connection;

  let mockConnection = {
    manager: {
      findOne: jest.fn(),
    },
    query: jest.fn(),
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        PromotionsScoreService,
        {
          provide: getConnectionToken(),
          useValue: mockConnection,
        },
      ],
    }).compile();

    promotionsScoreService = moduleRef.get<PromotionsScoreService>(PromotionsScoreService);
    connection = moduleRef.get<Connection>(Connection);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.spyOn(connection, 'query').mockReset();
  });
  // beforeEach(() => {
  //   jest.clearAllMocks();
  //   jest.spyOn(connection, 'query').mockReset();
  // });

  describe('isCustomerMember', () => {
    it('customer member should return true', async () => {
      jest.spyOn(connection, 'query').mockResolvedValue([
        {
          customer_code: '1234',
        },
      ]);
      const isCustomerMember = await promotionsScoreService.isCustomerMember('1234');
      expect(isCustomerMember).toBe(true);
    });
    it('customer cash work in should return false', async () => {
      jest.spyOn(connection, 'query').mockResolvedValue([
        {
          customer_code: '0000',
        },
      ]);
      const isCustomerMember = await promotionsScoreService.isCustomerMember('0000');
      expect(isCustomerMember).toBe(false);
    });
    it('not customer should return false', async () => {
      jest.spyOn(connection, 'query').mockResolvedValue([]);
      const isCustomerMember = await promotionsScoreService.isCustomerMember('123456');
      expect(isCustomerMember).toBe(false);
    });
  });

  describe('getPromotionScore', () => {
    it('date 2023-01-01 should return result', async () => {
      const date = '2023-01-01';
      const dataset = [
        {
          pro_date: '2023-01-01',
          pro_desc: 'date 01/66',
          pro_buy_rate: 200.0,
          pro_score_type: 'M',
          pro_score_rate: 2,
          pro_active: 'Y',
        },
      ];
      jest.spyOn(connection, 'query').mockResolvedValue(dataset);
      const result = await promotionsScoreService.getPromotionScore(date);
      expect(result).toBe(dataset[0]);
    });

    it('date 2023-01-02 should return undefined', async () => {
      const date = '2023-01-02';
      const dataset = [];
      jest.spyOn(connection, 'query').mockResolvedValue(dataset);
      const result = await promotionsScoreService.getPromotionScore(date);
      expect(result).toBeUndefined();
    });

    it('date 01/01/2023 should throw error date', async () => {
      const date = '01/01/2023';
      expect(promotionsScoreService.getPromotionScore(date)).rejects.toThrow(
        'date must be YYYY-MM-DD'
      );
    });
  });

  describe('addScoreToMember', () => {
    it('date 2023-01-01 type multi should return result', async () => {
      const customerCode = '63071';
      const currentScore = 8;
      const orderNetAmount = 300.0;
      const dataSet = [
        {
          pro_date: '2023-01-01',
          pro_desc: 'date 01/66',
          pro_buy_rate: '200.00',
          pro_score_type: 'M',
          pro_score_rate: '2.00',
          pro_active: 'Y',
        },
      ];
      jest.spyOn(promotionsScoreService, 'isCustomerMember').mockResolvedValue(true);
      jest.spyOn(promotionsScoreService, 'getPromotionScore').mockResolvedValue(dataSet[0]);

      const result = await promotionsScoreService.addScoreToMember(
        customerCode,
        currentScore,
        orderNetAmount
      );
      expect(result).toBe(16);
    });

    it('date 2023-01-02 type should return result', async () => {
      MockDate.set('2023-01-02');
      const customerCode = '63071';
      const currentScore = 8;
      const orderNetAmount = 300.0;
      const dataSet = [
        {
          pro_date: '2023-01-02',
          pro_desc: 'date 02/66',
          pro_buy_rate: '300.0',
          pro_score_type: 'S',
          pro_score_rate: '20',
          pro_active: 'Y',
        },
      ];
      jest.spyOn(promotionsScoreService, 'isCustomerMember').mockResolvedValue(true);
      jest.spyOn(promotionsScoreService, 'getPromotionScore').mockResolvedValue(dataSet[0]);

      const result = await promotionsScoreService.addScoreToMember(
        customerCode,
        currentScore,
        orderNetAmount
      );
      expect(result).toBe(28);
      MockDate.reset();
    });
  });
});
