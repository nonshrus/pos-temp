import { PartialType } from '@nestjs/mapped-types';
import { LoginMobileDto } from './create-login-mobile.dto';

export class UpdateLoginMobileDto extends PartialType(LoginMobileDto) {}
