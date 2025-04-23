import { Type } from 'class-transformer';
import {
  IsString,
  IsBoolean,
  IsNumber,
  IsArray,
  IsNotEmpty,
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
  isActive: boolean;

  @IsDate()
  @Type(() => Date)
  availability: Date;

  @IsArray()
  @IsNumber({}, { each: true })
  @Type(() => Number)
  categories: number[];

  @IsNumber()
  price: number;

  @IsNumber()
  discount: number;

  @IsNumber()
  costPerUnit: number;
}
