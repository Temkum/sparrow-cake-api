import { ApiProperty } from '@nestjs/swagger';
import { Category } from '../entities/category.entity';

export class PaginatedCategoriesResult {
  @ApiProperty({ type: [Category] })
  data: Category[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}
