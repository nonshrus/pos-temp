import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { BaseOptionParam } from '../../common/query';
import {
  Connection,
  LessThanOrEqual,
  MoreThanOrEqual,
  Not,
  QueryRunner,
  Repository,
} from 'typeorm';
import { CustomerAgeRepository } from './repositories/customer-age.repository';
import { CustomerGenderRepository } from './repositories/customer-gender.repository';
import { CustomerGroupRepository } from './repositories/customer-group.repository';
import { CustomerOccupationRepository } from './repositories/customer-occupation.repository';
import { CustomerReligionRepository } from './repositories/customer-religion.entity';
import { CustomerTitleRepository } from './repositories/customer-title.repository';
import { CustomerTypeRepository } from './repositories/customer-type.repository';
import { CustomerRepository } from './repositories/customer.repository';
import { CustomerBranchRepository } from './repositories/customer-branch.repository';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { RtHeaderEntity } from '../order-returns/entities/rt-header.entity';
import { BiHeaderEntity } from '../bills/entities/bi-header.entity';
import { DateHelper } from '../../helpers/date.helper';
import {
  UpdateCustomerBranchDto,
  UpdateCustomerDto,
  CreateCustomerBranchDto,
  CreateCustomerDto,
  CustomerFilter,
  CreateCustomerCouponDto,
} from './dto';
import { CustomerCouponEntity, CustomerEntity, CustomerBranchEntity } from './entities';
import { CouponConfigEntity } from '../coupons/entities/coupon-config.entity';
import { CouponRateEntity } from '../coupons/entities/coupon-rate.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryOption } from '../../common/query-option';
import { ConfigurationService } from '../configuration/configuration.service';
import { isPhoneNumber } from '../../helpers';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
// import { CustomersBranchesService } from './services/customers-branches.service';

@Injectable()
export class CustomersService {
  private logger = new Logger(CustomersService.name);
  private saleUrl: string;
  constructor(
    private myposConnection: Connection,
    private customerRepository: CustomerRepository,
    private customerAgeRepository: CustomerAgeRepository,
    private customerGenderRepository: CustomerGenderRepository,
    private customerGroupRepository: CustomerGroupRepository,
    private customerOccupationRepository: CustomerOccupationRepository,
    private customerReligionRepository: CustomerReligionRepository,
    private customerTitleRepository: CustomerTitleRepository,
    private customerTypeRepository: CustomerTypeRepository,
    private customerBranchesRepository: CustomerBranchRepository,
    @InjectRepository(CustomerCouponEntity)
    private customerCouponRepository: Repository<CustomerCouponEntity>,
    @InjectRepository(CouponConfigEntity)
    private couponConfigRepository: Repository<CouponConfigEntity>,
    @InjectRepository(CouponRateEntity)
    private couponRateRepository: Repository<CouponRateEntity>,
    private readonly configurationService: ConfigurationService,
    private httpService: HttpService,
    private configService: ConfigService
  ) {
    this.saleUrl = configService.get('SALE_SERVICE_URL');
  }

  async getAllCustomers(
    option: BaseOptionParam = { take: 20 },
    queryRunner?: QueryRunner
  ): Promise<CustomerEntity[]> {
    if (queryRunner) return queryRunner.manager.find(CustomerEntity, { ...option });
    return this.customerRepository.find({ ...option });
  }

  async getOneCustomer(customerCode: string, queryRunner?: QueryRunner): Promise<CustomerEntity> {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    this.logger.log(`Get customer ${customerCode}`);
    return queryBuilder.findOne(CustomerEntity, { cstcode: customerCode, cstactive: Not('N') });
  }

