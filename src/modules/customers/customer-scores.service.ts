import { Injectable, Logger } from '@nestjs/common';
import { NumberHelper } from '../../helpers/number.helper';
import { Connection, QueryRunner } from 'typeorm';
import { BlHeaderEntity } from '../bills/entities/bl-header.entity';
import { ConfigurationService } from '../configuration/configuration.service';
import { CustomersService } from '../customers/customers.service';
import { CustomerEntity } from '../customers/entities';
import { RtHeaderEntity } from '../order-returns/entities';
import { PaymentsService } from '../payments/payments.service';
import { MembersReferenceService } from './services/member-reference.service';
import { DateHelper } from '../../helpers';
import { PromotionsScoreService } from '../promotions/services/promotions-score.service';

export class ResponseCustomerScores {}

@Injectable()
export class CustomerScoresService {
  private logger = new Logger(CustomerScoresService.name);

  constructor(
    private readonly myposConnection: Connection,
    private readonly customersService: CustomersService,
    private readonly paymentsService: PaymentsService,
    private readonly configurationService: ConfigurationService,
    private readonly membersReferenceService: MembersReferenceService,
    private readonly promotionsScoreService: PromotionsScoreService
  ) {}

  async useScoreDiscount(
    orderNo: string,
    customerCode: string,
    scoreDiscount = '0.00',
    queryRunner?: QueryRunner
  ): Promise<ResponseCustomerScores> {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const foundOrder = await queryBuilder.findOne(
      BlHeaderEntity,
      { sono: orderNo },
      { select: ['score_blf'] }
    );

    if (foundOrder.score_blf == undefined) {
      this.logger.error(`Not found score balance`);
      return undefined;
    }
    const maxScore = foundOrder.score_blf;

    const [isCustomerMember, configurationCurrent] = await Promise.all([
      this.customersService.isCustomerMember(customerCode, queryRunner),
      this.configurationService.getLastConfiguration(),
    ]);

    if (!isCustomerMember) return undefined;

    const scorePerExchange = Math.floor(1 / configurationCurrent.perc_baht_score) || 8.0; // formula: 1 / 0.125 = 8

    const _scoreDiscount = parseFloat(scoreDiscount) || 0.0;

    const scoreUse = Math.ceil(_scoreDiscount * scorePerExchange) || 0;

    this.logger.log('score to bath =>' + _scoreDiscount);
    this.logger.log(
      `score use => ${scoreUse}, max score => ${maxScore}, score per exchange => ${scorePerExchange}`
    );
    // ! Passing max score
    // if (scoreUse > maxScore) {
    //   throw new ForbiddenException(`Score over ${scoreUse} max score ${maxScore}`);
    // }

    const updateScoreParam: Partial<BlHeaderEntity> = {
      score_use: scoreUse,
      sodisc_score: _scoreDiscount > 0 ? NumberHelper.numberFormat2digit(_scoreDiscount) : '0.00',
    };

    await queryBuilder.update(
      BlHeaderEntity,
      {
        sono: orderNo,
      },
      updateScoreParam
    );

    return updateScoreParam;
  }

  async newCustomerScore(orderNo: string, customerCode: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    const foundOrder = await queryBuilder.findOne(
      BlHeaderEntity,
      { sono: orderNo },
      { select: ['sonetamt', 'score_use', 'score_blf'] }
    );

    const [isCustomerMember, isPaymentTransfer, configurationCurrent, isCustomerEmployee] =
      await Promise.all([
        this.customersService.isCustomerMember(customerCode, queryRunner),
        this.paymentsService.isPaymentTransfer(orderNo, queryRunner),
        this.configurationService.getLastConfiguration(),
        this.customersService.isCustomerEmployee(customerCode, queryRunner),
      ]);

    // config from last configuration
    const rateBathToNewScore = configurationCurrent.score_from_baht || 25.0;
    const extraMultipleScoreEmployee = configurationCurrent.emp_get_multi_score || 2;
    /// Multiple scores
    const multipleScoreEvent = 2;

    if (!isCustomerMember) return undefined;

    const { sonetamt, score_use, score_blf } = foundOrder;

    // Extra score
    let extraScore = 0;
    if (isPaymentTransfer) {
      const config = await this.configurationService.getLastConfiguration();

      // Extra score from transfer payment
      extraScore = config.score_transfer_payment || 20;
    }

    let newScoreOrder = Math.floor(parseFloat(sonetamt) / rateBathToNewScore);
    if (isCustomerEmployee) {
      const oldNewScoreOrder = newScoreOrder;
      newScoreOrder = oldNewScoreOrder * extraMultipleScoreEmployee;
      this.logger.log(
        `Order: ${orderNo} Employee Used  New Score ${newScoreOrder} From ${oldNewScoreOrder}`
      );
    } else {
      // * add check promotion score When 2023-02-09
      newScoreOrder = await this.promotionsScoreService.addScoreToMember(
        customerCode,
        newScoreOrder,
        parseFloat(sonetamt)
      );
      // * Disable Multiple Score Event When 2022-12-31
      // if (this.hasEventMultipleScore()) {
      //   const oldNewScoreOrder = newScoreOrder;
      //   newScoreOrder = oldNewScoreOrder * multipleScoreEvent;
      // }
    }

    const newScoreBalance = score_blf - score_use + newScoreOrder + extraScore;

    this.logger.log(
      `Order ${orderNo} New Score ${newScoreOrder} New Balance ${newScoreBalance} Extra ${extraScore} rate bath per score ${rateBathToNewScore}`
    );

    // Update Score Available
    const scoreParams: Partial<BlHeaderEntity> = {
      score_rec: newScoreOrder,
      score_bal: newScoreBalance,
    };

    await queryBuilder.update(BlHeaderEntity, { sono: orderNo }, scoreParams);
  }

