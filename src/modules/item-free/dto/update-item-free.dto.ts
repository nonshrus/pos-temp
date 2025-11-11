import { PartialType } from '@nestjs/mapped-types';
import { CreateItemFreeDto } from './create-item-free.dto';

export class UpdateItemFreeDto extends PartialType(CreateItemFreeDto) {}
