import { neon } from '@neondatabase/serverless';
import { ConfigService } from '@nestjs/config';
import * as ws from 'ws';

export default () => ({
  port: process.env.PORT || 3000,
  database: {
    type: 'postgres',
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 5433,
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    synchronize: false,
  },
  jwtSecret: process.env.JWT_SECRET,
});

export const createNeonConfig = (configService: ConfigService) => {
  const databaseUrl = configService.get<string>('NEON_DATABASE_URL');

  if (!databaseUrl) {
    throw new Error(
      'NEON_DATABASE_URL is not defined in environment variables',
    );
  }

  return {
    provide: 'POSTGRES_POOL',
    webSocketConstructor: ws,
    useFactory: () => {
      try {
        return neon(databaseUrl);
      } catch (error) {
        console.error('Failed to initialize Neon connection:', error);
        throw error;
      }
    },
  };
};
