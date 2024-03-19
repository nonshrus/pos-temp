import { EntityRepository, Repository } from 'typeorm';
import { DiscountOtpEntity } from '../entities/discount-otp.entity';

@EntityRepository(DiscountOtpEntity)
export class DiscountOtpRepository extends Repository<DiscountOtpEntity> {}
