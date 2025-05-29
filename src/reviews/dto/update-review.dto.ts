import {
  IsOptional,
  IsNumber,
  IsString,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateReviewDto {
  @ApiProperty({
    description: 'Rating from 1 to 5',
    example: 4,
    minimum: 1,
    maximum: 5,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  rating?: number;

  @ApiProperty({
    description: 'Review comment',
    example: 'Updated review comment',
    required: false,
  })
  @IsOptional()
  @IsString()
  comment?: string;

  @ApiProperty({
    description: 'Whether to display the review publicly',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  display?: boolean;

  @ApiProperty({
    description: 'Product ID',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  product_id?: number;

  @ApiProperty({
    description: 'Customer ID',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  customer_id?: number;
}
