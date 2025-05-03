# Senior-Level NestJS Guidelines

## Project Structure

- Follow feature-based modular architecture where each feature has its own dedicated module
- Group related components (controllers, services, DTOs, entities) in feature modules
- Create separate folders for shared utilities, interfaces, constants, and common components
- Maintain consistent naming conventions: `feature.type.ts` (e.g., `users.service.ts`, `auth.guard.ts`)
- Use barrels (`index.ts`) to simplify imports from complex directory structures

## Module Organization

- Follow dependency injection best practices to maintain loose coupling
- Export only necessary providers and controllers to minimize exposure
- Implement dynamic module configurations using `.forRoot()` and `.forFeature()` patterns
- Use async providers for components requiring initialization
- Keep module files focused with clear responsibility boundaries

## Service Layer

- Implement repository pattern to abstract data access logic
- Create service interfaces to enable easier unit testing and maintainability
- Handle exceptions with custom exception classes and meaningful error messages
- Implement appropriate caching strategies (memory, Redis) based on data volatility
- Follow SOLID principles, especially Single Responsibility and Dependency Inversion

## Controller Layer

- Keep controllers thin with route definitions and minimal business logic
- Use proper HTTP status codes and response headers
- Implement comprehensive request validation with DTOs and validation pipes
- Structure response objects consistently across the application
- Use appropriate decorators for request data extraction (`@Body()`, `@Param()`, `@Query()`)

## Data Transfer Objects (DTOs)

- Create separate DTOs for input and output when structures differ
- Use class-validator decorators with meaningful error messages
- Implement transformation pipes where needed (ParseIntPipe, ValidationPipe)
- Apply inheritance for related DTOs to maintain DRY principle
- Define property types explicitly for better TypeScript support

## Error Handling

- Implement a global exception filter with standardized error responses
- Use appropriate HTTP status codes for different error scenarios
- Provide user-friendly error messages while logging detailed errors internally
- Create domain-specific exception classes extending NestJS HttpException
- Include request identifiers in error responses for easier troubleshooting

## Testing

- Write unit tests for all services with proper mocking of dependencies
- Implement integration tests for API endpoints using TestingModule
- Create end-to-end tests for critical user flows
- Use factory patterns to generate test data
- Aim for at least 80% test coverage for business logic

## Security

- Implement JWT or OAuth2 authentication with proper token validation
- Use role-based access control with custom guards and metadata
- Validate and sanitize all input data to prevent injection attacks
- Implement request rate limiting by user/IP
- Set proper security headers (CORS, CSP, etc.)

## Performance

- Configure tiered caching strategy (memory for hot data, Redis for distributed caching)
- Implement database query optimization with proper indexes
- Use TypeORM QueryBuilder for complex queries instead of ORM methods
- Implement database connection pooling with appropriate sizing
- Consider pagination and limiting result sets for large data requests

## Documentation

- Use JSDoc comments for all public methods and complex functions
- Document API endpoints with Swagger/OpenAPI annotations
- Maintain a comprehensive README with setup and development guidelines
- Include examples for common usage patterns
- Document database schema and relationships

## Code Quality

- Enforce strict TypeScript configuration
- Use ESLint with appropriate ruleset for consistent code style
- Implement Prettier for automatic code formatting
- Use SonarQube or similar tools for code quality analysis
- Perform regular dependency audits and updates

## API Design

- Follow REST principles with appropriate resource naming
- Use resource nesting appropriately (e.g., `/users/{id}/orders`)
- Implement API versioning through URL or headers
- Use query parameters for filtering, sorting, and pagination
- Provide comprehensive API documentation

## Database

- Define clear entity relationships with appropriate cascade options
- Implement database migrations for all schema changes
- Create indexes for frequently queried fields
- Use transactions for operations affecting multiple records
- Implement soft deletion where appropriate

## Logging

- Configure structured logging with Winston or Pino
- Define appropriate log levels (DEBUG, INFO, WARN, ERROR)
- Log request/response details for debugging
- Include correlation IDs for request tracing
- Implement log rotation and archiving

