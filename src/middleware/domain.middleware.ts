import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { Logger } from '@nestjs/common';

@Injectable()
export class DomainCheckMiddleware implements NestMiddleware {
  private readonly logger = new Logger(DomainCheckMiddleware.name);

  use(req: Request, res: Response, next: NextFunction) {
    const allowedDomains = [
      'https://tjppos.com',
      'https://beta.tjppos.com',
      'https://api-beta.tjppos.com',
      'https://api.tjppos.com',
      'https://api.tjinternal.com',
      'https://tms.tjinternal.com',
      'http://203.154.83.170',
      'https://erp-tj.tjinternal.com',
      'http://localhost:3033',
    ];

    const origin = req.headers.origin || req.headers.referer;
    const isProdEnv = process.env.NODE_ENV === 'production';

    const trustedSource = req.headers['x-trusted-source'] === 'internal-backend-service';

    if (!isProdEnv || (!origin && trustedSource)) {
      return next();
    }
    if (origin) {
      if (allowedDomains.some((domain) => origin.startsWith(domain))) {
        return next();
      }
    }
    throw new UnauthorizedException('Request not from allowed domain');
  }
}
