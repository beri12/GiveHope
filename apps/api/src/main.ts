import { ValidationPipe, VERSION_NEUTRAL, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { PrismaExceptionFilter } from './common/prisma-exception.filter';

export function configureApp(app: NestExpressApplication) {
  app.setGlobalPrefix('api');
  // /api/campaigns (existing clients) and /api/v1/campaigns both resolve.
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: [VERSION_NEUTRAL, '1'] });
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
  app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);
  app.enableCors({ origin: process.env.WEB_ORIGIN?.split(',') ?? true, credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
  app.useGlobalFilters(new PrismaExceptionFilter());
  app.useBodyParser('json', { limit: '1mb' });
  return app;
}

async function bootstrap() {
  for (const k of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
    if (process.env.NODE_ENV === 'production' && (!process.env[k] || process.env[k]!.startsWith('change-me'))) {
      throw new Error(`${k} must be set to a strong secret in production`);
    }
  }
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  configureApp(app);

  const config = new DocumentBuilder()
    .setTitle('Givora API')
    .setDescription('Crowdfunding, innovation, projects, opportunities and facilitation — REST API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  console.log(`Givora API on http://localhost:${port}/api · docs on /docs`);
}

if (require.main === module) bootstrap();