  async clearCustomerScore(orderNo: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    // Update Score Available
    const scoreParams: Partial<BlHeaderEntity> = {
      score_blf: 0,
      score_rec: 0,
      score_bal: 0,
      score_use: 0,
      sodisc_score: '0.00',
    };

    await queryBuilder.update(BlHeaderEntity, { sono: orderNo }, scoreParams);
  }

  async rebalanceCustomerScore(
    orderNo: string,
    customerCode: string,
    queryRunner?: QueryRunner
  ): Promise<void> {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;

    const foundOrder = await queryBuilder.findOne(
      BlHeaderEntity,
      { sono: orderNo },
      { select: ['score_blf', 'score_bal'] }
    );
    const isCustomerMember = await this.customersService.isCustomerMember(
      customerCode,
      queryRunner
    );

    if (!isCustomerMember) return undefined;

    const { score_blf, score_bal } = foundOrder;

    this.logger.log(`Customer ${customerCode} score before balance ${score_blf}`);

    const scoreExchange = score_bal;
    // const scoreExchange = score_bal === 0 ? 0 : score_bal;

    this.logger.log(`Customer ${customerCode} score new balance ${scoreExchange}`);
    await queryRunner.manager.update(
      CustomerEntity,
      { cstcode: customerCode },
      { score_aval: scoreExchange }
    );

    this.logger.log('update score_aval on customer success');
  }

  async returnCustomerScore(returnNo: string, customerCode: string, queryRunner?: QueryRunner) {
    const [
      foundReturn,
      isCustomerMember,
      isCustomerEmployee,
      availableScore,
      configurationCurrent,
    ] = await Promise.all([
      queryRunner
        ? queryRunner.manager
            .createQueryBuilder<{ rtnetamt: string }>(RtHeaderEntity, 'rth')
            .select(['rth.rtnetamt'])
            .where({
              rtno: returnNo,
            })
            .getOne()
        : this.myposConnection.manager
            .createQueryBuilder<{ rtnetamt: string }>(RtHeaderEntity, 'rth')
            .select(['rth.rtnetamt'])
            .where({
              rtno: returnNo,
            })
            .getOne(),
      this.customersService.isCustomerMember(customerCode, queryRunner),
      this.customersService.isCustomerEmployee(customerCode, queryRunner),
      this.customersService.getAvailableScore(customerCode, queryRunner),
      this.configurationService.getLastConfiguration(),
    ]);

    // config from last configuration
    const rateBathToNewScore = configurationCurrent.score_from_baht || 25.0;
    const extraMultipleScoreEmployee = configurationCurrent.emp_get_multi_score || 2;

    if (!isCustomerMember) return undefined;

    const { rtnetamt } = foundReturn;

    const extraScore = 0;

    let returnScoreOrder = Math.floor(parseFloat(rtnetamt) / rateBathToNewScore);
    if (isCustomerEmployee) {
      const oldReturnScoreOrder = returnScoreOrder;
      returnScoreOrder = returnScoreOrder * extraMultipleScoreEmployee;
      this.logger.log(
        `Return ${returnNo} Employee Used  Return Score ${returnScoreOrder} From ${oldReturnScoreOrder}`
      );
    }

    const newScoreBalance = availableScore - returnScoreOrder;

    this.logger.log(
      `Return ${returnNo} Return Score ${returnScoreOrder} New Balance ${newScoreBalance} Extra ${extraScore} rate bath per score ${rateBathToNewScore}`
    );

    await this.customersService.updateAvailableScore(customerCode, newScoreBalance, queryRunner);
  }

  async changeScoreOnMember(
    score: number,
    customer: Partial<CustomerEntity>,
    queryRunner?: QueryRunner
  ) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;
    await queryBuilder.update(CustomerEntity, { cstcode: customer.cstcode }, { score_aval: score });
  }

  async addScoreToRefMember(memberCode: string, refMemberCode: string, queryRunner?: QueryRunner) {
    const queryBuilder = queryRunner ? queryRunner.manager : this.myposConnection.manager;

    const [config, refMemberExistScoreAvailable, canMemberRefToScore] = await Promise.all([
      this.configurationService.getLastConfiguration(),
      this.customersService.getAvailableScore(refMemberCode, queryRunner),
      this.customersService.canMemberRefToScore(memberCode, queryRunner),
    ]);

    if (!canMemberRefToScore) return;

    await queryBuilder.update(CustomerEntity, { cstcode: memberCode }, { ref_mem_status: 'Y' });

    const scoreTo = config.mem_recommend_score || 160;
    const rebalanceScore = refMemberExistScoreAvailable + scoreTo;

    await queryBuilder.update(
      CustomerEntity,
      { cstcode: refMemberCode },
      { score_aval: rebalanceScore }
    );

    this.logger.log(`Add Score To ref member: ${refMemberCode}, score: ${rebalanceScore}`);
  }

  hasEventMultipleScore() {
    const dateOfMultipleScoreEvents = [DateHelper.setDateOfMonth(1), DateHelper.setDateOfMonth(16)];
    const dateOfToday = DateHelper.todayLocal();
    return dateOfMultipleScoreEvents.includes(dateOfToday);
  }
}
