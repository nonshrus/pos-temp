import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class VatService {
  private readonly logger = new Logger(VatService.name);

  includeTax(amount: number) {
    return (7.0 * amount) / 107.0;
  }

  excludeTax(amount: number) {
    throw new Error('Not Implement');

    return 0;
  }

  withoutIncludeTax(amount: number) {
    return amount - this.includeTax(amount);
  }

  withoutExcludeTax(amount: number) {
    return amount - this.excludeTax(amount);
  }
}
