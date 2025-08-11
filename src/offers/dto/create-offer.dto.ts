import {
  IsEnum,
  IsNumber,
  IsDateString,
  IsBoolean,
  IsInt,
  IsString,
} from 'class-validator';

export class CreateOfferDto {
  @IsString()
  name: string;

  @IsEnum(['percentage', 'fixed'])
  discount_type: 'percentage' | 'fixed';

  @IsNumber()
  discount_value: number;

  @IsDateString()
  start_time: string | Date | boolean;

  @IsDateString()
  end_time: string | Date | boolean;

  @IsBoolean()
  is_active: boolean;

  @IsInt()
  product_id: number;
}
