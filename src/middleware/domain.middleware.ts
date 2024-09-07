import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class DomainCheckMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const allowedDomains = [
      'https://tjppos.com',
      'https://api.tjppos.com',
      'https://api.tjinternal.com',
      'http://service_pos_api:3000',
    ];

    const origin = req.headers.origin || req.headers.referer;
    const isProdEnv = process.env.NODE_ENV === 'production';

    if (!isProdEnv) {
      return next();
    }

    if (!origin || allowedDomains.some((domain) => origin.startsWith(domain))) {
      return next();
    }

    throw new UnauthorizedException('Request not from allowed domain');
  }
}
