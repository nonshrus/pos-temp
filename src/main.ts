import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from 'helmet';
import { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', 1);
  app.use(helmet());
  app.enableCors();

  const port = Number(process.env.PORT) || 3000;

  await app.listen(port, async () => {
    logger.log(`listening on port http://localhost:${port}`);
  });
}
bootstrap();
