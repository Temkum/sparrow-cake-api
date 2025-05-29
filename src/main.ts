import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe, Logger } from '@nestjs/common';
import { urlencoded, json } from 'express';
import { TypeORMExceptionFilter } from './filters/typeorm-exception.filter';
import { loadEnvFile } from './config/env.config';
import compression from 'compression';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';

// Use NestJS Logger instead of console
const logger = new Logger('Bootstrap');

// Memory monitoring function - only for development
function logMemoryUsage(): void {
  const used = process.memoryUsage();
  logger.debug('Memory usage:');
  for (const key in used) {
    logger.debug(
      `${key}: ${Math.round((used[key] / 1024 / 1024) * 100) / 100} MB`,
    );
  }
}

// Graceful shutdown handler
function setupGracefulShutdown(app: any): void {
  const signals = ['SIGTERM', 'SIGINT', 'SIGQUIT'];

  signals.forEach((signal) => {
    process.on(signal, async () => {
      logger.log(`Received ${signal}, shutting down gracefully...`);
      try {
        await app.close();
        logger.log('Application closed successfully');
        process.exit(0);
      } catch (error) {
        logger.error('Error during shutdown:', error);
        process.exit(1);
      }
    });
  });
}

async function bootstrap(): Promise<void> {
  let app: any;

  try {
    // Load environment variables
    const env = loadEnvFile();
    const configService = new ConfigService(env);
    const nodeEnv = configService.get('NODE_ENV') || 'development';
    const port = parseInt(configService.get('PORT'), 10) || 5000;
    const frontendUrl =
      configService.get('FRONTEND_URL') || 'http://localhost:5173';

    logger.log(`Starting application in ${nodeEnv} mode on port ${port}`);

    // Create app with conditional logging
    app = await NestFactory.create(AppModule, {
      logger:
        nodeEnv === 'production'
          ? ['error', 'warn', 'log']
          : ['error', 'warn', 'debug', 'log', 'verbose'],
    });

    // Security middleware - add helmet for production
    if (nodeEnv === 'production') {
      app.use(
        helmet({
          contentSecurityPolicy: false, // Disable if using Swagger in production
        }),
      );
    }

    // Configure CORS with environment-specific origins
    const allowedOrigins =
      nodeEnv === 'production'
        ? [frontendUrl]
        : [frontendUrl, 'http://localhost:3000', 'http://localhost:5173'];

    app.enableCors({
      origin: allowedOrigins,
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
      credentials: true,
      optionsSuccessStatus: 200, // For legacy browser support
    });

    // Configure Swagger only for non-production environments
    if (nodeEnv !== 'production') {
      const config = new DocumentBuilder()
        .setTitle('Sparrow Cakes API')
        .setDescription('API documentation for Sparrow Cakes backend')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
      const document = SwaggerModule.createDocument(app, config);
      SwaggerModule.setup('api', app, document);
      logger.log('Swagger documentation available at /api');
    }

    // Global pipes and filters
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        disableErrorMessages: nodeEnv === 'production', // Hide validation errors in production
        transformOptions: {
          enableImplicitConversion: true,
        },
        validationError: {
          target: false,
        },
      }),
    );

    app.useGlobalFilters(new TypeORMExceptionFilter());

    // Configure body parser limits with reasonable defaults
    const bodyLimit = configService.get('BODY_LIMIT') || '10mb'; // Reduced from 50mb
    app.use(json({ limit: bodyLimit }));
    app.use(urlencoded({ extended: true, limit: bodyLimit }));

    // Enable compression
    app.use(compression());

    // Setup graceful shutdown
    setupGracefulShutdown(app);

    // Start server
    await app.listen(port, '0.0.0.0'); // Bind to all interfaces for containerization
    logger.log(`Application is running on: http://localhost:${port}`);

    // Log memory usage only in development
    if (nodeEnv === 'development') {
      logMemoryUsage();
    }

    // Health check endpoint info
    logger.log('Health check available at /health (if implemented)');
  } catch (error) {
    logger.error('Error during application bootstrap:', error);

    // Attempt graceful cleanup
    if (app) {
      try {
        await app.close();
      } catch (closeError) {
        logger.error('Error closing application:', closeError);
      }
    }

    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

bootstrap();
