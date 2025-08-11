import {
  IsEnum,
  IsNumber,
  IsDateString,
  IsBoolean,
  IsInt,
  IsString,
  IsOptional,
} from 'class-validator';
import { DiscountType } from '../entities/offer.entity';

export class CreateOfferDto {
  @IsString()
  name: string;

  @IsEnum(DiscountType)
  discount_type: DiscountType; // Changed to match entity field name

  @IsNumber()
  discount_value: number;

  @IsDateString()
  start_time: string | Date; // Removed boolean type

  @IsDateString()
  end_time: string | Date; // Removed boolean type

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsInt()
  product_id: number; // Changed to match entity field name
}
