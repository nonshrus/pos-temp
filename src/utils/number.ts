import numberFormat from 'number-format.js';

export const numberFormat2digit = (number: number) => numberFormat('#.##', number);
export const numberFormat2digitV2 = (number: number) => {
  const truncated = Math.trunc(number * 100) / 100;
  return truncated.toFixed(2);
};
export const numberFormatPrefix000 = (number: number) => numberFormat('00#', number);
export const numberFormatPrefix0000 = (number: number) => numberFormat('000#', number);

export default class NumberUtils {
  static numberFormat2digit(number: number) {
    return numberFormat2digit(number);
  }
  static numberFormat2digitV2(number: number) {
    return numberFormat2digitV2(number);
  }
  static numberFormatPrefix000(number: number) {
    return numberFormatPrefix000(number);
  }
  static numberFormatPrefix0000(number: number) {
    return numberFormatPrefix0000(number);
  }
}
