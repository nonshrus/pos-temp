import { Injectable, Logger } from '@nestjs/common';
import generatePayload from 'promptpay-qr';
import crc from 'crc';

const TAGID_PAYLOAD_FORMAT = '00';
const TAGID_POI_METHOD = '01';
const TAGID_MERCHANT_INFORMATION = '30'; // 29 tranfer, 30 bill payment
const TAGID_TRANSACTION_CURRENCY = '53';
const TAGID_TRANSACTION_AMOUNT = '54';
const TAGID_COUNTRY_CODE = '58';
const TAGID_MERCHANT_INFORMATION_ADDITION = '62';
const TAGID_CRC = '63';

const TAGID_PAYLOAD_FORMAT_PRESENTED_MODE = '01';
const TAGID_POI_METHOD_STATIC = '11';
const TAGID_POI_METHOD_DYNAMIC = '12';

const TAGID_MERCHANT_INFORMATION_AID = '00';
const TAGID_MERCHANT_INFORMATION_BILLERID = '01';
const TAGID_MERCHANT_INFORMATION_REF1 = '02';
const TAGID_MERCHANT_INFORMATION_REF2 = '03';
const TAGID_MERCHANT_INFORMATION_AID_DOMESTIC = 'A000000677010112';
const TAGID_MERCHANT_INFORMATION_AID_CROSSBORDER = 'A000000677012006';

const TAGID_TRANSACTION_CURRENCY_THB = '764';
const TAGID_COUNTRY_CODE_TH = 'TH';
@Injectable()
export class PromptpayService {
  private readonly logger = new Logger(PromptpayService.name);

  constructor() {}

  generateQrCode(mobileNumber: string, amount: number) {
    const payload = generatePayload(mobileNumber, { amount });

    return payload;
  }

  generateBillPaymentQrCode(
    billerId: string,
    amount = '',
    orderNo = '',
    customerNo = '',
    posNo = ''
  ) {
    billerId = this.validateBillerId(billerId);

    const promptPayVersionCode =
      TAGID_PAYLOAD_FORMAT +
      this.formatQRLengthDigit(TAGID_PAYLOAD_FORMAT_PRESENTED_MODE) +
      TAGID_PAYLOAD_FORMAT_PRESENTED_MODE; // PromptPay Version By EMVco QR Specification

    // Static Use | Dynamic Use -  Static Use For single use | Dynamic Use For Multiple use
    const promptPayDynamicUseCode =
      TAGID_POI_METHOD +
      this.formatQRLengthDigit(TAGID_POI_METHOD_DYNAMIC) +
      TAGID_POI_METHOD_DYNAMIC;

    /*
      EMVCo TagID 30 Reserved for PromptPay - Bill Payment
      AID:
        - "A000000677010112" for domestic merchant
        - "A000000677012006" for cross-border merchant
      Spec For EMVCo TagID30 has ID + Length + payload
    */

    // merchant
    const merchantAID =
      TAGID_MERCHANT_INFORMATION_AID +
      this.formatQRLengthDigit(TAGID_MERCHANT_INFORMATION_AID_DOMESTIC) +
      TAGID_MERCHANT_INFORMATION_AID_DOMESTIC;

    // National ID/Tax ID + Suffix
    const merchantBillerID =
      TAGID_MERCHANT_INFORMATION_BILLERID + this.formatQRLengthDigit(billerId) + billerId;

    // Reference 1 Max length 20
    const merchantReference1 =
      TAGID_MERCHANT_INFORMATION_REF1 +
      this.formatQRLengthDigit(this.formatAccount(orderNo)) +
      this.formatAccount(orderNo);

    // Reference 2 Max length 20
    const merchantReference2 =
      TAGID_MERCHANT_INFORMATION_REF2 + this.formatQRLengthDigit(customerNo) + customerNo;

    const merchantInfo = merchantAID + merchantBillerID + merchantReference1 + merchantReference2;

    // tagId + merchantInfoLength + merchantBillerInfo
    const merchantCode =
      TAGID_MERCHANT_INFORMATION + this.formatQRLengthDigit(merchantInfo) + merchantInfo;

    // สกุลเงิน ref https://en.wikipedia.org/wiki/ISO_4217
    const currencyCode =
      TAGID_TRANSACTION_CURRENCY +
      this.formatQRLengthDigit(TAGID_TRANSACTION_CURRENCY_THB) +
      TAGID_TRANSACTION_CURRENCY_THB;

    if (amount.length > 10) {
      throw new Error('amount must be greater than 10 digits include "." | Numeric (8,2)');
    }

    amount = parseFloat(amount).toFixed(2);
    const moneyCode = TAGID_TRANSACTION_AMOUNT + this.formatQRLengthDigit(amount) + amount;

    // ประเทศ
    const countryCode =
      TAGID_COUNTRY_CODE + this.formatQRLengthDigit(TAGID_COUNTRY_CODE_TH) + TAGID_COUNTRY_CODE_TH;

    const checkSumCode = TAGID_CRC + '04';
    const dataToCRC =
      promptPayVersionCode +
      promptPayDynamicUseCode +
      merchantCode +
      currencyCode +
      moneyCode +
      countryCode +
      checkSumCode;
    // const crcData = crc.crc16xmodem(dataToCRC, 0xffff);
    const checksum = this.formatCRC(dataToCRC);
    //   dataToCRC + ('0000' + crcData.toString(16).toUpperCase()).slice(-4);
    return dataToCRC + checksum;
  }

  validateBillerId(billerId: string) {
    return billerId.replace(/[^0-9]/g, '');
  }

  formatAccount(account = '') {
    return account.replace(/[^0-9A-Za-z]/g, '').toUpperCase();
  }

  formatQRLengthDigit(value = '') {
    const number = 2;
    const prefixZero = new Array(number).fill(0).join('');
    return (prefixZero + value.length).slice(-Math.abs(number));
  }

  formatCRC(valueToCRC = '') {
    const value = crc.crc16xmodem(valueToCRC, 0xffff);
    const number = 4;
    const prefixZero = new Array(number).fill(0).join('');
    return (prefixZero + value.toString(16).toUpperCase()).slice(-Math.abs(number));
  }
}
