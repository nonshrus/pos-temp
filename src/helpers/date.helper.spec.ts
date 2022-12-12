import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import MockDate from 'mockdate';
import { DateHelper } from './date.helper';

describe('DateHelper', () => {
  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true })],
      controllers: [],
      providers: [],
    }).compile();
  });

  afterEach(() => {
    MockDate.reset();
  });

  describe('todayLocal', () => {
    it('should return', async () => {
      MockDate.set('2022-12-11T17:00:59Z');
      expect(DateHelper.todayLocal()).toBe('2022-12-12');
      MockDate.set('2022-12-31T17:00:59Z');
      expect(DateHelper.todayLocal()).toBe('2023-01-01');
    });
  });

  describe('setDay', () => {
    it('should return correct', async () => {
      MockDate.set('2022-11-30T17:00:00Z');
      expect(DateHelper.setDateOfMonth(1)).toBe('2022-12-01');
    });

    it('should return correct 2', async () => {
      MockDate.set('2022-02-28T16:59:59Z');
      expect(DateHelper.setDateOfMonth(16)).toBe('2022-02-16');
    });

    it('should return correct 3', async () => {
      MockDate.set('2022-02-28T17:59:59Z');
      expect(DateHelper.setDateOfMonth(16)).toBe('2022-03-16');
    });

    it('should return correct 4', async () => {
      MockDate.set('2022-12-31T17:59:59Z');
      expect(DateHelper.setDateOfMonth(1)).toBe('2023-01-01');
      expect(DateHelper.setDateOfMonth(16)).toBe('2023-01-16');
    });
  });
});
