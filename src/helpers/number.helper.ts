import numberFormat from 'number-format.js';

export default class NumberHelper {
  static numberFormat2digit(number: number) {
    return numberFormat('#.##', number);
  }
  static numberFormatPrefix000(number: number) {
    return numberFormat('00#', number);
  }
  static numberFormatPrefix0000(number: number) {
    return numberFormat('000#', number);
  }
}
