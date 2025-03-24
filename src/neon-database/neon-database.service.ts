import { Injectable, Inject } from '@nestjs/common';
import { Client } from '@neondatabase/serverless';

@Injectable()
export class NeonDatabaseService {
  constructor(@Inject('POSTGRES_POOL') private readonly client: Client) {}

  async getTable(name: string): Promise<any[]> {
    try {
      const sanitizedName = name.replace(/[^a-zA-Z0-9_]/g, '');
      const result = await this.client.query('SELECT * FROM $1::text', [
        sanitizedName,
      ]);
      return result.rows;
    } catch (error) {
      console.error(`Error fetching table ${name}:`, error);
      throw new Error(`Failed to fetch table: ${error.message}`);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.client.query('SELECT 1');
      return true;
    } catch (error) {
      console.error('Database connection test failed:', error);
      return false;
    }
  }
}