  async getOneCustomerPublic(
    customerCode: string,
    queryRunner?: QueryRunner
  ): Promise<CustomerEntity> {
    if (queryRunner)
      return queryRunner.manager.findOne(
        CustomerEntity,
        { cstcode: customerCode },
        {
          select: ['cstcode', 'title_code', 'cstname', 'csttype', 'csttaxid'],
          relations: ['title'],
        }
      );
    return this.customerRepository.findOne(
      { cstcode: customerCode },
      { select: ['cstcode', 'title_code', 'cstname', 'csttype', 'csttaxid'], relations: ['title'] }
    );
  }

  async getOneCustomerMore(
    customerCode: string,
    queryRunner?: QueryRunner
  ): Promise<CustomerEntity> {
    if (queryRunner)
      return queryRunner.manager.findOne(
        CustomerEntity,
        { cstcode: customerCode },
        {
          relations: [
            'title',
            'customer_branch',
            'customer_group',
            'customer_type',
            'customer_gender',
            'customer_religion',
            'customer_occupation',
          ],
        }
      );
    return this.customerRepository.findOne(
      { cstcode: customerCode },
      {
        relations: [
          'title',
          'customer_branch',
          'customer_group',
          'customer_type',
          'customer_gender',
          'customer_religion',
          'customer_occupation',
        ],
      }
    );
  }

  async searchCustomers(
    searchQuery: string,
    option: BaseOptionParam = { take: 10 },
    filter: CustomerFilter = { active: 'Y' }
  ) {
    // searchQuery: ใช้ค้นหาชื่อหรือเบอร์โทร

    this.logger.log('search ' + searchQuery);
    const search = await this.customerRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.title', 'title')
      .leftJoinAndSelect('customer.customer_group', 'customer_group')
      .leftJoinAndSelect('customer.customer_type', 'customer_type')
      .leftJoinAndSelect('customer.customer_gender', 'customer.customer_gender')
      .leftJoinAndSelect('customer.customer_religion', 'customer_religion')
      .leftJoinAndSelect('customer.customer_occupation', 'customer_occupation')
      .where(
        'customer.cstcode LIKE :customer_code OR customer.cstname LIKE :cstname AND customer.cstactive != :state',
        {
          customer_code: '%' + searchQuery + '%',
          cstname: '%' + searchQuery + '%',
          state: 'N',
        }
      )
      .take(option.take)
      .getMany();
    return search;
  }

  async searchCustomersByCode(searchQuery: string, option: BaseOptionParam = { take: 10 }) {
    // searchQuery: ใช้ค้นหาชื่อหรือเบอร์โทร

    this.logger.log('search ' + searchQuery);
    const search = await this.customerRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.title', 'title')
      .leftJoinAndSelect('customer.customer_group', 'customer_group')
      .leftJoinAndSelect('customer.customer_type', 'customer_type')
      .leftJoinAndSelect('customer.customer_gender', 'customer.customer_gender')
      .leftJoinAndSelect('customer.customer_religion', 'customer_religion')
      .leftJoinAndSelect('customer.customer_occupation', 'customer_occupation')
      .where('customer.cstcode LIKE :cstcode AND customer.cstactive != :state', {
        cstcode: searchQuery,
        state: 'N',
      })
      .take(option.take)
      .getMany();
    return search;
  }

  async searchCustomersByOwnerCode(searchQuery: string, option: BaseOptionParam = { take: 10 }) {
    // searchQuery: ค้นหาสาขาที่สมัครสมาชิก

    this.logger.log('search ' + searchQuery);
    const search = await this.customerRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.title', 'title')
      .leftJoinAndSelect('customer.customer_group', 'customer_group')
      .leftJoinAndSelect('customer.customer_type', 'customer_type')
      .leftJoinAndSelect('customer.customer_gender', 'customer.customer_gender')
      .leftJoinAndSelect('customer.customer_religion', 'customer_religion')
      .leftJoinAndSelect('customer.customer_occupation', 'customer_occupation')
      .where('customer.owner_code LIKE :owner_code AND customer.cstactive != :state', {
        owner_code: searchQuery,
        state: 'N',
      })
      .take(option.take)
      .skip(option.skip)
      .orderBy(option.order)
      .getMany();
    return search;
  }

