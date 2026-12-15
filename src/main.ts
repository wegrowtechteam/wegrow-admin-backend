
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('WeGrowBootstrap');

  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidUnknownValues: false,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('WeGrow Admin API')
    .setDescription(
      'WeGrow Admin Backend - NestJS, MongoDB and Supabase',
    )
    .setVersion('2.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.PORT) || 5000;

  await app.listen(port, '0.0.0.0');

  logger.log(`WeGrow Backend running on port ${port}`);
  logger.log(`Swagger: /api/docs`);
}

bootstrap().catch((error) => {
  console.error('WeGrow Backend startup failed:', error);
  process.exit(1);
});
