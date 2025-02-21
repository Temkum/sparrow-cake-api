import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as dotenv from 'dotenv';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  dotenv.config(); // Load environment variables from .env file

  const app = await NestFactory.create(AppModule);

  const config = new DocumentBuilder()
    .setTitle('Sparrow Cakes API')
    .setDescription('API documentation for Cakes By Sparrow backend')
    .setVersion('1.0')
    .addTag('cakes')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('/api-docs', app, document, {
    jsonDocumentUrl: '/api-docs.json',
  });

  app.useGlobalPipes(new ValidationPipe()); // Enable validation pipe

  app.enableCors(); // Enable CORS

  await app.listen(5000);
}

bootstrap();
