import { PartialType } from '@nestjs/mapped-types';
import { Review } from '../entities/review.entity';
import {
  IsNumber,
  IsString,
  IsNotEmpty,
  IsBoolean,
  IsOptional,
} from 'class-validator';

export class CreateReviewDto extends PartialType(Review) {
  @IsNumber()
  @IsNotEmpty()
  rating: number;

  @IsString()
  @IsNotEmpty()
  comment: string;

  @IsNumber()
  @IsNotEmpty()
  product_id: number;

  @IsNumber()
  @IsNotEmpty()
  customer_id: number;

  @IsBoolean()
  @IsOptional()
  display?: boolean;
}