## Environment Configuration

- Use environment variables with validation (via class-validator)
- Create separate configuration files for different environments
- Use environment-specific configuration validation
- Store secrets in environment variables or secure vaults
- Use feature flags for phased rollouts

## CI/CD

- Implement automated tests in the CI pipeline
- Use Docker for consistent development and deployment environments
- Configure linting and code quality checks in the pipeline
- Implement database migration in the deployment process
- Use environment-specific deployment configurations

## Code Examples

### Module Structure
```typescript
@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity]),
    CacheModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        ttl: configService.get('CACHE_TTL'),
        max: configService.get('CACHE_MAX_ITEMS'),
      }),
      inject: [ConfigService],
    }),
    EventEmitterModule.forRoot(),
  ],
  controllers: [UsersController],
  providers: [
    UsersService,
    UserRepository,
    UserEventHandlers,
    {
      provide: APP_INTERCEPTOR,
      useClass: CacheInterceptor,
    },
  ],
  exports: [UsersService],
})
export class UsersModule {}
```

### Service Implementation
```typescript
@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly cacheManager: Cache,
    private readonly eventEmitter: EventEmitter2,
    private readonly configService: ConfigService,
  ) {}

  async createUser(dto: CreateUserDto): Promise<UserEntity> {
    try {
      // Check if email already exists
      const existingUser = await this.userRepository.findOne({
        where: { email: dto.email },
      });
      
      if (existingUser) {
        throw new ConflictException(`User with email ${dto.email} already exists`);
      }
      
      const user = this.userRepository.create(dto);
      const savedUser = await this.userRepository.save(user);
      
      // Emit user created event
      this.eventEmitter.emit('user.created', savedUser);
      
      return savedUser;
    } catch (error) {
      this.logger.error(`Failed to create user: ${error.message}`, error.stack);
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to create user');
    }
  }

  async getUser(id: string): Promise<UserEntity> {
    try {
      const cacheKey = `user:${id}`;
      const cachedUser = await this.cacheManager.get<UserEntity>(cacheKey);
      
      if (cachedUser) {
        this.logger.debug(`Cache hit for user ${id}`);
        return cachedUser;
      }

      const user = await this.userRepository.findOne({
        where: { id },
        relations: ['profile', 'roles'],
      });
      
      if (!user) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      const cacheTtl = this.configService.get('USER_CACHE_TTL', 300);
      await this.cacheManager.set(cacheKey, user, cacheTtl);
      
      return user;
    } catch (error) {
      this.logger.error(`Failed to get user ${id}: ${error.message}`, error.stack);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to retrieve user');
    }
  }
  
  async updateUser(id: string, dto: UpdateUserDto): Promise<UserEntity> {
    const user = await this.getUser(id);
    
    // Apply updates
    Object.assign(user, dto);
    
    try {
      const updatedUser = await this.userRepository.save(user);
      
      // Invalidate cache
      await this.cacheManager.del(`user:${id}`);
      
      // Emit event
      this.eventEmitter.emit('user.updated', updatedUser);
      
      return updatedUser;
    } catch (error) {
      this.logger.error(`Failed to update user ${id}: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to update user');
    }
  }
  
  async deleteUser(id: string): Promise<void> {
    const user = await this.getUser(id);
    
    try {
      await this.userRepository.softRemove(user);
      
      // Invalidate cache
      await this.cacheManager.del(`user:${id}`);
      
      // Emit event
      this.eventEmitter.emit('user.deleted', { id });
    } catch (error) {
      this.logger.error(`Failed to delete user ${id}: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to delete user');
    }
  }
}
```

### Controller Implementation
```typescript
@Controller('users')
@ApiTags('users')
@UseInterceptors(ClassSerializerInterceptor)
export class UsersController {
  private readonly logger = new Logger(UsersController.name);

  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new user' })
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'User already exists' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async createUser(
    @Body() createUserDto: CreateUserDto,
    @Request() req,
  ): Promise<UserResponseDto> {
    this.logger.log(`Creating new user: ${createUserDto.email}`);
    const user = await this.usersService.createUser(createUserDto);
    return new UserResponseDto(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse({ description: 'User not found' })
  @UseGuards(JwtAuthGuard)
  async getUser(@Param('id') id: string): Promise<UserResponseDto> {
    const user = await this.usersService.getUser(id);
    return new UserResponseDto(user);
  }
  
  @Patch(':id')
  @ApiOperation({ summary: 'Update user' })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse({ description: 'User not found' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'user')
  async updateUser(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @Request() req,
  ): Promise<UserResponseDto> {
    // Only allow users to update their own profile unless admin
    if (req.user.role !== 'admin' && req.user.id !== id) {
      throw new ForbiddenException('You can only update your own profile');
    }
    
    const user = await this.usersService.updateUser(id, updateUserDto);
    return new UserResponseDto(user);
  }
  
  @Delete(':id')
  @ApiOperation({ summary: 'Delete user' })
  @ApiNoContentResponse({ description: 'User successfully deleted' })
  @ApiNotFoundResponse({ description: 'User not found' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async deleteUser(@Param('id') id: string): Promise<void> {
    await this.usersService.deleteUser(id);
  }
  
  @Get()
  @ApiOperation({ summary: 'Get all users with pagination' })
  @ApiOkResponse({ type: PaginatedResponseDto })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async getAllUsers(
    @Query() query: UserQueryDto,
  ): Promise<PaginatedResponseDto<UserResponseDto>> {
    const { users, total } = await this.usersService.findAll(query);
    
    return {
      data: users.map(user => new UserResponseDto(user)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      }
    };
  }
}
```

### DTO Implementation
```typescript
export class CreateUserDto {
  @ApiProperty({
    description: 'User email address',
    example: 'user@example.com',
  })
  @IsEmail({}, { message: 'Please provide a valid email' })
  @IsNotEmpty({ message: 'Email is required' })
  readonly email: string;

  @ApiProperty({
    description: 'User full name',
    example: 'John Doe',
  })
  @IsString({ message: 'Name must be a string' })
  @IsNotEmpty({ message: 'Name is required' })
  @MinLength(2, { message: 'Name must be at least 2 characters long' })
  @MaxLength(100, { message: 'Name cannot exceed 100 characters' })
  readonly name: string;

  @ApiProperty({
    description: 'User password',
    example: 'StrongP@ssw0rd',
    minLength: 8,
  })
  @IsString({ message: 'Password must be a string' })
  @IsNotEmpty({ message: 'Password is required' })
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    {
      message: 'Password must contain at least one uppercase letter, one lowercase letter, one number and one special character',
    }
  )
  readonly password: string;

  @ApiProperty({
    description: 'User phone number',
    example: '+1234567890',
    required: false,
  })
  @IsOptional()
  @IsPhoneNumber(null, { message: 'Please provide a valid phone number' })
  readonly phoneNumber?: string;
  
  @ApiProperty({
    description: 'User role',
    enum: ['user', 'admin'],
    default: 'user',
    required: false,
  })
  @IsOptional()
  @IsEnum(['user', 'admin'], { message: 'Role must be either user or admin' })
  readonly role?: string = 'user';
}

export class UpdateUserDto {
  @ApiProperty({
    description: 'User full name',
    example: 'John Doe',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Name must be a string' })
  @MinLength(2, { message: 'Name must be at least 2 characters long' })
  @MaxLength(100, { message: 'Name cannot exceed 100 characters' })
  readonly name?: string;

  @ApiProperty({
    description: 'User phone number',
    example: '+1234567890',
    required: false,
  })
  @IsOptional()
  @IsPhoneNumber(null, { message: 'Please provide a valid phone number' })
  readonly phoneNumber?: string;
}

export class UserResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ required: false })
  phoneNumber?: string;

  @ApiProperty()
  role: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @Exclude()
  password: string;

  constructor(partial: Partial<UserResponseDto>) {
    Object.assign(this, partial);
  }
}

export class UserQueryDto {
  @ApiProperty({
    description: 'Page number',
    default: 1,
    required: false,
  })
  @IsOptional()
  @IsInt({ message: 'Page must be an integer' })
  @Min(1, { message: 'Page must be at least 1' })
  @Type(() => Number)
  readonly page: number = 1;

  @ApiProperty({
    description: 'Number of records per page',
    default: 10,
    required: false,
  })
  @IsOptional()
  @IsInt({ message: 'Limit must be an integer' })
  @Min(1, { message: 'Limit must be at least 1' })
  @Max(100, { message: 'Limit cannot exceed 100' })
  @Type(() => Number)
  readonly limit: number = 10;
  
  @ApiProperty({
    description: 'Sort field',
    required: false,
    enum: ['createdAt', 'name', 'email'],
  })
  @IsOptional()
  @IsEnum(['createdAt', 'name', 'email'], { message: 'Invalid sort field' })
  readonly sortBy?: string;
  
  @ApiProperty({
    description: 'Sort direction',
    required: false,
    enum: ['ASC', 'DESC'],
  })
  @IsOptional()
  @IsEnum(['ASC', 'DESC'], { message: 'Sort direction must be ASC or DESC' })
  readonly sortDirection?: 'ASC' | 'DESC' = 'DESC';
  
  @ApiProperty({
    description: 'Search term for name or email',
    required: false,
  })
  @IsOptional()
  @IsString()
  readonly search?: string;
}

export class PaginatedResponseDto<T> {
  @ApiProperty({ isArray: true })
  data: T[];

  @ApiProperty()
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
```

### Error Handling
```typescript
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = request.headers['x-request-id'] || uuid();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let error = 'Internal Server Error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse() as any;
      
      // Handle validation errors specially
      if (status === HttpStatus.BAD_REQUEST && Array.isArray(exceptionResponse.message)) {
        message = exceptionResponse.message[0];
        error = 'Validation Error';
      } else {
        message = exceptionResponse.message || exception.message;
        error = exceptionResponse.error || exception.name;
      }
    } else if (exception instanceof QueryFailedError) {
      // Handle database errors
      status = HttpStatus.BAD_REQUEST;
      
      // Check for unique constraint violations
      if (exception.message.includes('duplicate key')) {
        status = HttpStatus.CONFLICT;
        message = 'A record with this information already exists';
        error = 'Conflict';
      } else {
        message = 'Database error occurred';
        error = 'Database Error';
      }
    } else if (exception instanceof Error) {
      message = exception.message;
      error = exception.name;
    }

    // Log the error with details (but avoid logging sensitive information)
    this.logger.error(
      `Exception ${status} ${error}: ${message}`,
      exception instanceof Error ? exception.stack : undefined,
      `[${requestId}] ${request.method} ${request.url}`,
    );

    // Send response to client
    response.status(status).json({
      statusCode: status,
      message,
      error,
      timestamp: new Date().toISOString(),
      path: request.url,
      requestId,
    });
  }
}

// Custom exceptions
export class EntityNotFoundException extends NotFoundException {
  constructor(entityName: string, id?: string | number) {
    super(`${entityName}${id ? ` with ID ${id}` : ''} not found`);
  }
}

export class DuplicateEntityException extends ConflictException {
  constructor(entityName: string, field: string, value: string) {
    super(`${entityName} with ${field} '${value}' already exists`);
  }
}

export class BusinessRuleViolationException extends BadRequestException {
  constructor(message: string) {
    super(message);
  }
}
```

### Configuration
```typescript
// config/configuration.ts
export default () => ({
  port: parseInt(process.env.PORT, 10) || 3000,
  database: {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
  redis: {
    host: process.env.REDIS_HOST,
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD,
  },
  cache: {
    ttl: parseInt(process.env.CACHE_TTL, 10) || 300,
    max: parseInt(process.env.CACHE_MAX_ITEMS, 10) || 100,
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
  rateLimit: {
    ttl: parseInt(process.env.RATE_LIMIT_TTL, 10) || 60,
    limit: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  },
});

// config/validation.schema.ts
import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),
  
  // Database
  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().default(5432),
  DB_USERNAME: Joi.string().required(),
  DB_PASSWORD: Joi.string().required(),
  DB_DATABASE: Joi.string().required(),
  
  // JWT
  JWT_SECRET: Joi.string().required().min(32),
  JWT_EXPIRES_IN: Joi.string().default('1d'),
  
  // Redis (optional for development)
  REDIS_HOST: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').optional(),
  
  // Cache
  CACHE_TTL: Joi.number().default(300),
  CACHE_MAX_ITEMS: Joi.number().default(100),
  
  // Logging
  LOG_LEVEL: Joi.string()
    .valid('error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly')
    .default('info'),
    
  // Rate limiting
  RATE_LIMIT_TTL: Joi.number().default(60),
  RATE_LIMIT_MAX: Joi.number().default(100),
});
```

### Logging Configuration
```typescript
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';
import 'winston-daily-rotate-file';

export const getLoggerConfig = (configService: ConfigService) => {
  const logLevel = configService.get('logging.level');
  const nodeEnv = configService.get('NODE_ENV');
  
  const transports = [
    // Console logger
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.ms(),
        winston.format.colorize(),
        winston.format.printf(
          ({ timestamp, level, message, context, trace, ms }) => {
            return `${timestamp} [${context}] ${level}: ${message} ${ms}${
              trace ? `\n${trace}` : ''
            }`;
          },
        ),
      ),
    }),
  ];
  
  // Add file logger in production
  if (nodeEnv === 'production') {
    transports.push(
      new winston.transports.DailyRotateFile({
        filename: 'logs/application-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        zippedArchive: true,
        maxSize: '20m',
        maxFiles: '14d',
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.json(),
        ),
      }),
    );
    
    // Separate error log
    transports.push(
      new winston.transports.DailyRotateFile({
        filename: 'logs/error-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        zippedArchive: true,
        maxSize: '20m',
        maxFiles: '14d',
        level: 'error',
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.json(),
        ),
      }),
    );
  }
  
  return WinstonModule.createLogger({
    level: logLevel,
    defaultMeta: { service: 'api' },
    transports,
  });
};
```

### Main Application Setup
```typescript
async function bootstrap() {
  // Create Nest application
  const app = await NestFactory.create(AppModule, {
    logger: getLoggerConfig(app.get(ConfigService)),
  });
  const configService = app.get(ConfigService);
  const logger = app.get(Logger);
  
  // Set global prefix
  app.setGlobalPrefix('api/v1');
  
  // Setup global pipes
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: (errors) => {
        const messages = errors.map(error => {
          return Object.values(error.constraints).join(', ');
        });
        return new BadRequestException(messages);
      },
    }),
  );
  
  // Setup global filters
  app.useGlobalFilters(new GlobalExceptionFilter());
  
  // Setup CORS
  app.enableCors({
    origin: configService.get('CORS_ORIGIN', '*'),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });
  
  // Setup Swagger documentation
  const options = new DocumentBuilder()
    .setTitle('API Documentation')
    .setDescription('API Documentation')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, options);
  SwaggerModule.setup('api/docs', app, document);
  
  // Setup rate limiting
  app.use(
    rateLimit({
      windowMs: configService.get('rateLimit.ttl') * 1000,
      max: configService.get('rateLimit.limit'),
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message: 'Too many requests from this IP, please try again later',
        error: 'Too Many Requests',
      },
    }),
  );
  
  // Setup security headers
  app.use(helmet());
  
  // Request ID middleware
  app.use((req, res, next) => {
    req.headers['x-request-id'] = req.headers['x-request-id'] || uuid();
    next();
  });
  
  // Start the application
  const port = configService.get('port');
  await app.listen(port);
  logger.log(`Application is running on: http://localhost:${port}`);
  logger.log(`Swagger documentation is available at: http://localhost:${port}/api/docs`);
}
bootstrap();
```