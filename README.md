<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://coveralls.io/github/nestjs/nest?branch=master" target="_blank"><img src="https://coveralls.io/repos/github/nestjs/nest/badge.svg?branch=master#9" alt="Coverage" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project Setup

You can run this project either directly on your machine or using Docker.

### Local Setup

```bash
$ pnpm install
```

### Docker Setup

The project includes Docker configurations for both development and production environments.

#### Prerequisites
- Docker
- Docker Compose

#### Development with Docker

1. Start the development environment:
```bash
docker compose up
```
This will:
- Start the NestJS application in watch mode
- Create a PostgreSQL database with the correct credentials
- Mount your local code for hot-reloading
- Expose the API on port 3000

2. Stop the development environment:
```bash
docker compose down
```

3. To remove all data (including database):
```bash
docker compose down -v
```

#### Production with Docker

1. Build the production image:
```bash
docker build --target production -t sparrow-cakes-api .
```

2. Run the production container:
```bash
docker run -p 3000:3000 -e DATABASE_URL=your_db_url sparrow-cakes-api
```

### Environment Management

The application uses different environment configurations:

- Development: Uses local PostgreSQL with credentials from .env
- Production: Uses environment variables set in deployment platform

## Development Guidelines
Please refer to our [NestJS Guidelines](./nestjs-guidelines.md) when working on this project.

## Running Without Docker

```bash
# development mode
$ pnpm run start:dev

# debug mode
$ pnpm run start:debug

# production mode
$ pnpm run start:prod
```

## Deployment

The application can be deployed in multiple ways:

### 1. Render.com (Recommended)

The project includes a `render.yaml` configuration file for easy deployment to Render.com:
- Automatically builds and deploys from your GitHub repository
- Sets up environment variables
- Handles SSL certificates
- Provides automatic scaling

### 2. Docker Deployment

For custom hosting platforms that support Docker:

1. Build the production image:
```bash
docker build --target production -t sparrow-cakes-api .
```

2. Push to your container registry:
```bash
docker tag sparrow-cakes-api your-registry/sparrow-cakes-api
docker push your-registry/sparrow-cakes-api
```

3. On your server, pull and run the container:
```bash
docker run -d \
  -p 3000:3000 \
  -e DATABASE_URL=your_db_url \
  -e NODE_ENV=production \
  your-registry/sparrow-cakes-api
```

### Environment Variables

Make sure to set these environment variables in production:
- `DATABASE_URL`: Your PostgreSQL connection string
- `NODE_ENV`: Set to 'production'

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
