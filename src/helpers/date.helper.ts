import dayjs, { Dayjs } from 'dayjs';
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

export function isDateOverOneWeek(date: string | number | Date | dayjs.Dayjs, tz = 'Asia/Bangkok') {
  const d1 = dayjs(date).utc().local().tz(tz).format('YYYY-MM-DD');
  const d2 = dayjs(dayjs().format('YYYY-MM-DD')).utc().local().tz(tz).subtract(6, 'day');
  const isDateOverOneWeek = d2.isAfter(d1);
  return isDateOverOneWeek;
}

export function isDateOverDay(
  date: string | number | Date | dayjs.Dayjs,
  day = 7,
  tz = 'Asia/Bangkok'
) {
  const d1 = dayjs(date).utc().local().tz(tz).format('YYYY-MM-DD');
  const d2 = dayjs(dayjs().format('YYYY-MM-DD')).utc().local().tz(tz);
  const d3 = d2.subtract(day, 'day');
  const isDateOverDay = d3.isAfter(d1);
  return isDateOverDay;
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
    Logger.log(`date param ${date}`);

    // const testToday = dayjs(dayjs('2022-09-23 05:00:00').format('YYYY-MM-DD')).utc().tz(tz);
    // Logger.debug(testToday);
    // const test2 = dayjs(dayjs('2022-09-23 00:29:37').format('YYYY-MM-DD')).utc().tz(tz);
    // Logger.debug(test2);
    // Logger.debug(testToday.isSame(test2));

    // const today = dayjs(dayjs().format('YYYY-MM-DD')).utc().tz(tz);
    const today = dayjs(dayjs().tz(tz).format('YYYY-MM-DD'));
    const currentDate = dayjs(dayjs(date).format('YYYY-MM-DD')).utc().tz(tz);

    // Logger.debug(`today ${today}`);
    // Logger.debug(`Current date ${currentDate}`);
    return today.isSame(currentDate);
  }

  static addDay(date: Date | string, day: number, tz = 'Asia/Bangkok') {
    // const cd = this.getDateTimeFormat(date);
    const d = dayjs(date).utc().tz(tz).add(day, 'day').format('YYYY-MM-DD');
    return d;
  }

  static setDateOfMonth(dateOfMonth: number, tz = 'Asia/Bangkok') {
    const d = dayjs().tz(tz).date(dateOfMonth).format('YYYY-MM-DD');
    return d;
  }

  static todayLocal(tz = 'Asia/Bangkok') {
    const today = dayjs(dayjs().tz(tz).format('YYYY-MM-DD')).format('YYYY-MM-DD');
    return today;
  }

  static isDateOverOneWeek(date: string | number | Date | dayjs.Dayjs, tz = 'Asia/Bangkok') {
    return isDateOverOneWeek(date, tz);
  }
  static isDateOverDay(date: string | number | Date | dayjs.Dayjs, day = 7, tz = 'Asia/Bangkok') {
    return isDateOverDay(date, day, tz);
  }
  static isDate15OrEndDay(tz = 'Asia/Bangkok') {
    const currentDay = dayjs().utc().tz(tz).date();
    const endOfMonth = dayjs().utc().tz(tz).endOf('month').date();

    if (currentDay !== 15 && currentDay !== endOfMonth) {
      return 403;
    }
    return 200;
  }
}
