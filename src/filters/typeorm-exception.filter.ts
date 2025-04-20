import { Catch, ArgumentsHost, HttpStatus } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';

@Catch(QueryFailedError)
export class TypeORMExceptionFilter extends BaseExceptionFilter {
  catch(
    exception: QueryFailedError & {
      driverError: { code?: string; detail?: string };
    },
    host: ArgumentsHost,
  ) {
    const response = host.switchToHttp().getResponse();

    // Handle unique constraint violations
    if (exception.driverError?.code === '23505') {
      const detail = exception.driverError?.detail;
      let message = 'Database error occurred';

      if (detail.includes('slug')) {
        message = 'This slug is already in use. Please choose a different one.';
      } else if (detail.includes('email')) {
        message = 'This email is already registered.';
      }

      response.status(HttpStatus.CONFLICT).json({
        statusCode: HttpStatus.CONFLICT,
        message,
        error: 'Conflict',
      });
    } else {
      // For other TypeORM errors
      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'A database error occurred',
        error: 'Internal Server Error',
      });
    }
  }
}
