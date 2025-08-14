import { Type } from 'class-transformer';
import {
  IsString,
  IsBoolean,
  IsNumber,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsDate,
} from 'class-validator';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  slug: string;

  @IsString()
  description: string;

  @IsNumber()
  @Type(() => Number)
  quantity: number;

  @IsBoolean()
  @Type(() => Boolean)
  is_active: boolean;

  @IsDate()
  @Type(() => Date)
  available_from: Date;

  @IsDate()
  @Type(() => Date)
  @IsOptional()
  available_to?: Date | null;

  @IsArray()
  @IsNumber({}, { each: true })
  @Type(() => Number)
  categories: number[];

  @IsNumber()
  price: number;

  @IsNumber()
  discount: number;

  @IsNumber()
  cost_per_unit: number;
}
