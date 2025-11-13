import numberFormat from 'number-format.js';
// export const numberFormat2digit = (number: number) => numberFormat('#.##', number);
export const numberFormat2digit = (number: number) => {
  const truncated = Math.trunc(number * 100) / 100;
  return truncated.toFixed(2);
};
export class NumberHelper {
  static numberFormat2digit(number: number) {
    return numberFormat2digit(number);
  }
  static numberFormat2digitV2(number: number) {
    return numberFormat('00.00', number);
  }
  static numberFormatPrefix000(number: number) {
    return numberFormat('00#', number);
  }
  static numberFormatPrefix0000(number: number) {
    return numberFormat('000#', number);
  }
}
