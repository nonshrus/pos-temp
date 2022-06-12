import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from 'helmet';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  app.use(helmet());
  app.enableCors({ origin: ['https://tjppos.com'] });

  const port = Number(process.env.PORT) || 3000;

  await app.listen(port, async () => {
    logger.log(`listening on port http://localhost:${port}`);
  });
}
bootstrap();
