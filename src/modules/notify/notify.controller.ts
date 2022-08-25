import { Controller, Post } from '@nestjs/common';
import { NotifyService } from './notify.service';

@Controller('notify')
export class NotifyController {
  constructor(private readonly notifyService: NotifyService) {}

  @Post('')
  send() {
    return this.notifyService.send('line', 'hello notify');
  }
}
