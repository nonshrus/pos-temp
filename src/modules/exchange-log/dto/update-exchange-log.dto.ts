import { PartialType } from '@nestjs/mapped-types';
import { CreateExchangeLogDto } from './create-exchange-log.dto';

export class UpdateExchangeLogDto extends PartialType(CreateExchangeLogDto) {}
