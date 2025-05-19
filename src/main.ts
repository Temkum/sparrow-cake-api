import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { urlencoded, json } from 'express';
import { TypeORMExceptionFilter } from './filters/typeorm-exception.filter';
import { loadEnvFile } from './config/env.config';

async function bootstrap() {
  // Load environment variables based on NODE_ENV
  const nodeEnv = process.env.NODE_ENV || 'development';
  console.log(`Starting application in ${nodeEnv} mode`);

  // Load environment variables from appropriate .env file
  loadEnvFile();

  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'debug', 'log'],
  });

  // Only enable Swagger documentation in development mode
  if (nodeEnv === 'development') {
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
  }

  app.useGlobalPipes(new ValidationPipe()); // Enable validation pipe

  app.enableCors(); // Enable CORS

  app.use(json({ limit: '50mb' })); // increase the payload limit to 50mb
  app.use(urlencoded({ limit: '50mb', extended: true }));

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true, // Automatically transform payloads
      transformOptions: {
        enableImplicitConversion: true, // Convert string numbers to numbers
        excludeExtraneousValues: false, // Keep extra values
        exposeUnsetFields: false, // Don't expose unset fields
      },
    }),
  );

  app.useGlobalFilters(new TypeORMExceptionFilter());

  const port = process.env.PORT || 3000;
  console.log(`Listening on port: ${port}`);
  console.log(`Node.js heap size:`, process.env.NODE_OPTIONS || 'default');
  await app.listen(port);
}

bootstrap();
