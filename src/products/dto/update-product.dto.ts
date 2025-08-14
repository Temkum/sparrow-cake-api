import { PartialType } from '@nestjs/mapped-types';
import { CreateProductDto } from './create-product.dto';

import {
  IsString,
  IsBoolean,
  IsNumber,
  IsArray,
  IsDateString,
} from 'class-validator';

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @IsString()
  name: string;

  @IsString()
  description: string;

  @IsBoolean()
  is_active: boolean;

  @IsDateString()
  available_from: Date | null;

  @IsDateString()
  available_to: Date | null;

  @IsArray()
  @IsNumber({}, { each: true })
  categories: number[];

  @IsArray()
  images_urls: string[];

  @IsNumber()
  price: number;

  @IsNumber()
  discount: number;

  @IsNumber()
  cost_per_unit: number;
}
