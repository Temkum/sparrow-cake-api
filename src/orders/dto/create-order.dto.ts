import {
  IsString,
  IsEnum,
  IsNumber,
  IsArray,
  ValidateNested,
  Min,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderStatus } from '../entities/order.entity';

class OrderItemDto {
  @IsNumber()
  @Type(() => Number)
  product_id: number;

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  quantity: number;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  unit_price: number;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  total?: number;
}

export class CreateOrderDto {
  @IsString()
  order_number: string;

  @IsNumber()
  @Type(() => Number)
  customer_id: number;

  @IsEnum(OrderStatus)
  status: OrderStatus;

  @IsString()
  currency: string;

  @IsString()
  country: string;

  @IsString()
  address: string;

  @IsString()
  city: string;

  @IsString()
  state: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  shipping_cost: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}
