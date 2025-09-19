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
    // app.set('trust proxy', 1);
    // app.use(
    //   helmet({
    //     contentSecurityPolicy: {
    //       directives: {
    //         defaultSrc: ["'self'"],
    //         styleSrc: ["'self'", 'https:', "'unsafe-inline'"],
    //         scriptSrc: ["'self'", 'https:', "'unsafe-inline'"],
    //         imgSrc: ["'self'", 'data:', 'https:'],
    //         connectSrc: ["'self'", 'https:'],
    //       },
    //     },
    //     crossOriginEmbedderPolicy: false,
    //   })
    // );
  }

  // Add health check middleware before CORS
  // app.use((req, res, next) => {
  //   if (req.originalUrl === '/health') {
  //     res.header('Access-Control-Allow-Origin', '*');
  //     res.header('Access-Control-Allow-Methods', 'GET');
  //     res.header('Access-Control-Allow-Headers', 'Content-Type, Accept');

  //     if (req.method === 'OPTIONS') {
  //       return res.status(200).end();
  //     }
  //   }
  //   next();
  // });

  const allowedOrigins = [
    'https://tjppos.com',
    'https://api.tjppos.com',
    'https://api.tjinternal.com',
    'https://tms.tjinternal.com',
    'http://service_pos_api:3000',
    'https://erp-tj.tjinternal.com',
  ];

  const isProduction = process.env.NODE_ENV === 'production';
  // app.enableCors({
  //   origin: (origin, callback) => {
  //     if (isProduction) {
  //       if (!origin || allowedOrigins.includes(origin)) {
  //         callback(null, true);
  //       } else {
  //         callback(new Error('Not allowed by CORS'));
  //       }
  //     } else {
  //       callback(null, true);
  //     }
  //   },
  //   methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  //   credentials: true,
  // });

  const config = app.get(ConfigService);
  const port = +config.get('PORT') || 3000;
  app.enableCors({
  origin: '*',
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  credentials: false,
  preflightContinue: false,
  optionsSuccessStatus: 204,
  });
  await app.listen(port);

  logger.log(`listening on port ${await app.getUrl()}`);
  logger.log(`NODE ENV: ${process.env.NODE_ENV}`);
}
bootstrap();
