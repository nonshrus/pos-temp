import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { Logger } from '@nestjs/common';

@Injectable()
export class DomainCheckMiddleware implements NestMiddleware {
  private readonly logger = new Logger(DomainCheckMiddleware.name);

  use(req: Request, res: Response, next: NextFunction) {
    const allowedDomains = ['https://tjppos.com'];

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
