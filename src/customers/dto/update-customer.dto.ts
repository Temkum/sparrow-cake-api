import { PartialType } from '@nestjs/mapped-types';
import { CreateCustomerDto } from './create-customer.dto';
import { IsOptional, IsEmail, ValidateIf } from 'class-validator';
import { Transform } from 'class-transformer';

export class UpdateCustomerDto extends PartialType(CreateCustomerDto) {
  @IsOptional()
  isImageDeleted?: boolean | string;

  @IsOptional()
  image_url?: string;

  // Override the email validation from CreateCustomerDto to make it truly optional
  @IsOptional()
  // Only validate email if it's not empty
  @ValidateIf(
    (o) => o.email !== '' && o.email !== null && o.email !== undefined,
  )
  @IsEmail(undefined, {
    message: 'If provided, email must be a valid email address',
  })
  @Transform(({ value }) => (value === '' ? null : value))
  email?: string | null;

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
