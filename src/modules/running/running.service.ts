import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import DateUtils from 'src/utils/date';
import { Connection, QueryRunner } from 'typeorm';
import { GetAllRunningQuery } from './dto/get-all-running-query.dto';
import { GetOneRunningResponse } from './dto/get-one-running-response.dto';
import { GetRunningNoResponse } from './dto/get-running-no.dto';
import { RunningOnlineRepository } from './repositories/running-online.repository';

@Injectable()
export class RunningService {
  private logger = new Logger(RunningService.name);

  constructor(
    private myposConnection: Connection,
    private runningOnlineRepository: RunningOnlineRepository,
  ) {}

  async getOneRunning(
    warehouseCode: string,
    posNo: string,
    runningType: string,
    queryRunner?: QueryRunner,
  ): Promise<GetOneRunningResponse> {
    if (!warehouseCode) throw new NotFoundException(`warehouse code ${warehouseCode} not found`);
    if (!posNo) throw new NotFoundException(`pos no ${posNo} not found`);
    if (!runningType) throw new NotFoundException(`running type ${runningType} not found`);

    return this.runningOnlineRepository
      .createQueryBuilder('running', queryRunner)
      .select('running.dccurrun', 'running_no')
      .addSelect('running.dcresetdte', 'create_date')
      .addSelect('running.dccode', 'running_type')
      .addSelect('running.dcposno', 'pos_no')
      .addSelect('running.dcwhs', 'warehouse_code')
      .where('running.dcwhs = :warehouse_code', { warehouse_code: warehouseCode })
      .andWhere('running.dcposno = :pos_no', { pos_no: posNo })
      .andWhere('running.dccode = :runningType', { runningType: runningType })
      .getRawOne();
  }

  async getAllRunning(
    filter?: GetAllRunningQuery,
    queryRunner?: QueryRunner,
  ): Promise<GetOneRunningResponse[]> {
    const runnings = this.runningOnlineRepository
      .createQueryBuilder('running', queryRunner)
      .select('running.dccurrun', 'running_no')
      .addSelect('running.dcresetdte', 'create_date')
      .addSelect('running.dccode', 'running_type')
      .addSelect('running.dcposno', 'pos_no')
      .addSelect('running.dcwhs', 'warehouse_code');

    if (filter?.warehouse_code) {
      runnings.where('running.dcwhs = :warehouse_code', { warehouse_code: filter?.warehouse_code });
    }
    if (filter?.pos_no) {
      runnings.andWhere('running.dcposno = :pos_no', { pos_no: filter?.pos_no });
    }
    if (filter?.running_type) {
      runnings.andWhere('running.dccode = :runningType', { runningType: filter?.running_type });
    }

    return await runnings.getRawMany();
  }

  async getRunningNo(
    warehouseCode: string,
    posNo: string,
    runningType: string,
    queryRunner?: QueryRunner,
  ): Promise<string> {
    // if (!warehouseCode) throw new NotFoundException(`warehouse code ${warehouseCode} not found`);
    // if (!posNo) throw new NotFoundException(`pos no ${posNo} not found`);

    // try {
    this.logger.log('get running online from db');
    const runningOnline = await this.getOneRunning(warehouseCode, posNo, runningType);
    this.logger.debug({ ...runningOnline });

    if (!runningOnline) {
      const callRunning = await this.callProcedureRunning(warehouseCode, runningType, posNo);
      return callRunning[0][0]['@sdccurrun'];
    }

    const todayDateTime = DateUtils.getDateTimeNowFormat();
    const lastDateTime = DateUtils.getDateTimeNowFormat(new Date(runningOnline.create_date));
    this.logger.debug(`Running online todayDateTime ${todayDateTime}`);
    this.logger.debug(`Running online lastDatetime ${lastDateTime}`);
    const isToday = DateUtils.isToday(runningOnline.create_date);
    // const isDateBefore = DateUtils.isBefore(lastDatetime, todayDateTime);

    this.logger.debug(`Running online isToday ${isToday}`);

    // check last datetime
    if (!isToday) {
      this.logger.log('date not today,  update date is today');
      await this.resetRunningOfDay(todayDateTime, warehouseCode, runningType, posNo);
    }

    const callRunning = await this.callProcedureRunning(warehouseCode, runningType, posNo);

    this.logger.log('next running no');
    this.logger.debug({ ...callRunning[0][0] });

    return callRunning[0][0]['@sdccurrun'];
    // } catch (error) {
    //   this.logger.error(error);
    //   this.logger.error(error.code);
    //   this.logger.error(error.status);
    //   throw new InternalServerErrorException(error);
    // }
  }

  async callProcedureRunning(
    warehouseCode: string,
    runningType: string,
    posNo: string,
    queryRunner?: QueryRunner,
  ): Promise<GetRunningNoResponse> {
    return this.myposConnection.query(
      'CALL usp_document_running_online(?, ?, ?)',
      [warehouseCode, runningType, posNo],
      queryRunner,
    );
  }

  async resetRunningOfDay(
    todayDateTime: string,
    warehouseCode: string,
    runningType: string,
    posNo: string,
  ) {
    return this.myposConnection.query(
      `UPDATE running_online SET dccurrun = ?, dcresetdte = ? WHERE dcwhs = ? AND dccode = ? AND dcposno = ?`,
      ['0', todayDateTime, warehouseCode, runningType, posNo],
    );
  }
}
