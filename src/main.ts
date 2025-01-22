import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as dotenv from 'dotenv';

async function bootstrap() {
  dotenv.config(); // Load environment variables from .env file

  // Log environment variables
  console.log('main:', process.env.JWT_SECRET);

  const app = await NestFactory.create(AppModule);
  await app.listen(5000);
}
bootstrap();
