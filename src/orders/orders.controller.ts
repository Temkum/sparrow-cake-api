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
  ParseIntPipe,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { Order } from './entities/order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { AuthGuard } from '@nestjs/passport';
import { OrderStatsDto } from './dto/order-stats.dto';
import { DeleteOrdersDto } from './dto/delete-orders.dto';
import { ExportOrdersDto } from './dto/export-orders.dto';
import { PaginateOrderDto } from './dto/paginate-order.dto';
import { PaginatedOrdersResponse } from './interfaces/paginated-orders.interface';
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

  @Get()
  @ApiOperation({
    summary: 'Get all orders with pagination, filtering, and search',
  })
  @ApiOkResponse({
    description: 'Returns paginated orders with metadata',
    type: Order,
    isArray: true,
  })
  findAll(@Query() query: PaginateOrderDto): Promise<PaginatedOrdersResponse> {
    return this.ordersService.findAll(query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get order statistics' })
  @ApiResponse({
    status: 200,
    description: 'Returns order statistics',
    type: OrderStatsDto,
  })
  getStats(): Promise<OrderStatsDto> {
    return this.ordersService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an order by ID' })
  @ApiResponse({
    status: 200,
    description: 'Returns the order',
    type: Order,
  })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<Order> {
    return this.ordersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an order' })
  @ApiResponse({
    status: 200,
    description: 'Order updated successfully',
    type: Order,
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateOrderDto: Partial<CreateOrderDto>,
  ): Promise<Order> {
    return this.ordersService.update(id, updateOrderDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an order' })
  @ApiResponse({
    status: 204,
    description: 'Order deleted successfully',
  })
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.ordersService.remove(id);
  }

  @Post('bulk-delete')
  @ApiOperation({ summary: 'Delete multiple orders' })
  @ApiResponse({
    status: 204,
    description: 'Orders deleted successfully',
  })
  @HttpCode(204)
  removeMany(@Body() deleteOrdersDto: DeleteOrdersDto): Promise<void> {
    return this.ordersService.removeMany(deleteOrdersDto.ids);
  }

  @Post('export/:format')
  @ApiOperation({ summary: 'Export orders in CSV, Excel, or PDF format' })
  @ApiResponse({
    status: 200,
    description: 'Returns the exported file',
  })
  async exportOrders(
    @Param('format') format: 'csv' | 'xlsx' | 'pdf',
    @Body() exportDto: ExportOrdersDto,
    @Res() res: Response,
  ): Promise<void> {
    try {
      // Log the incoming request for debugging
      Logger.log('Export format:', format);
      Logger.log(
        'Export request received:',
        JSON.stringify(exportDto, null, 2),
      );

      // Validate format
      if (!['csv', 'xlsx', 'pdf'].includes(format)) {
        throw new Error(
          `Invalid format: ${format}. Must be one of: csv, xlsx, pdf`,
        );
      }

      const result = await this.ordersService.exportOrders(format, exportDto);

      Logger.log(
        `Export generated successfully: ${result.filename} (${result.contentType})`,
      );

      res.setHeader('Content-Type', result.contentType);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${result.filename}"`,
      );
      res.send(result.data);
    } catch (error) {
      Logger.error('Error exporting orders:', error);
      throw error;
    }
  }

  @Get('ids')
  @ApiOperation({ summary: 'Get all orders IDs with pagination and filtering' })
  @ApiResponse({
    status: 200,
    description: 'Returns paginated orders IDs with metadata',
    type: Number,
    isArray: true,
  })
  getAllFilteredOrdersIds(
    @Query() filter: PaginateOrderDto,
  ): Promise<number[]> {
    return this.ordersService.getIds({
      page: filter.page,
      limit: filter.limit,
      search: filter.search,
      status: filter.status,
      sortBy: filter.sortBy,
      sortOrder: filter.sortOrder,
      startDate: filter.startDate,
      endDate: filter.endDate,
    } as any); // Temporary type assertion to fix the type mismatch
  }

  @Delete()
  @ApiOperation({ summary: 'Soft delete multiple orders' })
  @ApiResponse({
    status: 204,
    description: 'Orders soft deleted successfully',
  })
  @HttpCode(204)
  softDeleteMany(@Body() deleteOrdersDto: DeleteOrdersDto): Promise<void> {
    return this.ordersService.removeMany(deleteOrdersDto.ids);
  }
}
