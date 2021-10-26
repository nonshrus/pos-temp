import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from 'helmet';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  // config cor
  app.enableCors();

  const port = Number(process.env.PORT) || 3000;

  await app.listen(port, async () => {
    logger.log(`listening on port http://localhost:${port}`);
    // logger.log(`${app.getUrl().then((url) => logger.debug(url))}`);
    // logger.log(`${app.getHttpServer()}`);
  });
  // logger.log(`${await app.getUrl()}`);
}
bootstrap();
