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

  @IsEnum(DiscountType, { message: 'Please select a discount type' })
  discount_type: DiscountType; // Changed to match entity field name

  @IsNumber({}, { message: 'Please enter a valid discount value' })
  discount_value: number;

  @IsDateString({}, { message: 'Please enter a valid start time' })
  start_time: string | Date; // Removed boolean type

  @IsDateString({}, { message: 'Please enter a valid end time' })
  end_time: string | Date; // Removed boolean type

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsInt({ message: 'Please select a product' })
  product_id: number; // Changed to match entity field name
}
