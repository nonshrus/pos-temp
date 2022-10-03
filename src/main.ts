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
  if (process.env.NODE_ENV === 'production') {
    app.useLogger(app.get(PinoLogger));
    app.useGlobalInterceptors(new LoggerErrorInterceptor());
    app.set('trust proxy', 1);
    app.use(helmet());
  }

  app.enableCors();
  const config = app.get(ConfigService);
  const port = +config.get('PORT') || 3000;

  await app.listen(port);

  logger.log(`listening on port ${await app.getUrl()}`);
}
bootstrap();
