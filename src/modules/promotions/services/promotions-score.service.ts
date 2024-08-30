import { BadRequestException, Injectable } from '@nestjs/common';
import { Connection } from 'typeorm';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);

import {
  IResultQueryIsCustomerMember,
  IResultQueryPromotionScore,
} from '../interface/promotions-score.interface';

@Injectable()
export class PromotionsScoreService {
  constructor(private readonly connection: Connection) {}

  async isCustomerMember(customerCode: string): Promise<boolean> {
    if (customerCode === '0000') return false;
    const isCustomerMember = (await this.connection.query(
      `
      SELECT
        c.cstcode as customer_code
      FROM customer c
      WHERE c.cstcode = ?
      AND c.cstactive != 'N'
      LIMIT 1;
    `,
      [customerCode]
    )) as IResultQueryIsCustomerMember[];
    return isCustomerMember[0]?.customer_code ? true : false;
  }

  async getPromotionScore(proDate: string): Promise<IResultQueryPromotionScore | undefined> {
    const isDateValid = dayjs(proDate, 'YYYY-MM-DD', true).isValid();
    if (!isDateValid) {
      throw new BadRequestException({ statusCode: 400, message: 'date must be YYYY-MM-DD' });
    }

    const result = (await this.connection.query(
      `
      SELECT
        ps.pro_date,
        ps.pro_desc,
        ps.pro_buy_rate,
        ps.pro_score_type,
        ps.pro_score_rate,
        ps.pro_active
      FROM pro_score ps
      WHERE ps.pro_date = ?
      AND ps.pro_active = 'Y'
      LIMIT 1;
    `,
      [proDate]
    )) as IResultQueryPromotionScore[];
    return (result && result[0]) || undefined;
  }

  async addScoreToMember(customerCode: string, currentScore: number, orderNetAmount: number) {
    let newScore = currentScore;
    const currentDate = dayjs(dayjs()).tz('Asia/Bangkok').format('YYYY-MM-DD');
    console.log(`adding date: ${currentDate}`);
    await this.isCustomerMember(customerCode);
    const proDate = await this.getPromotionScore(currentDate);
    console.log(`adding pro date: `, proDate);
    if (proDate) {
      if (orderNetAmount >= parseFloat(proDate.pro_buy_rate)) {
        switch (proDate.pro_score_type) {
          case 'S': {
            newScore = currentScore + parseFloat(proDate.pro_score_rate);
            break;
          }
          case 'M': {
            newScore = currentScore * parseFloat(proDate.pro_score_rate);
            break;
          }
          case 'B': {
            newScore = currentScore * parseFloat(proDate.pro_score_rate);
            break;
          }
          default: {
            newScore = currentScore;
          }
        }
      }
    }
    return newScore;
  }
}
