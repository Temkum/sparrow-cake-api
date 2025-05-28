import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsArray, IsIn } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { OrderStatus } from '../entities/order.entity';

export class ExportOrderFilterDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiProperty({ required: false, enum: ['ASC', 'DESC'] })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortDirection?: 'ASC' | 'DESC';

  @ApiProperty({ required: false, enum: OrderStatus })
  @IsOptional()
  @Transform(({ value }) => {
    if (!value || value === 'all') return undefined;
    return value;
  })
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiProperty({ required: false, type: [Number] })
  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @Transform(({ value }) => {
    if (!value) return undefined;
    if (typeof value === 'string') {
      return value.split(',').map(Number);
    }
    if (Array.isArray(value)) {
      return value.map(Number);
    }
    return undefined;
  })
  selectedIds?: number[];
}

export class ExportOrdersDto {
  @ApiProperty({ enum: ['csv', 'xlsx', 'pdf'] })
  @IsIn(['csv', 'xlsx', 'pdf'])
  format: 'csv' | 'xlsx' | 'pdf';

  @ApiProperty({ type: ExportOrderFilterDto })
  @Type(() => ExportOrderFilterDto)
  filter: ExportOrderFilterDto;
}
