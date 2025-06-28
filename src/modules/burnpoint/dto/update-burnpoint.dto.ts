import { PartialType } from '@nestjs/mapped-types';
import { CreateBurnpointDto } from './create-burnpoint.dto';

export class UpdateBurnpointDto extends PartialType(CreateBurnpointDto) {}
