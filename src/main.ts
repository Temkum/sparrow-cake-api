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
  try {
    // Load environment variables
    const env = loadEnvFile();
    const configService = new ConfigService(env);
    const nodeEnv = configService.get('NODE_ENV') || 'development';
    const port = configService.get('PORT') || 5000;
    const frontendUrl =
      configService.get('FRONTEND_URL') || 'http://localhost:5173';

    console.log(`Starting application in ${nodeEnv} mode on port ${port}`);

    const app = await NestFactory.create(AppModule, {
      logger: ['error', 'warn', 'debug', 'log'],
    });

    // Configure CORS
    app.enableCors({
      origin: [frontendUrl, 'http://localhost:3000', 'http://localhost:5173'],
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
      credentials: true,
    });

    // Configure global pipes and filters
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    );
    app.useGlobalFilters(new TypeORMExceptionFilter());

    // Configure body parser limits
    app.use(json({ limit: '50mb' }));
    app.use(urlencoded({ extended: true, limit: '50mb' }));
    app.use(compression());

    // Only enable Swagger documentation in development mode
    if (nodeEnv === 'development') {
      const config = new DocumentBuilder()
        .setTitle('Sparrow Cakes API')
        .setDescription('API documentation for Cakes By Sparrow backend')
        .setVersion('1.0')
        .addTag('cakes')
        .addBearerAuth()
        .build();

      const document = SwaggerModule.createDocument(app, config);
      SwaggerModule.setup('/api-docs', app, document, {
        jsonDocumentUrl: '/api-docs.json',
      });
    }

    // Start the server
    await app.listen(port);
    console.log(`Application is running on: http://localhost:${port}`);

    // Log initial memory usage
    logMemoryUsage();

    // Setup periodic memory logging in development
    if (nodeEnv === 'development') {
      setInterval(logMemoryUsage, 300000); // Log every 5 minutes
    }
  } catch (error) {
    console.error('Error during application bootstrap:', error);
    process.exit(1);
  }
}

bootstrap();
