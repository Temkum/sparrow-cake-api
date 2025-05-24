import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import { OrderStatus } from '../entities/order.entity';
import { Customer } from 'src/customers/entities/customer.entity';

@Exclude()
export class OrderResponseDto {
  @Expose()
  @ApiProperty()
  id: number;

  @Expose()
  @ApiProperty()
  order_number: string;

  @Expose()
  @ApiProperty({ enum: OrderStatus })
  status: OrderStatus;

  @Expose()
  @ApiProperty()
  currency: string;

  @Expose()
  @ApiProperty()
  shipping_cost: number;

  @Expose()
  @ApiProperty()
  @Type(() => Customer)
  customer: Customer;

  @Expose()
  @ApiProperty()
  items: any[];

  @Expose()
  @ApiProperty()
  created_at: Date;

  @Expose()
  @ApiProperty()
  updated_at: Date;

  constructor(partial: Partial<OrderResponseDto>) {
    Object.assign(this, partial);
  }
}
