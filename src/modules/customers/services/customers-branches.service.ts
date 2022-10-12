import { Injectable } from '@nestjs/common';
import { DateHelper } from '../../../helpers';
import { CreateCustomerBranchDto, CreateCustomerDto } from '../dto';

@Injectable()
export class CustomersBranchesService {
  newObject(createCustomerDto: CreateCustomerDto) {
    const dateDCFormat = DateHelper.getDateDC();
    const createCustomerBranchDto: CreateCustomerBranchDto = {
      cstcode: createCustomerDto.cstcode,
      cstbcode: '00000',
      cstbname: 'สำนักงานใหญ่',
      cstbadd_no: createCustomerDto.cstadd_no || '-',
      cstbadd_alley: createCustomerDto.cstadd_alley || '-',
      cstbadd_street: createCustomerDto.cstadd_street || '-',
      cstbadd_moo: createCustomerDto.cstadd_moo || '-',
      tmbn_code: createCustomerDto.tmbn_code || '00',
      ampr_code: createCustomerDto.ampr_code || '00',
      prvn_code: createCustomerDto.prvn_code || '00',
      cstbtel: createCustomerDto.csttel || '001',
      cstbupdate: dateDCFormat,
    };

    return createCustomerBranchDto;
  }
}
