import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { Logger } from '@nestjs/common';
import { NumberHelper } from './number.helper';
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale('th-TH');

export function getDateFormat(date = new Date()) {
  return dayjs(date).format('YYYY-MM-DD');
}

export function getTimeFormat(date = new Date()) {
  return dayjs(date).format('HH:mm:ss');
}

export function getDateTimeFormat(date = new Date()) {
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss');
}

export function getDateTimeFormat0(date = new Date()) {
  return dayjs(date).format('YYYY-MM-DD 00:00:00');
}

export function formatDateTimeYYYYMMDD(date = new Date()) {
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss');
}

export function formatDateTimeYYYYMMDD0(date = new Date()) {
  return dayjs(date).format('YYYY-MM-DD 00:00:00');
}

export function getDateTime() {
  return dayjs().format('YYYY-MM-DD HH:mm:ss');
}

export function getDateTimeNoTime() {
  return dayjs().format('YYYY-MM-DD');
}

export function getDateTZAsiaBangkok(date = new Date()) {
  return dayjs.utc(date).tz('Asia/Bangkok').format('YYYY-MM-DD');
}

export function getTimeTZAsiaBangkok(date = new Date()) {
  return dayjs.utc(date).tz('Asia/Bangkok').format('HH:mm:ss');
}

export function getDateTimeTZAsiaBangkok(date = new Date()) {
  return dayjs.utc(date).tz('Asia/Bangkok').format('YYYY-MM-DD HH:mm:ss');
}

export function getDateTimeTZAsiaBangkok0(date = new Date(), tz = 'Asia/Bangkok') {
  return dayjs.utc(date).tz(tz).format('YYYY-MM-DD 00:00:00');
}

export function getDateTimeTZAsiaBangkok0TypeDate(date = new Date()) {
  return dayjs.utc(date).tz('Asia/Bangkok').toDate();
}

export function getDateTimeNow(date = new Date(), tz = 'Asia/Bangkok') {
  return dayjs.utc(date).tz(tz).toDate();
}

export function getDateTimeNowFormat(date = new Date() || '', tz = 'Asia/Bangkok') {
  return dayjs.utc(date).tz(tz).format('YYYY-MM-DD HH:mm:ss');
}

export function getDateTimeNowTypeDate(date = new Date(), tz = 'Asia/Bangkok') {
  return dayjs.utc(date).tz(tz).toDate();
}

export function getYear(date = new Date(), tz = 'Asia/Bangkok') {
  return dayjs.utc(date).tz(tz).format('YYYY');
}

export function getMonth(date = new Date(), tz = 'Asia/Bangkok') {
  return dayjs.utc(date).tz(tz).format('MM');
}
export function getDate(date = new Date(), tz = 'Asia/Bangkok') {
  return dayjs.utc(date).tz(tz).format('DD');
}

export function getCurrentTime(date = new Date(), tz = 'Asia/Bangkok') {
  return dayjs.utc(date).tz(tz).format('HH:mm:ss');
}

export class DateHelper {
  static getDateBC(date = new Date(), tz = 'Asia/Bangkok') {
    return dayjs.utc(date).tz(tz).format('YYYY-MM-DD');
  }
  static getDateDC(date = new Date(), tz = 'Asia/Bangkok') {
    const base = 543;
    const baseDate = dayjs(date).add(base, 'year');
    const timezone = dayjs.utc(baseDate).tz(tz).toDate();
    return dayjs(timezone).format('YYYY-MM-DD');
  }

  static getDateFormat(date = new Date(), tz = 'Asia/Bangkok') {
    return dayjs.utc(date).tz(tz).format('YYYY-MM-DD');
  }

  static getDateTimeNowFormat(date?: Date | string, tz?: string) {
    return getDateTimeNowFormat(date, tz);
  }

  static getDateFormatYYMMDD(date = new Date(), tz = 'Asia/Bangkok') {
    return dayjs.utc(date).tz(tz).format('YYMMDD');
  }

  static getDateTimeFormat(date = new Date() || '', tz = 'Asia/Bangkok') {
    return dayjs.utc(date).tz(tz).format('YYYY-MM-DD HH:mm:ss');
  }

  static generateCoupon(amount: number) {
    const amt = NumberHelper.numberFormatPrefix000(amount);
    return dayjs.utc(new Date()).tz('Asia/Bangkok').format(`YYMMDDHHmmss${amt}`);
  }

  static getDateTimeFormat00(date = new Date() || '', tz = 'Asia/Bangkok') {
    return dayjs.utc(date).tz(tz).format('YYYY-MM-DD 00:00:00');
  }

  static getYear(date = new Date(), tz = 'Asia/Bangkok') {
    return dayjs.utc(date).tz(tz).format('YYYY');
  }

  static getMonth(date = new Date(), tz = 'Asia/Bangkok') {
    return dayjs.utc(date).tz(tz).format('MM');
  }

  static getDate(date = new Date(), tz = 'Asia/Bangkok') {
    return dayjs.utc(date).tz(tz).format('DD');
  }

  /*
    format: HH:mm:ss''
  */
  static getTime(date = new Date(), tz = 'Asia/Bangkok') {
    return dayjs.utc(date).tz(tz).format('HH:mm:ss');
  }

  static isBefore(pastDate: string, futureDate: string, tz = 'Asia/Bangkok') {
    const pDate = dayjs(dayjs.utc(pastDate).tz(tz).format('YYYY-MM-DD HH:mm:ss'));
    const fuDate = dayjs(dayjs.utc(futureDate).tz(tz).format('YYYY-MM-DD HH:mm:ss'));
    // const fuDate = dayjs(futureDate);
    return pDate.isBefore(fuDate);
  }

  static isSame(pastDate: string, futureDate: string, tz = 'Asia/Bangkok') {
    const pDate = dayjs(dayjs.utc(pastDate).tz(tz).format('YYYY-MM-DD'));
    const fuDate = dayjs(dayjs.utc(futureDate).tz(tz).format('YYYY-MM-DD'));
    // const fuDate = dayjs(futureDate);
    return pDate.isSame(fuDate);
  }

  static isToday(date: string, tz = 'Asia/Bangkok') {
    const today = dayjs.utc(dayjs().tz(tz).format('YYYY-MM-DD'));
    const currentDate = dayjs.utc(dayjs(date).tz(tz).format('YYYY-MM-DD'));
    // const fuDate = dayjs(futureDate);
    Logger.debug(`today ${today}`);
    Logger.debug(`Current date ${currentDate}`);
    return today.isSame(currentDate);
  }

  static addDay(date: Date | string, day: number, tz = 'Asia/Bangkok') {
    // const cd = this.getDateTimeFormat(date);
    const d = dayjs(date).utc().tz(tz).add(day, 'day').format('YYYY-MM-DD');
    return d;
  }
}
