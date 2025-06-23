import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable } from '@nestjs/common';
import { Observable } from 'rxjs';
import { AxiosResponse } from 'axios';
import dns from 'dns';
import https from 'https';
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
    payload.append('type', 'otp');
    payload.append('text', message);
    const resolver = new dns.Resolver();
    resolver.setServers([
      '8.8.8.8', // Google
      '1.1.1.1', // Cloudflare
    ]);
    return this.httpService.post('https://api-prod.tjinternal.com/telegram-notice/send', payload, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      httpsAgent: new https.Agent({
        lookup: (hostname, options, callback) => {
          resolver.resolve4(hostname, (err, addresses) => {
            if (!addresses[0]) {
              throw new Error(`No address found for DNS resolution on ${hostname}`);
            }

            callback(err, addresses[0], 4);
          });
        },
      }),
    });
  }

  async sendToLineV2(message: string) {
    const payload = new URLSearchParams();
    payload.append('type', 'otp');
    payload.append('text', message);
    try {
      const resolver = new dns.Resolver();
      resolver.setServers([
        '8.8.8.8', // Google
        '1.1.1.1', // Cloudflare
      ]);
      const res = await this.httpService.axiosRef.request({
        method: 'POST',
        url: 'https://api-prod.tjinternal.com/telegram-notice/send',
        data: payload,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        httpsAgent: new https.Agent({
          lookup: (hostname, options, callback) => {
            resolver.resolve4(hostname, (err, addresses) => {
              if (!addresses[0]) {
                throw new Error(`No address found for DNS resolution on ${hostname}`);
              }

              callback(err, addresses[0], 4);
            });
          },
        }),
      });

      return res.data;
    } catch (error) {
      console.error(error);
    }
  }

  async sendToDiscountLine(message: string) {
    const payload = new URLSearchParams();
    payload.append('type', 'otp');
    payload.append('text', message);
    try {
      const resolver = new dns.Resolver();
      resolver.setServers([
        '8.8.8.8', // Google
        '1.1.1.1', // Cloudflare
      ]);
      const res = await this.httpService.axiosRef.request({
        method: 'POST',
        url: 'https://api-prod.tjinternal.com/telegram-notice/send',
        data: payload,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        httpsAgent: new https.Agent({
          lookup: (hostname, options, callback) => {
            resolver.resolve4(hostname, (err, addresses) => {
              if (!addresses[0]) {
                throw new Error(`No address found for DNS resolution on ${hostname}`);
              }

              callback(err, addresses[0], 4);
            });
          },
        }),
      });

      return res.data;
    } catch (error) {
      console.error(error);
    }
  }
  async sendToReturnVerifyLine(message: string) {
    const payload = new URLSearchParams();
    payload.append('type', 'otp');
    payload.append('text', message);
    try {
      const resolver = new dns.Resolver();
      resolver.setServers([
        '8.8.8.8', // Google
        '1.1.1.1', // Cloudflare
      ]);
      const res = await this.httpService.axiosRef.request({
        method: 'POST',
        url: 'https://api-prod.tjinternal.com/telegram-notice/send',
        data: payload,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        httpsAgent: new https.Agent({
          lookup: (hostname, options, callback) => {
            resolver.resolve4(hostname, (err, addresses) => {
              if (!addresses[0]) {
                throw new Error(`No address found for DNS resolution on ${hostname}`);
              }

              callback(err, addresses[0], 4);
            });
          },
        }),
      });

      return res.data;
    } catch (error) {
      console.error(error);
    }
  }
}
