import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  HttpCode,
  Query,
  Res,
  HttpStatus,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { Order } from './entities/order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { OrderStatsDto } from './dto/order-stats.dto';
import { DeleteOrdersDto } from './dto/delete-orders.dto';
import { ExportOrdersDto } from './dto/export-orders.dto';
import { Response } from 'express';

@ApiTags('orders')
@Controller('orders')
@UseGuards(AuthGuard('jwt'))
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new order' })
  @ApiResponse({
    status: 201,
    description: 'Order created successfully',
    type: Order,
  })
  create(@Body() createOrderDto: CreateOrderDto): Promise<Order> {
    return this.ordersService.create(createOrderDto);
  }

  @Get('export')
  @ApiOperation({ summary: 'Export orders in CSV, Excel, or PDF format' })
  @ApiResponse({
    status: 200,
    description: 'Returns the exported file',
  })
  @ApiQuery({ name: 'format', enum: ['csv', 'excel', 'pdf'], required: true })
  async exportOrders(
    @Query() exportDto: ExportOrdersDto,
    @Res() res: Response,
  ): Promise<void> {
    try {
      const { data, mimetype, filename } =
        await this.ordersService.exportOrders(exportDto);

      res.setHeader('Content-Type', mimetype as string);
      res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
      res.status(HttpStatus.OK).send(data);
    } catch (error) {
      console.error('Error exporting orders:', error);
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        message: 'Failed to export orders',
        error: error.message,
      });
    }
  }

  @Get()
  @ApiOperation({ summary: 'Get all orders' })
  @ApiResponse({ status: 200, description: 'Return all orders', type: [Order] })
  findAll(): Promise<Order[]> {
    console.log('Fetching all orders');
    return this.ordersService.findAll();
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get order statistics' })
  @ApiResponse({
    status: 200,
    description: 'Return order statistics',
    type: OrderStatsDto,
  })
  getStats(): Promise<OrderStatsDto> {
    return this.ordersService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific order' })
  @ApiResponse({ status: 200, description: 'Return the order', type: Order })
  @ApiResponse({ status: 404, description: 'Order not found' })
  findOne(@Param('id') id: number): Promise<Order> {
    return this.ordersService.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an order' })
  @ApiResponse({
    status: 200,
    description: 'Order updated successfully',
    type: Order,
  })
  update(
    @Param('id') id: number,
    @Body() updateOrderDto: Partial<CreateOrderDto>,
  ): Promise<Order> {
    return this.ordersService.update(+id, updateOrderDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete an order' })
  @ApiResponse({ status: 204, description: 'Order soft deleted successfully' })
  async remove(@Param('id') id: number): Promise<void> {
    await this.ordersService.remove(+id);
  }

  @Patch('bulk')
  @ApiOperation({ summary: 'Bulk update orders' })
  @ApiResponse({
    status: 200,
    description: 'Orders updated successfully',
    type: [Order],
  })
  async bulkUpdate(
    @Body() @Body() deleteOrdersDto: DeleteOrdersDto,
  ): Promise<void> {
    await this.ordersService.removeMany(deleteOrdersDto.ids);
  }

  @Delete()
  @ApiOperation({ summary: 'Soft delete multiple orders' })
  @ApiResponse({ status: 204, description: 'Orders soft deleted successfully' })
  @HttpCode(204)
  async removeMany(@Body() deleteOrdersDto: DeleteOrdersDto): Promise<void> {
    if (!deleteOrdersDto.ids || deleteOrdersDto.ids.length === 0) {
      throw new Error('No order IDs provided for deletion');
    }
    await this.ordersService.removeMany(deleteOrdersDto.ids);
  }
}
