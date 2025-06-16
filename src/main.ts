import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from 'helmet';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger as PinoLogger, LoggerErrorInterceptor } from 'nestjs-pino';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });

  app.useLogger(app.get(PinoLogger));
  app.useGlobalInterceptors(new LoggerErrorInterceptor());

  if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
    app.use(helmet());
  }

  // Add custom middleware for health check endpoint
  app.use((req, res, next) => {
    if (req.url === '/health') {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');

      if (req.method === 'OPTIONS') {
        res.sendStatus(200);
        return;
      }
    }
    next();
  });

  // Default CORS for other endpoints
  app.enableCors();

  const config = app.get(ConfigService);
  const port = +config.get('PORT') || 3000;

  await app.listen(port);

  logger.log(`listening on port ${await app.getUrl()}`);
  logger.log(`NODE ENV: ${process.env.NODE_ENV}`);
}
bootstrap();
