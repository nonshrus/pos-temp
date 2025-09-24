import { Body, Controller, Logger, Post } from '@nestjs/common';
import { LoginMobileService } from './login-mobile.service';
import { LoginMobileDto } from './dto/create-login-mobile.dto';

@Controller('login-mobile')
export class LoginMobileController {
  private logger = new Logger(LoginMobileController.name);

  constructor(private readonly loginMobileService: LoginMobileService) {}

  @Post()
  async checkLoginMobile(@Body() user: LoginMobileDto) {
    return await this.loginMobileService.checkLoginMobile(
      user.uname,
      user.upword,
      user.date,
      user.pos_no
    );
  }
}
