import { BlDetailEntity } from '../entities/bl-detail.entity';

export class CreateBlDetailDto extends BlDetailEntity {
  items?: BlDetailEntity[];
}
