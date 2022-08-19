import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import geoip from 'geoip-lite';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private logger = new Logger(`HTTP`);

  use(req: Request, res: Response, next: NextFunction): void {
    const { ip, method, originalUrl } = req;
    const userAgent = req.get('user-agent') || '';
    const geoFromIp = geoip.lookup(ip.toString()) || '';
    res.on('finish', () => {
      const { statusCode } = res;
      const contentLength = res.get('content-length') || 0;
      const payload = `${JSON.stringify({ body: req.body, query: req.query, params: req.params })}`;

      if (statusCode > 400) {
        this.logger.error(
          `${method} ${originalUrl} ${statusCode} ${contentLength} - ${userAgent} ${ip} ${geoFromIp} ${payload}`,
        );
        return;
      }

      // if (statusCode >= 204 && statusCode < 400) {
      //   this.logger.warn(
      //     `${method} ${originalUrl} ${statusCode} ${contentLength} - ${userAgent} ${ip} ${payload}`,
      //   );
      //   return;
      // }
      this.logger.log(
        `${method} ${originalUrl} ${statusCode} ${contentLength} - ${userAgent} ${ip} ${geoFromIp}`,
      );
    });

    next();
  }
}
