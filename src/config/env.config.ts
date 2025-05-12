import { ConfigService } from '@nestjs/config';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Load environment variables based on NODE_ENV
 * @returns Environment variables object
 */
export function loadEnvFile(): Record<string, string> {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const envFilePath = path.resolve(
    process.cwd(),
    nodeEnv === 'production' ? '.env.production' : '.env',
  );

  // Check if the file exists
  if (fs.existsSync(envFilePath)) {
    const envConfig = dotenv.parse(fs.readFileSync(envFilePath));

    // Set environment variables
    for (const key in envConfig) {
      if (Object.prototype.hasOwnProperty.call(envConfig, key)) {
        process.env[key] = envConfig[key];
      }
    }

    return envConfig;
  }

  console.warn(
    `Environment file ${envFilePath} not found. Using existing environment variables.`,
  );
  return {};
}

/**
 * Database configuration factory
 * @param configService ConfigService instance
 * @returns Database configuration object
 */
export const getDatabaseConfig = (configService: ConfigService) => {
  const nodeEnv = configService.get('NODE_ENV') || 'development';
  const isProduction = nodeEnv === 'production';

  return {
    type: 'postgres' as const,
    url: configService.get('DATABASE_URL'),
    ssl: isProduction ? { rejectUnauthorized: false } : false,
    synchronize: false, // Always false in production
    autoLoadEntities: true,
    logging: !isProduction,
    migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
    migrationsRun: configService.get('RUN_MIGRATIONS') === 'true',
  };
};

/**
 * Get environment-specific configuration
 */
export const getEnvConfig = () => ({
  isProduction: process.env.NODE_ENV === 'production',
  port: parseInt(process.env.PORT, 10) || 3000,
  database: {
    url: process.env.DATABASE_URL,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: '1d',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  cors: {
    origin: process.env.FRONTEND_URL || '*',
  },
});
