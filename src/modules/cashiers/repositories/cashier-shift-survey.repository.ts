import { EntityRepository, Repository } from 'typeorm';
import { CashierShiftSurveyEntity } from '../entities/cashier-shift-survey.entity';

@EntityRepository(CashierShiftSurveyEntity)
export class CashierShiftSurveyRepository extends Repository<CashierShiftSurveyEntity> {}
