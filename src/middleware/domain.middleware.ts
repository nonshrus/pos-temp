import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class DomainCheckMiddleware implements NestMiddleware {
  private readonly allowedDomains = ['https://tjppos.com'];

  private readonly allowedIPs = ['122.155.213.17'];

  use(req: Request, res: Response, next: NextFunction) {
    const origin = req.headers.origin || req.headers.referer;
    let clientIP = req.headers['x-forwarded-for'] || req.ip || req.socket.remoteAddress;

    if (typeof clientIP === 'string' && clientIP.includes(',')) {
      clientIP = clientIP.split(',')[0].trim();
    }
    const isProdEnv = process.env.NODE_ENV === 'production';

    if (!isProdEnv) {
      return next();
    }
    console.log('Client IP:', clientIP);
    const isAllowedIP = this.allowedIPs.includes(clientIP as string);
    const isAllowedOrigin =
      origin && this.allowedDomains.some((domain) => origin.startsWith(domain));

    if (isAllowedIP || isAllowedOrigin) {
      return next();
    }

    throw new UnauthorizedException('Request not from allowed');
  }
}