  async searchCustomersByPhoneNo(
    phoneNo: string,
    option: BaseOptionParam = { take: 10 },
    filter: CustomerFilter = { active: 'Y' }
  ) {
    // phoneNo: เบอร์โทร

    this.logger.log('search ' + phoneNo);
    const search = await this.customerRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.title', 'title')
      .leftJoinAndSelect('customer.customer_group', 'customer_group')
      .leftJoinAndSelect('customer.customer_type', 'customer_type')
      .leftJoinAndSelect('customer.customer_gender', 'customer.customer_gender')
      .leftJoinAndSelect('customer.customer_religion', 'customer_religion')
      .leftJoinAndSelect('customer.customer_occupation', 'customer_occupation')
      .where('customer.cstcode = :cstcode AND cstactive = :cstactive', {
        cstcode: phoneNo,
        cstactive: filter.active,
      })
      .take(option.take)
      .getMany();
    return search;
  }

  async countAllCustomers() {
    return this.customerRepository.count();
  }

  async searchCustomerByPersonalId(personalId: string) {
    const customer = await this.customerRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.title', 'title')
      .leftJoinAndSelect('customer.customer_group', 'customer_group')
      .leftJoinAndSelect('customer.customer_type', 'customer_type')
      .leftJoinAndSelect('customer.customer_gender', 'customer.customer_gender')
      .leftJoinAndSelect('customer.customer_religion', 'customer_religion')
      .leftJoinAndSelect('customer.customer_occupation', 'customer_occupation')
      .where('customer.cstnationid LIKE :cstnationid', { cstnationid: personalId })
      .andWhere('customer.cstactive != :state', { state: 'N' })
      .getMany();
    return customer;
  }

  async searchCustomerByName(
    fullname: string,
    { pageSize, page }: QueryOption = { page: 1, pageSize: 10 }
  ) {
    const skip = (page - 1) * pageSize,
      take = pageSize;
    const customer = await this.customerRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.title', 'title')
      .leftJoinAndSelect('customer.customer_group', 'customer_group')
      .leftJoinAndSelect('customer.customer_type', 'customer_type')
      .leftJoinAndSelect('customer.customer_gender', 'customer_gender')
      .leftJoinAndSelect('customer.customer_religion', 'customer_religion')
      .leftJoinAndSelect('customer.customer_occupation', 'customer_occupation')
      .where('customer.cstname LIKE :cstname', { cstname: `%${fullname}%` })
      .andWhere('customer.cstactive != :state', { state: 'N' })
      .orderBy('customer.cstname')
      .skip(skip)
      .take(take)
      .getMany();
    return customer;
  }

  async getAllAge() {
    return this.customerAgeRepository.find();
  }

  async getAllGender() {
    return this.customerGenderRepository.find();
  }

  async getAllGroup() {
    return this.customerGroupRepository.find();
  }

  async getAllOccupation() {
    return this.customerOccupationRepository.find();
  }

  async getAllReligion() {
    return this.customerReligionRepository.find();
  }

  async getAllTitle() {
    return this.customerTitleRepository.find();
  }

  async getAllType() {
    return this.customerTypeRepository.find();
  }

  async getAvailableScore(customerCode: string, queryRunner?: QueryRunner): Promise<number> {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const availableScore = await queryBuilder
      .createQueryBuilder(CustomerEntity, 'member')
      .select(['member.score_aval'])
      .where({
        cstcode: customerCode,
      })
      .getOne();

    return availableScore?.score_aval || 0.0;
  }

  async canMemberRefToScore(customerCode: string, queryRunner?: QueryRunner): Promise<boolean> {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const query = await queryBuilder
      .createQueryBuilder<{ ref_mem_status: string }>(CustomerEntity, 'member')
      .select(['member.ref_mem_status'])
      .where({
        cstcode: customerCode,
        ref_mem_status: 'N',
      })
      .andWhere("(member.ref_mem_code IS NOT NULL OR member.ref_mem_code != '')")
      // .andWhere("member.ref_mem_code IS NOT NULL OR member.ref_mem_code != ''")
      .getOne();

    // this.logger.debug(`customerCode: ${customerCode} canMemberRefToScore`, { query });
    return query?.ref_mem_status === 'N' || false;
  }

