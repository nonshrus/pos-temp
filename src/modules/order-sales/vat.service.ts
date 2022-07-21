import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class VatService {
  private logger = new Logger(VatService.name);

  calculateIncludeTax(amount: number) {
    // this.logger.log(`calculate Include Tax from ${amount}`);
    const vat = (7.0 * amount) / 107.0;
    // this.logger.log(`Vat from ${amount} is ${vat}`);
    return vat;
  }

  calculateAmountWithoutVat(amount: number): number {
    return amount - this.calculateIncludeTax(amount);
  }
}
