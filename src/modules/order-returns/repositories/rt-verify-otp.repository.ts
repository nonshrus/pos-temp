import { EntityRepository, Repository } from 'typeorm';
import { ReturnVerifyOtpEntity } from '../entities/rt-verify-otp.entity';

@EntityRepository(ReturnVerifyOtpEntity)
export class RtVerifyOtpRepository extends Repository<ReturnVerifyOtpEntity> {}