  async createCustomer(createCustomerDto: CreateCustomerDto, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const dateDCFormat = DateHelper.getDateDC();
    const [configurationCurrent, memberRef] = await Promise.all([
      this.configurationService.getLastConfiguration(),
      this.getOneCustomerPublic(createCustomerDto.ref_mem_code),
    ]);

    if (
      createCustomerDto?.ref_mem_code &&
      createCustomerDto?.ref_mem_code.length > 0 &&
      isPhoneNumber(createCustomerDto?.ref_mem_code) &&
      !memberRef
    ) {
      throw new HttpException(
        {
          statusCode: HttpStatus.NOT_FOUND,
          errorCode: 'not_found_ref_member',
          message: `Member reference ${createCustomerDto?.ref_mem_code} is not found`,
        },
        HttpStatus.NOT_FOUND
      );
    }

    const newCustomer = this.customerRepository.create(createCustomerDto);
    newCustomer.cstmemdate = dateDCFormat;
    newCustomer.cstupdate = dateDCFormat;
    newCustomer.cstactive = 'R'; // R = Register | Y = Active | N = NonActive
    newCustomer.cstcdlimit = 0.0;
    newCustomer.cstcdterm = 30;

    // if (createCustomerDto.owner_code === '225') {
    //   newCustomer.score_aval = 160;
    // } else {
    newCustomer.score_aval = configurationCurrent.score_start_mem || 0;
    // }

    if (createCustomerDto.csttype === 'นิติบุคคล') {
      newCustomer.cstbthd = null;
    } else {
      // if (createCustomerDto.cstbthd === '-') {
      //   newCustomer.cstbthd = null;
      // }
    }

    const customerBranch = this.customerBranchesRepository.createFromCustomer(createCustomerDto);

    const customerCreated = await queryBuilder
      .createQueryBuilder()
      .insert()
      .into(CustomerEntity)
      .values(newCustomer)
      .execute();

    const customerBranchCreated = await queryBuilder
      .createQueryBuilder()
      .insert()
      .into(CustomerBranchEntity)
      .values(customerBranch)
      .execute();

    const result = await this.getOneCustomerMore(newCustomer.cstcode);
    // const result = await queryBuilder.findOne(CustomerEntity, { cstcode: newCustomer.cstcode });
    return result;
  }

  async updateCustomer(updateCustomerDto: UpdateCustomerDto, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const dateDCFormat = DateHelper.getDateDC();

    const updateCustomerParams: CustomerEntity = {
      ...updateCustomerDto,
      // cstmemdate: dateDCFormat,
      cstupdate: dateDCFormat,
    };

    return queryBuilder.save(CustomerEntity, updateCustomerParams);
  }

