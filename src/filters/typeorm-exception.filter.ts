import { Catch, ArgumentsHost, HttpStatus, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { QueryFailedError, EntityNotFoundError } from 'typeorm';

@Catch(QueryFailedError, EntityNotFoundError)
export class TypeORMExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(TypeORMExceptionFilter.name);

  catch(
    exception: QueryFailedError & {
      driverError: {
        code?: string;
        detail?: string;
        hint?: string;
        parameters?: any;
      };
    },
    host: ArgumentsHost,
  ) {
    const response = host.switchToHttp().getResponse();
    const request = host.switchToHttp().getRequest();

    // Log detailed error information
    this.logger.error(`Database error at ${request.url}: ${exception.message}`);
    if (exception.driverError) {
      this.logger.error(
        `Driver error: ${JSON.stringify(exception.driverError)}`,
      );
    }

    // Handle unique constraint violations
    if (exception.driverError?.code === '23505') {
      const detail = exception.driverError?.detail || '';
      let message = 'A record with this information already exists';

      if (detail.includes('slug')) {
        message = 'This slug is already in use. Please choose a different one.';
      } else if (detail.includes('email')) {
        message = 'This email is already registered.';
      } else if (detail.includes('name')) {
        message = 'This name is already in use. Please choose a different one.';
      }

      response.status(HttpStatus.CONFLICT).json({
        statusCode: HttpStatus.CONFLICT,
        message,
        error: 'Conflict',
      });
    } else if (exception.driverError?.code === '23503') {
      // Foreign key constraint violations
      response.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'This operation references a record that does not exist',
        error: 'Bad Request',
      });
    } else if (exception instanceof EntityNotFoundError) {
      // Entity not found errors
      response.status(HttpStatus.NOT_FOUND).json({
        statusCode: HttpStatus.NOT_FOUND,
        message: 'The requested resource was not found',
        error: 'Not Found',
      });
    } else {
      // For other TypeORM errors
      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'A database error occurred',
        error: 'Internal Server Error',
        detail:
          process.env.NODE_ENV === 'development'
            ? exception.message
            : undefined,
      });
    }
  }
}
