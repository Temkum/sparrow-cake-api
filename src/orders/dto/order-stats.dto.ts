import { ApiProperty } from '@nestjs/swagger';

export class TopProductDto {
  @ApiProperty()
  productId: number;

  @ApiProperty()
  productName: string;

  @ApiProperty()
  totalSales: number;

  @ApiProperty()
  totalQuantity: number;
}

export class TopCustomerDto {
  @ApiProperty()
  customerId: number;

  @ApiProperty()
  customerName: string;

  @ApiProperty()
  totalSpent: number;

  @ApiProperty()
  totalOrders: number;
}

export class OrderStatsDto {
  @ApiProperty()
  totalOrders: number;

  @ApiProperty()
  activeOrders: number;

  @ApiProperty()
  newOrders: number;

  @ApiProperty()
  completedOrders: number;

  @ApiProperty()
  totalRevenue: number;

  @ApiProperty()
  averageOrderValue: number;

  @ApiProperty({ type: [Number] })
  weeklyOrders: number[];

  @ApiProperty({ type: [Number] })
  monthlyOrders: number[];

  @ApiProperty({ type: [Number] })
  yearlyOrders: number[];

  @ApiProperty({ type: [TopProductDto] })
  topProducts: TopProductDto[];

  @ApiProperty({ type: [TopCustomerDto] })
  topCustomers: TopCustomerDto[];
}
