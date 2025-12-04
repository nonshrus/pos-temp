import { CreateExchangeLogDto } from './dto/create-exchange-log.dto';
import { UpdateExchangeLogDto } from './dto/update-exchange-log.dto';
import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { Connection, LessThanOrEqual, MoreThanOrEqual, QueryRunner } from 'typeorm';
import { ExchangeLogRepository } from './repositories/exchange-log.repository';
@Injectable()
export class ExchangeLogService {
  private logger = new Logger(ExchangeLogService.name);
  constructor(
    private readonly myposConnection: Connection,
    private exchangeLogRepository: ExchangeLogRepository
  ) {}

  async create(createExchangeLogDto: CreateExchangeLogDto) {
    try {
      this.validateDateFormate(createExchangeLogDto.date);
      this.validateTypeExchangeLog(createExchangeLogDto.type);
      const queryRunner: QueryRunner = this.myposConnection.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        const [year, month, day] = createExchangeLogDto.date.split('-');
        const exchangeLog = await queryRunner.manager
          .createQueryBuilder()
          .insert()
          .into('exchange_log')
          .values({
            warehouse: createExchangeLogDto.warehouse,
            year: year,
            month: month,
            day: day,
            cashier_no: createExchangeLogDto.cashier_no,
            amount: createExchangeLogDto.amount,
            user_id: createExchangeLogDto.user_id,
            pick_by: createExchangeLogDto.pick_by,
            pick_at: new Date(),
            type: createExchangeLogDto.type,
          })
          .execute();

        await queryRunner.commitTransaction();
        if (exchangeLog) {
          return {
            status: 200,
            message: 'Exchange log created successfully',
          };
        }
        return exchangeLog;
      } catch (error) {
        // ensure rollback when anything goes wrong
        try {
          await queryRunner.rollbackTransaction();
        } catch (rollbackErr) {
          // log rollback error if needed but continue to rethrow original error
          this.logger.error('Failed to rollback transaction', rollbackErr?.message || rollbackErr);
        }
        // rethrow original for outer handler to inspect/format
        throw error;
      } finally {
        // always release the query runner to avoid connection leaks
        try {
          await queryRunner.release();
        } catch (releaseErr) {
          this.logger.error('Failed to release query runner', releaseErr?.message || releaseErr);
        }
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      if (
        error.code === '23505' || // Postgres duplicate violation
        error.code === 'ER_DUP_ENTRY' // MySQL duplicate violation
      ) {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            errorCode: 'duplicate_entry',
            message: 'Duplicate entry: this exchange log already exists.',
          },
          HttpStatus.CONFLICT
        );
      }
      throw new Error(`Error creating exchange log: ${error.message}`);
    }
  }

  async findAll(
    warehouseCode: string,
    year: string,
    month: string,
    day: string,
    cashierNo: string
  ) {
    try {
      console.log(warehouseCode, year, month, day, cashierNo);
      const query = await this.exchangeLogRepository
        .createQueryBuilder('exchange_log')
        .select([
          'exchange_log.warehouse AS warehouse',
          'exchange_log.year AS year',
          'exchange_log.month AS month',
          'exchange_log.day AS day',
          'exchange_log.cashier_no AS cashier_no',
          'exchange_log.amount AS amount',
          'exchange_log.user_id AS user_id',
          'exchange_log.pick_by AS pick_by',
          "DATE_FORMAT(CONVERT_TZ(exchange_log.pick_at, '+00:00', '+07:00'), '%Y-%m-%d %H:%i:%s') AS pick_at",
          'exchange_log.type AS type',
        ])
        .where('exchange_log.warehouse = :warehouseCode', { warehouseCode })
        .andWhere('exchange_log.year = :year', { year })
        .andWhere('exchange_log.month = :month', { month })
        .andWhere('exchange_log.day = :day', { day })
        .andWhere('exchange_log.cashier_no = :cashierNo', { cashierNo })
        .getRawMany();

      return { data: query };
    } catch (error) {
      throw new Error(`Error finding exchange logs: ${error.message}`);
    }
  }

  findOne(id: number) {
    return `This action returns a #${id} exchangeLog`;
  }

  update(id: number, updateExchangeLogDto: UpdateExchangeLogDto) {
    return `This action updates a #${id} exchangeLog`;
  }

  remove(id: number) {
    return `This action removes a #${id} exchangeLog`;
  }
  validateDateFormate(Date: string) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    const result = dateRegex.test(Date);
    if (!result) {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          errorCode: 'invalid_date_format',
          message: `Date must be in YYYY-MM-DD format`,
        },
        HttpStatus.BAD_REQUEST
      );
    }
  }
  validateTypeExchangeLog(type: string) {
    const validTypes = ['E', 'R'];
    if (!validTypes.includes(type)) {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          errorCode: 'invalid_type',
          message: `Type must be one of ${validTypes.join(', ')}`,
        },
        HttpStatus.BAD_REQUEST
      );
    }
  }
}
