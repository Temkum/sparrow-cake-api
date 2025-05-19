import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { urlencoded, json } from 'express';
import { TypeORMExceptionFilter } from './filters/typeorm-exception.filter';
import { loadEnvFile } from './config/env.config';
import compression from 'compression';
import { ConfigService } from '@nestjs/config';

// Memory monitoring function
function logMemoryUsage(): void {
  const used = process.memoryUsage();
  console.log('Memory usage:');
  for (const key in used) {
    console.log(
      `${key}: ${Math.round((used[key] / 1024 / 1024) * 100) / 100} MB`,
    );
  }
}

async function bootstrap(): Promise<void> {
  // Load environment variables
  const env = loadEnvFile();
  const configService = new ConfigService(env);
  const nodeEnv = configService.get('NODE_ENV') || 'development';
  console.log(`Starting application in ${nodeEnv} mode`);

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

  // Enable compression
  app.use(compression);

  // Set request size limits
  app.use(json({ limit: '1mb' }));
  app.use(urlencoded({ extended: true, limit: '1mb' }));

  // Schedule memory logging
  setInterval(logMemoryUsage, 300000); // Log every 5 minutes

  const port = parseInt(configService.get('PORT') || '3000');
  console.log(`Listening on port: ${port}`);
  console.log(`Node.js heap size:`, configService.get('NODE_OPTIONS'));
  await app.listen(port);
}

bootstrap();
