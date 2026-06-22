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

## DATABASES TO CREATE
       Name        |  Owner   | Encoding | Locale Provider |   Collate   |    Ctype    | ICU Locale | ICU Rules |   Access privileges   
-------------------+----------+----------+-----------------+-------------+-------------+------------+-----------+-----------------------
 annotation_engine | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 crm_db            | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 crm_test          | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 crowdfunding      | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 feedbackengine    | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | =Tc/postgres         +
                   |          |          |                 |             |             |            |           | postgres=CTc/postgres
 igaming           | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 my_db             | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 oasis_resort      | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 pern_todo         | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 postgres          | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 screen_ai_test    | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 screenai_dev      | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 screenshot_db     | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 shopman_pos       | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 sparrow_cakes     | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 template0         | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | =c/postgres          +
                   |          |          |                 |             |             |            |           | postgres=CTc/postgres
 template1         | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | =c/postgres          +
                   |          |          |                 |             |             |            |           | postgres=CTc/postgres
 testdb            | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
 yelp_clone        | postgres | UTF8     | libc            | en_US.UTF-8 | en_US.UTF-8 |            |           | 
(19 rows)

