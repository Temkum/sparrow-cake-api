import { DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Product } from '../products/entities/product.entity';
import { Review } from '../reviews/entities/review.entity';
import { Category } from '../categories/entities/category.entity';
import { Role } from '../roles/entities/role.entity';

export const PostgresDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT as string) || 5432,
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres@24',
  database: process.env.DB_NAME || 'sparrow_cakes',
  entities: [User, Product, Review, Category, Role],
  migrations: [process.env.MIGRATIONS_DIR || 'src/database/migrations/*.ts'],
  synchronize: process.env.SYNCHRONIZE === 'true' || false,
});
