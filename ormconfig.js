module.exports = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres@24',
  database: process.env.DB_NAME || 'sparrow_cakes',
  entities: [process.env.ENTITIES_DIR || 'dist/**/*.entity.js'],
  migrations: [process.env.MIGRATIONS_DIR || 'src/database/migrations/*.js'],
  cli: {
    migrationsDir: process.env.CLI_MIGRATIONS_DIR || 'src/database/migrations',
  },
  synchronize: process.env.SYNCHRONIZE === 'true' || false,
};
