import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class DomainCheckMiddleware implements NestMiddleware {
  private readonly allowedDomains = [
    'https://tjppos.com',
    'https://api.tjppos.com',
    'https://api.tjinternal.com',
    'http://service_pos_api:3000',
  ];

  private readonly allowedIPs = ['122.155.213.17'];

  use(req: Request, res: Response, next: NextFunction) {
    const origin = req.headers.origin || req.headers.referer;
    const clientIP = req.ip || req.socket.remoteAddress;
    const isProdEnv = process.env.NODE_ENV === 'production';

    if (!isProdEnv) {
      return next();
    }

    const isAllowedIP = this.allowedIPs.includes(clientIP);
    const isAllowedOrigin =
      !origin || this.allowedDomains.some((domain) => origin.startsWith(domain));

    if (isAllowedIP || isAllowedOrigin) {
      return next();
    }

    throw new UnauthorizedException('Request not from allowed');
  }
}
