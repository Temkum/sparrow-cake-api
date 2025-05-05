# Senior-Level NestJS Guidelines

## Project Structure

- Follow feature-based modular architecture
- Keep related components (controllers, services, DTOs) in feature modules
- Use separate folders for shared utilities and common components
- Maintain consistent naming conventions across modules

## Module Organization

- Implement proper dependency injection patterns
- Export only necessary providers and controllers
- Use dynamic module imports for optional features
- Keep module files focused and clean

## Service Layer

- Implement repository pattern for data access
- Use proper error handling with custom exceptions
- Implement caching strategies where appropriate
- Follow SOLID principles in service design

## Controller Layer

- Keep controllers thin and focused
- Use proper HTTP status codes
- Implement request validation with DTOs
- Use proper response formatting

## Data Transfer Objects (DTOs)

- Use class-validator for input validation
- Implement proper type safety
- Keep DTOs focused and specific
- Use proper naming conventions

## Error Handling

- Implement global exception filters
- Use proper HTTP status codes
- Provide meaningful error messages
- Log errors appropriately

## Testing

- Write unit tests for services
- Implement integration tests for modules
- Use proper mocking strategies
- Maintain high test coverage

## Security

- Implement proper authentication
- Use role-based access control
- Validate all inputs
- Implement rate limiting

## Performance

- Use proper caching strategies
- Implement connection pooling
- Optimize database queries
- Use proper indexing

## Documentation

- Use proper JSDoc comments
- Document API endpoints
- Document complex logic
- Maintain changelog

## Code Quality

- Follow TypeScript best practices
- Use proper linting rules
- Implement code formatting
- Use proper commit messages

## API Design

- Follow REST principles
- Use proper endpoint naming
- Implement proper request/response formats
- Use API versioning

## Database

- Use proper entity relationships
- Implement migrations
- Use proper indexing
- Implement connection pooling

## Logging

- Implement proper logging levels
- Log important events
- Use proper log formatting
- Implement log rotation

## Environment

- Use environment variables
- Implement proper config management
- Use separate configs for different environments
- Implement secrets management

## CI/CD

- Implement proper build pipeline
- Run tests automatically
- Implement code quality checks
- Use proper deployment strategies

## Code Examples

### Module Structure
```typescript
@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity]),
    ConfigModule,
    CacheModule,
  ],
  controllers: [UsersController],
  providers: [UsersService, UserRepository],
  exports: [UsersService],
})
export class UsersModule {}
```

### Service Implementation
```typescript
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly cacheManager: CacheManager,
  ) {}

  async createUser(dto: CreateUserDto): Promise<UserEntity> {
    const user = this.userRepository.create(dto);
    return await this.userRepository.save(user);
  }

  async getUser(id: string): Promise<UserEntity> {
    const cachedUser = await this.cacheManager.get<UserEntity>(`user:${id}`);
    if (cachedUser) return cachedUser;

    const user = await this.userRepository.findOne(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.cacheManager.set(`user:${id}`, user);
    return user;
  }
}
```

### Controller Implementation
```typescript
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiCreatedResponse({ type: UserEntity })
  async createUser(@Body() createUserDto: CreateUserDto): Promise<UserEntity> {
    return await this.usersService.createUser(createUserDto);
  }

  @Get(':id')
  @ApiOkResponse({ type: UserEntity })
  @ApiNotFoundResponse()
  async getUser(@Param('id') id: string): Promise<UserEntity> {
    return await this.usersService.getUser(id);
  }
}
```

### DTO Implementation
```typescript
export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  readonly name: string;

  @IsEmail()
  @IsNotEmpty()
  readonly email: string;

  @IsString()
  @IsOptional()
  readonly phoneNumber?: string;
}
```

### Error Handling
```typescript
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    const status = exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: exception instanceof HttpException
        ? exception.getMessage()
        : 'Internal server error',
    };

    response.status(status).json(errorResponse);
  }
}
```