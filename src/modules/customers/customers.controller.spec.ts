import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/typeorm';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';

const createCustomerDto = () => {
  return {
    cstcode: '0981233211',
    title_code: '',
    cstname: '',
    csttype: '',
    cstadd_no: '',
    cstadd_alley: '',
    cstadd_street: '',
    cstadd_moo: '',
    tmbn_code: '',
    ampr_code: '',
    prvn_code: '',
    cstline_type: '',
    cstline_code: '',
    csttel: '',
    cstfax: '',
    cstemail: '',
    csttaxid: '',
    cstbthd: '',
    cstnationid: '',
    csttitle_eng: '',
    cstname_eng: '',
    cgrcode: '',
    cgdcode: '',
    ctycode: '',
    crgcode: '',
    copcode: '',
    owner_code: '',
    ref_mem_code: '0981233210',
  };
};

const createCustomerOnlyCodeAndRefDto = () => {
  return {
    cstcode: '0981233211',
    ref_mem_code: '0981233210',
  };
};

describe('CustomersController', () => {
  let customersController: CustomersController;
  let customersService: CustomersService;

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [],
      controllers: [CustomersController],
      providers: [
        CustomersService,
        {
          provide: getConnectionToken(),
          useValue: {},
        },
      ],
    }).compile();

    customersController = moduleRef.get<CustomersController>(CustomersController);
    customersService = moduleRef.get<CustomersService>(CustomersService);
  });

  describe('createCustomer', () => {
    it('should return', async () => {
      expect(customersController.createCustomer(createCustomerDto())).toBe('');
    });
  });
});
