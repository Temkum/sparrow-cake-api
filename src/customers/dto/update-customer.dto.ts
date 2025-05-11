import { PartialType } from '@nestjs/mapped-types';
import { CreateCustomerDto } from './create-customer.dto';
import { IsOptional } from 'class-validator';

export class UpdateCustomerDto extends PartialType(CreateCustomerDto) {
  @IsOptional()
  isImageDeleted?: boolean | string;

  @IsOptional()
  image_url?: string;

  // Override the email validation from CreateCustomerDto to make it truly optional
  @IsOptional()
  email?: string;

  @IsOptional()
  name?: string;

  @IsOptional()
  phone?: string;

  @IsOptional()
  address?: string;

  @IsOptional()
  state?: string;

  @IsOptional()
  country?: string;

  @IsOptional()
  postal_code?: string;

  @IsOptional()
  city?: string;

  @IsOptional()
  occupation?: string;
}
