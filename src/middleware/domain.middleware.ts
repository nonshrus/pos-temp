import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class DomainCheckMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const allowedDomain = 'https://tjppos.com';

    const origin = req.headers.origin || req.headers.referer;

    const isProdEnv = process.env.NODE_ENV === 'production';

    if (!isProdEnv) {
      next();
    } else {
      if (!origin || !origin.startsWith(allowedDomain)) {
        throw new UnauthorizedException('Request not from allowed domain');
      }
      next();
    }
  }
}
