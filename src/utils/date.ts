import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { Logger } from '@nestjs/common';
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale('th-TH');

export function getDateBC(date = new Date(), tz = 'Asia/Bangkok') {
  return dayjs.utc(date).tz(tz).format('YYYY-MM-DD');
}

export function getDateDC(date = new Date(), tz = 'Asia/Bangkok') {
  const base = 543;
  const baseDate = dayjs(date).add(base, 'year');
  const timezone = dayjs.utc(baseDate).tz(tz).toDate();
  return dayjs(timezone).format('YYYY-MM-DD');
}

export function getDateFormatYYMMDD(date = new Date(), tz = 'Asia/Bangkok') {
  return dayjs.utc(date).tz(tz).format('YYMMDD');
}

export function getDateTHFormatYYMMDD(date = new Date()) {
  return dayjs(date).tz('Asia/Bangkok').format('YYMMDD');
}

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

export function getDateTimeHasTime00(date = new Date(), tz = 'Asia/Bangkok') {
  return dayjs.utc(date).tz(tz).format('YYYY-MM-DD 00:00:00');
}

export function getDateTimeTZAsiaBangkok0TypeDate(date = new Date()) {
  return dayjs.utc(date).tz('Asia/Bangkok').toDate();
}

export function getDateTimeNow(date = new Date(), tz = 'Asia/Bangkok') {
  return dayjs.utc(date).tz(tz).toDate();
}

export function getDateTimeNowFormat(date = new Date(), tz = 'Asia/Bangkok') {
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

export default class DateUtils {
  static getDateBC(date?: Date, tz?: string) {
    return getDateBC(date, tz);
  }
  static getDateDC(date?: Date, tz?: string) {
    return getDateDC(date, tz);
  }
  static getDateTime() {
    return getDateTime();
  }
  static getDateTimeNoTime() {
    return getDateTimeNoTime();
  }
  static getDateTZAsiaBangkok(date?: Date) {
    return getDateTZAsiaBangkok(date);
  }
  static getTimeTZAsiaBangkok(date?: Date) {
    return getTimeTZAsiaBangkok(date);
  }
  static getDateTimeTZAsiaBangkok(date?: Date) {
    return getDateTimeTZAsiaBangkok(date);
  }
  static getDateFormatYYMMDD(date?: Date, tz?: string) {
    return getDateFormatYYMMDD(date, tz);
  }
  static getDateTimeHasTime00(date?: Date, tz?: string) {
    return getDateTimeHasTime00(date, tz);
  }
  static getDateTimeNowFormat(date?: Date, tz?: string) {
    return getDateTimeNowFormat(date, tz);
  }
  static getCurrentTime(date?: Date, tz?: string) {
    return getCurrentTime(date, tz);
  }

  static isBefore(pastDate: string, futureDate: string, tz = 'Asia/Bangkok') {
    // dayjs.utc(date).tz(tz).format('YYYY-MM-DD HH:mm:ss')
    const pDate = dayjs(dayjs.utc(pastDate).tz(tz).format('YYYY-MM-DD HH:mm:ss'));
    const fuDate = dayjs(dayjs.utc(futureDate).tz(tz).format('YYYY-MM-DD HH:mm:ss'));
    // const fuDate = dayjs(futureDate);
    return pDate.isBefore(fuDate);
  }

  static isSame(pastDate: string, futureDate: string, tz = 'Asia/Bangkok') {
    // dayjs.utc(date).tz(tz).format('YYYY-MM-DD HH:mm:ss')
    const pDate = dayjs(dayjs.utc(pastDate).tz(tz).format('YYYY-MM-DD'));
    const fuDate = dayjs(dayjs.utc(futureDate).tz(tz).format('YYYY-MM-DD'));
    // const fuDate = dayjs(futureDate);
    return pDate.isSame(fuDate);
  }

  static isToday(date: string, tz = 'Asia/Bangkok') {
    // dayjs.utc(date).tz(tz).format('YYYY-MM-DD HH:mm:ss')
    const today = dayjs.utc(dayjs().format('YYYY-MM-DD')).tz(tz);
    const currentDate = dayjs.utc(dayjs(date).format('YYYY-MM-DD')).tz(tz);
    // const fuDate = dayjs(futureDate);
    Logger.debug(`today ${today}`)
    Logger.debug(`Current date ${currentDate}`)
    return today.isSame(currentDate);
  }
}