  async updateCustomerWithTransaction(customerCode: string, updateCustomerDto: UpdateCustomerDto) {
    const queryRunner = this.myposConnection.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const customerUpdate = await this.updateCustomer(updateCustomerDto, queryRunner);
      const customerBranchCode = '00000';
      const customerAddressParams = {
        cstcode: customerCode,
        cstbcode: customerBranchCode,
        cstbadd_no: customerUpdate.cstadd_no,
        cstbadd_alley: customerUpdate.cstadd_alley,
        cstbadd_street: customerUpdate.cstadd_street,
        cstbadd_moo: customerUpdate.cstadd_moo,
        tmbn_code: customerUpdate.tmbn_code,
        ampr_code: customerUpdate.ampr_code,
        prvn_code: customerUpdate.prvn_code,
      };
      const customerBranchUpdate = await this.updateCustomerBranch(
        customerCode,
        customerBranchCode,
        customerAddressParams,
        queryRunner
      );

      await queryRunner.commitTransaction();
      return { ...customerUpdate, customer_branch: customerBranchUpdate };
    } catch (error) {
      await queryRunner.rollbackTransaction();
    } finally {
      await queryRunner.release();
    }
  }

  async updateAvailableScore(
    customerCode: string,
    availableScore: number,
    queryRunner?: QueryRunner
  ) {
    const result = queryRunner
      ? await queryRunner.manager
          .createQueryBuilder(CustomerEntity, 'c')
          .update({ score_aval: availableScore })
          .where({ cstcode: customerCode })
          .execute()
      : await this.myposConnection.manager
          .createQueryBuilder(CustomerEntity, 'c')
          .update({ score_aval: availableScore })
          .where({ cstcode: customerCode })
          .execute();

    this.logger.log(`Customer ${customerCode} Change available score ${availableScore}`);
  }

  // ดึงข้อมูลสาขาของลูกค้าทั้งหมด
  async getAllCustomerBranches(
    option: BaseOptionParam = { take: 20 }
  ): Promise<CustomerBranchEntity[]> {
    this.logger.log('service get all customer branches');
    return this.customerBranchesRepository.find({ ...option });
  }

  // ดึงข้อมูลสาขาของลูกค้ารายคน
  async getOneBranchesWithCustomer(
    customerCode: string,
    customerBranchCode: string,
    queryRunner?: QueryRunner
  ): Promise<CustomerBranchEntity> {
    this.logger.log(`Get Branch of customer ${customerCode}/${customerBranchCode}`);
    if (queryRunner) {
      return queryRunner.manager.findOne(CustomerBranchEntity, {
        cstcode: customerCode,
        cstbcode: customerBranchCode,
      });
    }
    return this.customerBranchesRepository.findOne({
      cstcode: customerCode,
      cstbcode: customerBranchCode,
    });
  }

  async getOneBranchesWithCustomerPublic(
    customerCode: string,
    customerBranchCode: string,
    queryRunner?: QueryRunner
  ): Promise<CustomerBranchEntity> {
    if (queryRunner) {
      return queryRunner.manager
        .createQueryBuilder(CustomerBranchEntity, 'cus_branch')
        .where({ cstcode: customerCode, cstbcode: customerBranchCode })
        .select([
          'cus_branch.cstcode',
          'cus_branch.cstbcode',
          'cus_branch.cstbname',
          'cus_branch.cstbadd_no',
          'cus_branch.cstbadd_alley',
          'cus_branch.cstbadd_street',
          'cus_branch.cstbadd_moo',
          'cus_branch.cstbtel',
          'tambon.tmbn_code',
          'tambon.tmbn_name',
          'tambon.tmbn_zipcode',
          'amphur.ampr_code',
          'amphur.ampr_name',
          'province.prvn_code',
          'province.prvn_name',
        ])
        .leftJoin('cus_branch.tambon', 'tambon')
        .leftJoin('cus_branch.amphur', 'amphur')
        .leftJoin('cus_branch.province', 'province')
        .getOne();
    }
    return this.myposConnection.manager
      .createQueryBuilder(CustomerBranchEntity, 'cus_branch')
      .where({ cstcode: customerCode, cstbcode: customerBranchCode })
      .select([
        'cus_branch.cstcode',
        'cus_branch.cstbcode',
        'cus_branch.cstbname',
        'cus_branch.cstbadd_no',
        'cus_branch.cstbadd_alley',
        'cus_branch.cstbadd_street',
        'cus_branch.cstbadd_moo',
        'cus_branch.cstbtel',
        'tambon.tmbn_code',
        'tambon.tmbn_name',
        'tambon.tmbn_zipcode',
        'amphur.ampr_code',
        'amphur.ampr_name',
        'province.prvn_code',
        'province.prvn_name',
      ])
      .leftJoin('cus_branch.tambon', 'tambon')
      .leftJoin('cus_branch.amphur', 'amphur')
      .leftJoin('cus_branch.province', 'province')
      .getOne();
  }

  // ดึงข้อมูลสาขาของลูกค้ารายคน
  async getAllBranchesWithCustomer(
    customerCode: string,
    option: BaseOptionParam = { take: 20 }
  ): Promise<CustomerBranchEntity[]> {
    this.logger.log('service get all customer branches with customer');
    const filterBy = { customerCode: customerCode, active: 'Y' };
    return this.customerBranchesRepository
      .createQueryBuilder('cb')
      .select('cb.cstcode')
      .addSelect('cb.cstbcode')
      .addSelect('cb.cstbname')
      .addSelect('cb.cstbadd_no')
      .addSelect('cb.cstbadd_alley')
      .addSelect('cb.cstbadd_street')
      .addSelect('cb.cstbadd_moo')
      .addSelect('cb.tmbn_code')
      .addSelect('cb.ampr_code')
      .addSelect('cb.prvn_code')
      .addSelect('cb.cstbtel')
      .addSelect('cb.cstbactive')
      .leftJoin('cb.tambon', 'tambon')
      .addSelect('tambon.tmbn_code')
      .addSelect('tambon.tmbn_name')
      .addSelect('tambon.tmbn_zipcode')
      .leftJoin('cb.amphur', 'amphur')
      .addSelect('amphur.ampr_code')
      .addSelect('amphur.ampr_name')
      .leftJoin('cb.province', 'province')
      .addSelect('province.prvn_code')
      .addSelect('province.prvn_name')
      .where('cb.cstcode = :customerCode AND cb.cstbactive = :active', filterBy)
      .getMany();

    return this.customerBranchesRepository.find({
      relations: ['tambon'],
      where: filterBy,
      ...option,
    });
  }

  // นับจำนวนข้อมูลสาขาของลูกค้ารายคน
  async countAllBranchesWithCustomer(customerCode: string): Promise<number> {
    this.logger.log('service count all customer branches with customer');
    const filterBy = { cstcode: customerCode };
    return this.customerBranchesRepository.count({
      where: filterBy,
    });
  }

  // นับจำนวนข้อมูลสาขาของลูกค้าทั้งหมด
  async countAllCustomerBranches(): Promise<number> {
    this.logger.log('service count all customer branches with customer');
    return this.customerBranchesRepository.count();
  }

  async createCustomerBranch(createCustomerBranchDto: CreateCustomerBranchDto) {
    const dateDCFormat = DateHelper.getDateDC();
    createCustomerBranchDto.cstbupdate = dateDCFormat;
    const customerCreate = await this.customerBranchesRepository.save(createCustomerBranchDto);

    const customerCode = customerCreate.cstcode;
    const customerBranchCode = customerCreate.cstbcode;
    // const customerCode = customerCreate.identifiers[0]?.cstcode;
    // const customerBranchCode = customerCreate.identifiers[0]?.cstbcode;

    return this.customerBranchesRepository.findOne({
      cstcode: customerCode,
      cstbcode: customerBranchCode,
    });
  }

  async updateCustomerBranch(
    customerCode: string,
    customerBranchCode: string,
    updateCustomerBranchDto: UpdateCustomerBranchDto,
    queryRunner?: QueryRunner
  ) {
    const dateDCFormat = DateHelper.getDateDC();
    // updateCustomerBranchDto.cstbupdate = dateDCFormat;
    const customerBranchParams = { ...updateCustomerBranchDto, cstbupdate: dateDCFormat };
    if (queryRunner) {
      const customerBranchUpdate = await queryRunner.manager.update(
        CustomerBranchEntity,
        { cstcode: customerCode, cstbcode: customerBranchCode },
        customerBranchParams
      );

      this.logger.log(`customer branch update ${customerBranchUpdate.affected} record`);

      return this.getOneBranchesWithCustomer(
        customerBranchParams.cstcode,
        customerBranchParams.cstbcode,
        queryRunner
      );
    }
    const customerBranchUpdate = await this.customerBranchesRepository.update(
      { cstcode: customerCode, cstbcode: customerBranchCode },
      customerBranchParams
    );

    this.logger.log(`customer branch update ${customerBranchUpdate.affected} record`);

    return this.getOneBranchesWithCustomer(
      customerBranchParams.cstcode,
      customerBranchParams.cstbcode
    );
  }

  async removeOneCustomerWithTransaction(customerCode: string) {
    this.logger.log(`start process remove customer ${customerCode}`);
    const queryRunner = this.myposConnection.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      const customer = await this.getOneCustomer(customerCode, queryRunner);
      if (!customer) {
        throw new NotFoundException(`Customer ${customerCode} not found!!`);
      }
      const canRemoveCustomer = await this.canRemoveCustomer(customerCode, queryRunner);
      this.logger.log(`can remove customer is ${canRemoveCustomer}`);
      if (!canRemoveCustomer) {
        throw new BadRequestException(
          `Can't remove customer ${customerCode} because has bill or return or tax invoice`
        );
      }
      await queryRunner.manager.delete(CustomerBranchEntity, {
        cstcode: customerCode,
      });
      await queryRunner.manager.delete(CustomerEntity, { cstcode: customerCode });
      await queryRunner.commitTransaction();
      this.logger.log(`remove customer and customer branch ${customerCode} successfully`);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (error.status === 404) throw new NotFoundException(error.message);
      if (error.status === 400) throw new BadRequestException(error.message);
      throw new InternalServerErrorException(error.message);
    } finally {
      this.logger.log(`end process remove customer ${customerCode}`);
      await queryRunner.release();
    }
  }

  async removeOneCustomerBranch(customerCode: string, customerBranchCode: string) {
    return this.customerBranchesRepository.delete({
      cstcode: customerCode,
      cstbcode: customerBranchCode,
    });
  }

  async canRemoveCustomer(customerCode: string, queryRunner?: QueryRunner): Promise<boolean> {
    const [countOrderSale, countOrderReturn, countTaxInvoice] = await Promise.all([
      this.countOrderSaleByCustomer(customerCode, queryRunner),
      this.countOrderReturnByCustomer(customerCode, queryRunner),
      this.countTaxInvoiceByCustomer(customerCode, queryRunner),
    ]);

    const count = countOrderSale || countOrderReturn || countTaxInvoice || 0;
    return count === 0;
  }

  async countOrderSaleByCustomer(customerCode: string, queryRunner?: QueryRunner) {
    const countOrderSale = await this.myposConnection
      .createQueryBuilder()
      .from(BlHeaderEntity, 'order_sale')
      .where('order_sale.cstcode = :customer_code', { customer_code: customerCode })
      .getCount();
    return countOrderSale;
  }

  async countOrderReturnByCustomer(customerCode: string, queryRunner?: QueryRunner) {
    const countOrderReturn = await this.myposConnection
      .createQueryBuilder()
      .from(RtHeaderEntity, 'order_return')
      .where('order_return.cstcode = :customer_code', { customer_code: customerCode })
      .getCount();
    return countOrderReturn;
  }

  async countTaxInvoiceByCustomer(customerCode: string, queryRunner?: QueryRunner) {
    const countTaxInvoice = await this.myposConnection
      .createQueryBuilder()
      .from(BiHeaderEntity, 'tax_invoice')
      .where('tax_invoice.cstcode = :customer_code', { customer_code: customerCode })
      .getCount();
    return countTaxInvoice;
  }
  async getCustomerItems(customerCode: string) {
    const customerSaleItems = await this.httpService.axiosRef.get(
      `${this.saleUrl}/v1/sales/items/${customerCode}`
    );
    return { data: customerSaleItems.data };
  }

  /**
   * Create Customer Coupon
   */
  async createCustomerCoupon(createCustomerCoupon: CreateCustomerCouponDto) {
    const couponConfig = await this.couponConfigRepository.findOne();
    const couponRate = await this.couponRateRepository.findOne({
      where: {
        from: LessThanOrEqual(parseFloat(createCustomerCoupon.sale_amount)),
        to: MoreThanOrEqual(parseFloat(createCustomerCoupon.sale_amount)),
        active: 'Y',
      },
    });

    if (!couponRate) {
      return false;
    }

    const couponNo = DateHelper.generateCoupon(couponRate.discount);

    const createParams: CustomerCouponEntity = {
      customer_code: createCustomerCoupon.customer_code,
      issue_bill: createCustomerCoupon.issue_bill,
      begin_date: couponConfig.begin_date,
      expire_date: couponConfig.expire_date,
      discount: couponRate.discount.toString(),
      coupon_no: couponNo,
      status: 'N',
    };
    const coupon = await this.customerCouponRepository.save(createParams);

    return coupon;
  }

  async isCustomerMember(customerCode: string, queryRunner?: QueryRunner): Promise<boolean> {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const checkCustomer = await queryBuilder.findOne(CustomerEntity, {
      where: { cstcode: customerCode },
      select: ['cstcode'],
    });

    if (!checkCustomer?.cstcode.trim()) {
      this.logger.error(`Customer ${customerCode} Is Not found`);
      return false;
    }

    const guestCustomer = '0000' || '00000';
    const isGuestCustomer = customerCode === guestCustomer;
    if (isGuestCustomer) {
      // this.logger.log(`Customer ${customerCode} Is Guest`);
      return false;
    }
    const isCustomerMember = !isGuestCustomer && customerCode === checkCustomer.cstcode.trim();
    // this.logger.log(`Customer ${customerCode} Is Member`);
    return isCustomerMember;
  }
  async isCustomerEmployee(customerCode: string, queryRunner?: QueryRunner): Promise<boolean> {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const checkCustomer = await queryBuilder.findOne(CustomerEntity, {
      where: { cstcode: customerCode },
      select: ['cstcode', 'ctycode'],
    });

    if (!checkCustomer?.cstcode.trim()) {
      this.logger.error(`Customer ${customerCode} Is Not found`);
      return false;
    }

    const guestCustomer = '0000' || '00000';
    const isGuestCustomer = customerCode === guestCustomer;
    if (isGuestCustomer) {
      this.logger.log(`Customer ${customerCode} Is Guest`);
      return false;
    }
    const isCustomerMember = !isGuestCustomer && customerCode === checkCustomer.cstcode.trim();
    // customer type 02 = 'employee discount'
    const isCustomerEmployee = isCustomerMember && checkCustomer.ctycode.trim() === '02';
    if (!isCustomerEmployee) {
      this.logger.log(`Customer ${customerCode} Is Member And Not Employee`);
      return false;
    }
    this.logger.log(`Customer ${customerCode} Is Member And Employee`);
    return isCustomerEmployee;
  }

  isCustomerNumber(customerCode: string) {
    const numbersOnly = /^[0-9]+$/;
    return customerCode.match(numbersOnly);
  }

  isPhoneNumber(customerCode: string) {
    return customerCode.length === 9 || customerCode.length === 10;
  }

  validateCustomerCode(customerCode?: string) {
    if (customerCode && customerCode.length > 0 && !isPhoneNumber(customerCode)) {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          errorCode: 'invalid_customer',
          message: `New Member ${customerCode} is not phone`,
        },
        HttpStatus.BAD_REQUEST
      );
    }
  }

  validateCustomerReference(customerCode?: string) {
    if (customerCode && customerCode.length > 0 && !isPhoneNumber(customerCode)) {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          errorCode: 'invalid_ref_member',
          message: `Member reference ${customerCode} is not phone`,
        },
        HttpStatus.BAD_REQUEST
      );
    }
  }
}
