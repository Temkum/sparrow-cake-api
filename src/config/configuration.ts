export default () => ({
  port: process.env.DB_PORT || 3000,
  database: {
    type: 'postgres',
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 5433,
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    synchronize: true,
  },
  jwtSecret: process.env.JWT_SECRET,
});
