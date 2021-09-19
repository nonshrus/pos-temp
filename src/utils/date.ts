import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale('th-TH');

export function getDateBC() {
  return dayjs().format('YYYY-MM-DD');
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

export function getDateDC() {
  const base = 543;
  const date = dayjs().add(base, 'year');
  const tz = dayjs.utc(date).tz('Asia/Bangkok').toDate();
  return dayjs(tz).format('YYYY-MM-DD');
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

export function getDateTimeTZAsiaBangkok0(
  date = new Date(),
  tz = 'Asia/Bangkok',
) {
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
  static getDateBC() {
    return getDateBC();
  }
  static getDateDC() {
    return getDateDC();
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
}
