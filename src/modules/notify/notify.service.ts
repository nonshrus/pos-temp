import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable } from '@nestjs/common';
import { Observable } from 'rxjs';
import { AxiosResponse } from 'axios';
import { url } from 'inspector';
@Injectable()
export class NotifyService {
  private lineToken = '';

  constructor(private readonly httpService: HttpService) {
    this.lineToken = process.env.LINE_TOKEN;
  }

  send(type: string, message: string) {
    switch (type) {
      case 'line':
        return this.sendToLineV2(message);
      case 'facebook':
      case 'twitter':
      default:
        throw new BadRequestException();
    }
  }

  sendToLine(message: string): Observable<AxiosResponse<any>> {
    const payload = new URLSearchParams();
    payload.append('message', message);

    return this.httpService.post('https://notify-api.line.me/api/notify', payload, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: 'Bearer ' + this.lineToken,
      },
    });
  }

  async sendToLineV2(message: string) {
    const payload = new URLSearchParams();
    payload.append('message', message);
    try {
      const res = await this.httpService.axiosRef.request({
        method: 'POST',
        url: 'https://notify-api.line.me/api/notify',
        data: payload,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: 'Bearer ' + this.lineToken,
        },
      });

      return res.data;
    } catch (error) {
      console.error(error);
    }
  }

  async sendToDiscountLine(message: string) {
    const payload = new URLSearchParams();
    payload.append('message', message);
    try {
      const res = await this.httpService.axiosRef.request({
        method: 'POST',
        url: 'https://notify-api.line.me/api/notify',
        data: payload,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: 'Bearer oiI98GAdJ65N1FdxQQHvgkyeyxXG4C6BYmv5KbMCxEl',
        },
      });

      return res.data;
    } catch (error) {
      console.error(error);
    }
  }
}
