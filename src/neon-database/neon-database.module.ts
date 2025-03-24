import { Module } from '@nestjs/common';
import { Client } from '@neondatabase/serverless';
import { ConfigModule, ConfigService } from '@nestjs/config';
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'POSTGRES_POOL',
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        try {
          const client = new Client({
            connectionString: configService.get<string>('NEON_DATABASE_URL'),
          });

          await client.connect();
          console.log('Successfully connected to Neon database');

          return client;
        } catch (error) {
          console.error('Failed to connect to Neon database:', error);
          throw error;
        }
      },
    },
  ],
  exports: ['POSTGRES_POOL'],
})
export class NeonDatabaseModule {
  // Add cleanup on module destroy
  onModuleDestroy() {
    const client = this.client;
    if (client) {
      client.end().catch((err) => {
        console.error('Error disconnecting from Neon database:', err);
      });
    }
  }

  private client: Client;
}
