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
    app.use(
      helmet({
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", 'https:', "'unsafe-inline'"],
            scriptSrc: ["'self'", 'https:', "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:', 'https:'],
            connectSrc: ["'self'", 'https:'],
          },
        },
        crossOriginEmbedderPolicy: false,
      })
    );
  }

  app.enableCors({
    // origin: process.env.NODE_ENV === 'production' ? 'https://tjppos.com' : '*',
    // methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    // credentials: true,
  });

  const config = app.get(ConfigService);
  const port = +config.get('PORT') || 3000;

  await app.listen(port);

  logger.log(`listening on port ${await app.getUrl()}`);
  logger.log(`NODE ENV: ${process.env.NODE_ENV}`);
}
bootstrap();
