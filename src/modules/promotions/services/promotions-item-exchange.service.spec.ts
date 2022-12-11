import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/typeorm';
import { Connection } from 'typeorm';
import { ItemExchangeNotCorrectException } from '../exceptions/item-exchange-not-corrent.excaption';
import { PromotionsItemExchangeService } from './promotions-item-exchange.service';

describe('PromotionsItemExchangeService', () => {
  let promotionsItemExchangeService: PromotionsItemExchangeService;
  let myposConnection = Connection;

  let mockMyposConnection = {
    manager: {
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(() => {
        return {
          andWhere: jest.fn(),
          getMany: jest.fn(),
        };
      }),
    },
  };
  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [],
      providers: [
        PromotionsItemExchangeService,
        {
          provide: getConnectionToken(),
          useValue: mockMyposConnection,
        },
      ],
    }).compile();

    promotionsItemExchangeService = moduleRef.get<PromotionsItemExchangeService>(
      PromotionsItemExchangeService
    );

    myposConnection = moduleRef.get(getConnectionToken());
  });

  describe('getAllItemExchanges', () => {
    it('should return an array of item exchanges', async () => {
      const stubItemExchanges = [
        { iewhs: '991', ieiprod: '0200700049', iepricunit: '14.00', tblactive: null },
      ];
      const stubResult = {
        iewhs: '991',
        ieiprod: '0200700049',
        iepricunit: '14.00',
        tblactive: null,
      };

      mockMyposConnection.manager.createQueryBuilder.mockReturnValue({
        andWhere: jest.fn().mockReturnValue('ex.ieiprod = :barcode'),
        getMany: jest.fn().mockResolvedValue(stubItemExchanges),
      });

      expect(await promotionsItemExchangeService.getAllItemExchanges('001')).toMatchObject(
        stubItemExchanges
      );
    });
  });
  describe('getDiscountFromPromotionTypeE', () => {
    it('should return discount', async () => {
      const stubItemExchanges = [
        { iewhs: '991', ieiprod: '0200700049', iepricunit: '14.00', tblactive: null },
        { iewhs: '991', ieiprod: '0200700048', iepricunit: '8.33', tblactive: null },
      ];

      const stubPrice = 25;
      const stubDiscount = stubPrice - parseFloat(stubItemExchanges[0].iepricunit);

      mockMyposConnection.manager.createQueryBuilder.mockReturnValue({
        andWhere: jest.fn().mockReturnValue('ex.ieiprod = :barcode'),
        getMany: jest.fn().mockResolvedValue(stubItemExchanges),
      });

      expect(
        await promotionsItemExchangeService.getDiscountFromPromotionTypeE(
          '001',
          '0200700049',
          stubPrice
        )
      ).toEqual(stubDiscount);

      const stubItemExchanges2 = [
        { iewhs: '991', ieiprod: '0200700048', iepricunit: '8.33', tblactive: null },
      ];
      mockMyposConnection.manager.createQueryBuilder.mockReturnValue({
        andWhere: jest.fn().mockReturnValue('ex.ieiprod = :barcode'),
        getMany: jest.fn().mockResolvedValue(stubItemExchanges2),
      });
      const stubPrice2 = 25;
      const stubDiscount2 = stubPrice - parseFloat(stubItemExchanges[1].iepricunit);
      expect(
        await promotionsItemExchangeService.getDiscountFromPromotionTypeE(
          '991',
          '0200700048',
          stubPrice2
        )
      ).toEqual(stubDiscount2);
    });

    it('should return throw', async () => {
      const stubItemExchanges = [
        { iewhs: '991', ieiprod: '0200700049', iepricunit: '14.00', tblactive: null },
        { iewhs: '991', ieiprod: '0200700048', iepricunit: '8.33', tblactive: null },
      ];

      const stubPrice = 25;
      const stubDiscount = stubPrice - parseFloat(stubItemExchanges[0].iepricunit);

      mockMyposConnection.manager.createQueryBuilder.mockReturnValue({
        andWhere: jest.fn(),
        getMany: jest.fn().mockResolvedValue([]),
      });

      await expect(
        promotionsItemExchangeService.getDiscountFromPromotionTypeE('001', '0200700049', stubPrice)
      ).rejects.toThrow(ItemExchangeNotCorrectException);
    });
  });
});
