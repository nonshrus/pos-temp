import { Module } from '@nestjs/common';
import { LoginMobileService } from './login-mobile.service';
import { LoginMobileController } from './login-mobile.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserXunRepository } from '../users/repositories/user-xun.repository';
import { LoginMobileRepository } from './repositories/login-mobile.repository';

@Module({
  imports: [TypeOrmModule.forFeature([UserXunRepository, LoginMobileRepository])],
  controllers: [LoginMobileController],
  providers: [LoginMobileService],
})
export class LoginMobileModule {}
