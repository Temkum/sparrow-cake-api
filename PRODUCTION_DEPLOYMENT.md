# Production Deployment Guide for Sparrow Cakes Server

This guide outlines the steps to deploy the Sparrow Cakes Server application to a production environment using Neon Postgres.

## Prerequisites

- Node.js (v16+)
- npm or pnpm
- Access to your Neon Postgres database
- A production server (e.g., AWS, DigitalOcean, Heroku, Render, etc.)

## Configuration

### 1. Environment Variables

The application uses `.env.production` for production environment variables. Make sure this file is properly configured with your production settings:

- `DATABASE_URL`: Your Neon Postgres connection string
- `NODE_ENV`: Set to "production"
- `JWT_SECRET`: Your JWT secret key for authentication
- Other service credentials (Cloudinary, Supabase, etc.)

### 2. Database Connection

The application is configured to use the Neon Postgres connection string from the `DATABASE_URL` environment variable. SSL is enabled for production environments.

## Deployment Steps

### 1. Clone the Repository

```bash
git clone https://your-repository-url.git
cd sparrow-cakes-server
git checkout production-deployment
```

### 2. Install Dependencies

```bash
npm install
# or if using pnpm
pnpm install
```

### 3. Build the Application

```bash
npm run build
```

### 4. Run Migrations

```bash
npm run migration:run:prod
```

### 5. Start the Application

```bash
npm run start:prod
```

Alternatively, you can use the combined deployment script:

```bash
npm run deploy:prod
```

## Deployment to Hosting Platforms

### Render

1. Connect your GitHub repository
2. Create a new Web Service
3. Use the following settings:
   - Build Command: `npm install && npm run build`
   - Start Command: `npm run start:prod`
   - Environment Variables: Add all variables from `.env.production`

### DigitalOcean App Platform

1. Connect your GitHub repository
2. Create a new App
3. Use the following settings:
   - Build Command: `npm install && npm run build`
   - Run Command: `npm run start:prod`
   - Environment Variables: Add all variables from `.env.production`

### AWS Elastic Beanstalk

1. Create a new application
2. Create a new environment
3. Upload your application bundle
4. Configure environment variables
5. Deploy the application

## Monitoring and Maintenance

### Logs

Check application logs for any errors or issues:

```bash
# If deployed to a Linux server
journalctl -u your-service-name
```

### Database Maintenance

Neon Postgres handles most database maintenance tasks automatically. However, you should:

1. Regularly back up your database
2. Monitor database performance
3. Scale resources as needed

## Troubleshooting

### Connection Issues

If you experience connection issues with Neon Postgres:

1. Verify your `DATABASE_URL` is correct
2. Ensure SSL settings are properly configured
3. Check if your IP is allowed in Neon's connection settings

### Migration Errors

If migrations fail:

1. Run migrations manually: `npm run migration:run:prod`
2. Check migration logs for specific errors
3. Verify database user permissions

## Security Considerations

1. Never commit `.env.production` to version control
2. Regularly rotate API keys and secrets
3. Use strong, unique passwords for database access
4. Enable SSL for database connections
5. Implement rate limiting for API endpoints

## Scaling

As your application grows:

1. Consider using a load balancer
2. Implement caching strategies
3. Optimize database queries
4. Use connection pooling for database connections
