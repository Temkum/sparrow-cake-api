import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsNumber,
  IsArray,
  IsIn,
} from 'class-validator';
import { OrderStatus } from '../entities/order.entity';
import { Transform, Type } from 'class-transformer';

export class ExportOrdersDto {
  @ApiProperty({ required: false, description: 'Page number for pagination' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number;

  @ApiProperty({ required: false, description: 'Number of items per page' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  limit?: number;

  @ApiProperty({
    required: false,
    description: 'Search term for filtering orders',
  })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiProperty({ required: false, description: 'Field to sort by' })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiProperty({
    required: false,
    enum: ['ASC', 'DESC'],
    description: 'Sort direction',
  })
  @IsOptional()
  @IsEnum(['ASC', 'DESC'], {
    message: 'Sort direction must be either ASC or DESC',
  })
  @Transform(({ value }) => value?.toUpperCase())
  sortDirection?: 'ASC' | 'DESC';

  @ApiProperty({
    required: false,
    enum: OrderStatus,
    description: 'Filter by order status',
  })
  @IsOptional()
  @IsEnum(OrderStatus, { message: 'Invalid order status' })
  status?: OrderStatus;

  @ApiProperty({
    required: false,
    enum: ['csv', 'excel', 'pdf'],
    description: 'Export format',
  })
  @IsIn(['csv', 'excel', 'pdf'], {
    message: 'Format must be either csv, excel, or pdf',
  })
  format: 'csv' | 'excel' | 'pdf';

  @ApiProperty({ required: false, description: 'Specific order IDs to export' })
  @IsOptional()
  @IsArray()
  @Type(() => Number)
  ids?: number[];
}
