import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError, In } from 'typeorm';
import { Order, OrderStatus } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { CustomersService } from '../customers/customers.service';
import { Product } from '../products/entities/product.entity';
import { Customer } from '../customers/entities/customer.entity';
import { PaginateOrderDto } from './dto/paginate-order.dto';
import { OrderSearchBuilder } from './utils/search.utils';
import { stringify } from 'csv-stringify/sync';
import * as ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { ExportOrdersDto } from './dto/export-orders.dto';
import { OrderStatsDto } from './dto/order-stats.dto';
import { PaginatedOrdersResponse } from './interfaces/paginated-orders.interface';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    private readonly customersService: CustomersService,
  ) {}

  /**
   * Aggregates duplicate product items by summing quantity and total.
   */
  private aggregateOrderItems(
    items: Array<{
      product_id: number;
      quantity: number;
      unit_price: number;
      total?: number;
    }>,
  ): Array<{
    product_id: number;
    quantity: number;
    unit_price: number;
    total: number;
  }> {
    const itemMap = new Map<
      number,
      {
        product_id: number;
        quantity: number;
        unit_price: number;
        total: number;
      }
    >();

    for (const item of items) {
      const total = item.total ?? item.unit_price * item.quantity;

      if (!itemMap.has(item.product_id)) {
        itemMap.set(item.product_id, {
          ...item,
          total,
        });
      } else {
        const existing = itemMap.get(item.product_id)!;
        existing.quantity += item.quantity;
        existing.total += total;
      }
    }
    return Array.from(itemMap.values());
  }

  async create(orderData: CreateOrderDto): Promise<Order> {
    console.log(orderData);
    // Validate customer exists
    const customer = await this.customersService.findOne(orderData.customer_id);
    if (!customer) {
      throw new NotFoundException(
        `Customer with ID ${orderData.customer_id} not found`,
      );
    }

    // Validate order items (prevent empty orders)
    if (!orderData.items || orderData.items.length === 0) {
      throw new BadRequestException('Order must contain at least one item');
    }

    // Check for duplicate order number
    const existingOrder = await this.orderRepository.findOne({
      where: { order_number: orderData.order_number },
    });

    if (existingOrder) {
      throw new ConflictException(
        `Order number '${orderData.order_number}' already exists`,
      );
    }
    // Aggregate and prepare order items in the JSONB format
    const aggregatedItems = this.aggregateOrderItems(orderData.items);
    const orderItems = aggregatedItems.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: Number(item.unit_price),
      total: Number(item.total || item.unit_price * item.quantity),
    }));

    try {
      // Create and save the order with items
      const order = this.orderRepository.create({
        order_number: orderData.order_number,
        status: orderData.status || OrderStatus.NEW,
        customer_id: orderData.customer_id,
        currency: orderData.currency || 'USD',
        country: orderData.country,
        address: orderData.address,
        city: orderData.city,
        state: orderData.state,
        notes: orderData.notes,
        shipping_cost: Number(orderData.shipping_cost) || 0,
        items: orderItems,
      });

      // Save the order with items
      const savedOrder = await this.orderRepository.save(order);
      return savedOrder;
    } catch (error) {
      // Handle unique constraint violation
      if (error.code === '23505') {
        throw new ConflictException(
          'Unable to create order due to database constraints',
        );
      }

      // Log unexpected errors but don't expose details to client
      console.error('Order creation error:', error);
      throw new InternalServerErrorException(
        'An unexpected error occurred while creating your order',
      );
    }
  }

  async findAll(query: PaginateOrderDto): Promise<PaginatedOrdersResponse> {
    try {
      console.log('=== FindAll Orders Request ===');
      console.log('Query parameters:', JSON.stringify(query, null, 2));

      // Validate and sanitize pagination parameters
      const page = Math.max(1, query.page || 1);
      const limit = Math.min(100, Math.max(1, query.limit || 20)); // Cap at 100 items per page
      const skip = (page - 1) * limit;

      console.log('Pagination details:', { page, limit, skip });

      // Create base query builder
      const queryBuilder = this.orderRepository
        .createQueryBuilder('order')
        .leftJoinAndSelect('order.customer', 'customer')
        .where('order.is_deleted = :isDeleted', { isDeleted: false });

      console.log('Base query created with soft delete filter');

      // Apply search and filters using your existing utility
      OrderSearchBuilder.build(queryBuilder, query);
      console.log('Search filters applied via OrderSearchBuilder');

      // Apply sorting using your existing utility
      OrderSearchBuilder.addSorting(queryBuilder, query);
      console.log('Sorting applied via OrderSearchBuilder');

      // Log the generated SQL for debugging (be careful in production)
      if (process.env.NODE_ENV === 'development') {
        console.log('Generated SQL:', queryBuilder.getSql());
        console.log('SQL Parameters:', queryBuilder.getParameters());
      }

      // Get total count before applying pagination
      console.log('Getting total count...');
      const total = await queryBuilder.getCount();
      console.log('Total records found:', total);

      // Validate that we have results or return early
      if (total === 0) {
        console.log('No orders found matching criteria');
        return {
          data: [],
          meta: {
            total: 0,
            page,
            limit,
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        };
      }

      // Apply pagination
      queryBuilder.skip(skip).take(limit);
      console.log('Pagination applied - skip:', skip, 'take:', limit);

      // Execute query with timing
      const startTime = Date.now();
      const data = await queryBuilder.getMany();
      const executionTime = Date.now() - startTime;

      console.log(`Query executed in ${executionTime}ms`);
      console.log('Records retrieved:', data.length);

      // Log summary of retrieved orders
      if (data.length > 0) {
        console.log(
          'Order IDs retrieved:',
          data.map((order) => order.id),
        );
        console.log(
          'Order statuses:',
          data.map((order) => order.status),
        );

        // Log first order details for inspection
        const firstOrder = data[0];
        console.log('First order sample:', {
          id: firstOrder.id,
          order_number: firstOrder.order_number,
          status: firstOrder.status,
          customer_id: firstOrder.customer_id,
          customer_name: firstOrder.customer?.name,
          created_at: firstOrder.created_at,
          items_count: firstOrder.items?.length || 0,
          total_amount: this.calculateOrderTotal(firstOrder),
        });
      }

      // Calculate pagination metadata
      const totalPages = Math.ceil(total / limit);
      const hasNextPage = page < totalPages;
      const hasPreviousPage = page > 1;

      const paginationMeta = {
        total,
        page,
        limit,
        totalPages,
        hasNextPage,
        hasPreviousPage,
      };

      console.log('Pagination metadata:', paginationMeta);

      // Validate data integrity
      const validOrders = data.filter((order) => {
        const isValid = order.id && order.order_number && order.status;
        if (!isValid) {
          console.warn('Invalid order found:', {
            id: order.id,
            order_number: order.order_number,
          });
        }
        return isValid;
      });

      if (validOrders.length !== data.length) {
        console.warn(
          `Filtered out ${data.length - validOrders.length} invalid orders`,
        );
      }

      // Log performance metrics
      console.log('=== Performance Metrics ===');
      console.log(
        `Total execution time: ${Date.now() - (startTime - executionTime)}ms`,
      );
      console.log(`Query execution time: ${executionTime}ms`);
      console.log(
        `Average time per record: ${(executionTime / data.length).toFixed(2)}ms`,
      );

      console.log('=== FindAll Orders Response ===');
      console.log('Response summary:', {
        records_returned: validOrders.length,
        total_available: total,
        current_page: page,
        total_pages: totalPages,
        has_more: hasNextPage,
      });

      return {
        data: validOrders,
        meta: paginationMeta,
      };
    } catch (error) {
      console.error('=== FindAll Orders Error ===');
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        query_params: query,
      });

      // Log specific error types for better debugging
      if (error.name === 'QueryFailedError') {
        console.error('Database query failed:', error.query);
        console.error('Query parameters:', error.parameters);
      }

      throw new InternalServerErrorException(
        `Failed to fetch orders: ${error.message}`,
      );
    }
  }

  async findOne(id: number): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id, is_deleted: false },
      relations: ['customer'],
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async getIds(filter: PaginateOrderDto): Promise<number[]> {
    try {
      const queryBuilder = this.orderRepository
        .createQueryBuilder('order')
        .select('order.id', 'id');

      // Apply search term if provided
      if (filter.search) {
        queryBuilder.andWhere(
          '(order.order_number ILIKE :search OR order.customer_name ILIKE :search OR order.notes ILIKE :search)',
          { search: `%${filter.search}%` },
        );
      }

      // Apply status filter if provided
      if (filter.status) {
        queryBuilder.andWhere('order.status = :status', {
          status: filter.status,
        });
      }

      // Apply date range if provided
      if (filter.startDate) {
        queryBuilder.andWhere('order.created_at >= :startDate', {
          startDate: new Date(filter.startDate).toISOString(),
        });
      }

      if (filter.endDate) {
        const endDate = new Date(filter.endDate);
        endDate.setHours(23, 59, 59, 999); // Include the entire end day
        queryBuilder.andWhere('order.created_at <= :endDate', {
          endDate: endDate.toISOString(),
        });
      }

      // Apply sorting
      const sortBy = filter.sortBy || 'created_at';
      const sortOrder = filter.sortOrder || 'DESC';
      queryBuilder.orderBy(`order.${sortBy}`, sortOrder as 'ASC' | 'DESC');

      // Apply pagination
      if (filter.page && filter.limit) {
        const skip = (filter.page - 1) * filter.limit;
        queryBuilder.offset(skip).limit(filter.limit);
      }

      const result = await queryBuilder.getRawMany();
      return result.map((item) => item.id);
    } catch (error) {
      console.error('Error fetching order IDs:', error);
      throw new InternalServerErrorException('Failed to fetch order IDs');
    }
  }

  async update(
    id: number,
    updateOrderDto: Partial<CreateOrderDto>,
  ): Promise<Order> {
    const order = await this.findOne(id);

    // Check if order_number is being changed and validate it's unique
    if (
      updateOrderDto.order_number &&
      updateOrderDto.order_number !== order.order_number
    ) {
      const existingOrder = await this.orderRepository.findOne({
        where: { order_number: updateOrderDto.order_number },
      });

      if (existingOrder) {
        throw new ConflictException(
          `Order number '${updateOrderDto.order_number}' already exists`,
        );
      }
    }

    // Validate customer if being updated
    if (updateOrderDto.customer_id) {
      const customer = await this.customersService.findOne(
        updateOrderDto.customer_id,
      );
      if (!customer) {
        throw new NotFoundException(
          `Customer with ID ${updateOrderDto.customer_id} not found`,
        );
      }
      order.customer_id = updateOrderDto.customer_id;
    }

    try {
      // Handle status update separately to ensure proper enum value
      if (updateOrderDto.status) {
        // Validate the status value
        if (
          !Object.values(OrderStatus).includes(
            updateOrderDto.status as OrderStatus,
          )
        ) {
          throw new BadRequestException(
            `Invalid order status: ${updateOrderDto.status}`,
          );
        }
        order.status = updateOrderDto.status as OrderStatus;
      }

      // Aggregate duplicate product items if items are being updated
      let aggregatedItems: any[] | undefined;
      if (updateOrderDto.items) {
        aggregatedItems = this.aggregateOrderItems(updateOrderDto.items);
        // Ensure items is not empty after aggregation
        if (!aggregatedItems || aggregatedItems.length === 0) {
          throw new BadRequestException('Order must contain at least one item');
        }
      }

      // Update other fields
      Object.assign(order, {
        ...updateOrderDto,
        status: undefined, // Remove status from Object.assign to prevent override
      });

      // Only assign items if present and non-empty
      if (aggregatedItems && aggregatedItems.length > 0) {
        // Create new OrderItem instances for the update
        order.items = aggregatedItems.map((item) => {
          const orderItem = new OrderItem();
          orderItem.product_id = item.product_id;
          orderItem.quantity = item.quantity;
          orderItem.unit_price = Number(item.unit_price);
          orderItem.total = Number(
            item.total || item.unit_price * item.quantity,
          );
          return orderItem;
        });
      }

      // Defensive: ensure items is not null/undefined
      if (!order.items || order.items.length === 0) {
        throw new BadRequestException('Order must contain at least one item');
      }

      // Log the order object before saving
      console.log('Updating order with data:', {
        id: order.id,
        status: order.status,
        order_number: order.order_number,
      });

      const updatedOrder = await this.orderRepository.save(order);
      return updatedOrder;
    } catch (error) {
      console.error('Detailed update error:', error);

      if (error instanceof QueryFailedError) {
        // Log the specific error message
        console.error('Database error details:', error.message);

        // Handle foreign key constraint violations
        if (error.message.includes('foreign key constraint')) {
          throw new ConflictException(
            'Invalid product reference in order items',
          );
        }

        // Handle enum constraint violations
        if (
          error.message.includes('enum') ||
          error.message.includes('invalid input value')
        ) {
          throw new BadRequestException(
            `Invalid status value: ${updateOrderDto.status}. Valid values are: ${Object.values(OrderStatus).join(', ')}`,
          );
        }

        // Handle other database errors with user-friendly messages
        throw new ConflictException(`Unable to update order: ${error.message}`);
      }

      // Handle validation errors
      if (error instanceof BadRequestException) {
        throw error;
      }

      // Log unexpected errors but don't expose details to client
      console.error('Order update error:', error);
      throw new InternalServerErrorException(
        'An unexpected error occurred while updating your order',
      );
    }
  }

  async remove(id: number): Promise<void> {
    const order = await this.findOne(id);

    try {
      order.is_deleted = true;
      order.deleted_at = new Date();
      await this.orderRepository.save(order);
    } catch (error) {
      // Handle deletion constraints (e.g., if order is referenced elsewhere)
      if (
        error instanceof QueryFailedError &&
        error.message.includes('foreign key constraint')
      ) {
        throw new ConflictException(
          'This order cannot be deleted because it is referenced by other records',
        );
      }

      console.error('Order deletion error:', error);
      throw new InternalServerErrorException(
        'An unexpected error occurred while deleting the order',
      );
    }
  }

  async removeMany(ids: number[]): Promise<void> {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new BadRequestException('No order IDs provided');
    }
    const orders = await this.orderRepository.findBy({
      id: In(ids),
      is_deleted: false,
    });
    if (orders.length !== ids.length) {
      const foundIds = orders.map((o) => o.id);
      const notFound = ids.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Orders not found: ${notFound.join(', ')}`);
    }
    try {
      for (const order of orders) {
        order.is_deleted = true;
        order.deleted_at = new Date();
      }
      await this.orderRepository.save(orders);
    } catch (error) {
      console.error('Bulk order deletion error:', error);
      throw new InternalServerErrorException(
        'An error occurred while deleting orders',
      );
    }
  }

  async getStats(): Promise<OrderStatsDto> {
    try {
      const now = new Date();
      const orders = await this.orderRepository.find({
        where: { is_deleted: false },
        relations: ['customer'],
      });
      const totalOrders = orders.length;
      const activeOrders = orders.filter((o) =>
        [OrderStatus.NEW, OrderStatus.PROCESSING, OrderStatus.SHIPPED].includes(
          o.status,
        ),
      ).length;
      const newOrders = orders.filter(
        (o) => o.status === OrderStatus.NEW,
      ).length;
      const completedOrders = orders.filter(
        (o) => o.status === OrderStatus.DELIVERED,
      ).length;
      const totalRevenue = orders.reduce(
        (sum, o) =>
          sum +
          (Array.isArray(o.items)
            ? o.items.reduce((s, i) => s + (i.total || 0), 0)
            : 0),
        0,
      );
      const averageOrderValue = totalOrders ? totalRevenue / totalOrders : 0;

      // Weekly, monthly, yearly orders
      const weeklyOrders = Array(7).fill(0);
      const monthlyOrders = Array(12).fill(0);
      const yearlyOrders = Array(5).fill(0);
      orders.forEach((order) => {
        const created = new Date(order.created_at);
        // Weekly
        const daysAgo = Math.floor(
          (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24),
        );
        if (daysAgo < 7) weeklyOrders[6 - daysAgo]++;
        // Monthly
        const monthDiff =
          (now.getFullYear() - created.getFullYear()) * 12 +
          (now.getMonth() - created.getMonth());
        if (monthDiff < 12 && monthDiff >= 0) monthlyOrders[11 - monthDiff]++;
        // Yearly
        const yearDiff = now.getFullYear() - created.getFullYear();
        if (yearDiff < 5 && yearDiff >= 0) yearlyOrders[4 - yearDiff]++;
      });

      // Top products
      const productMap = new Map<
        number,
        { productId: number; totalSales: number; totalQuantity: number }
      >();
      for (const order of orders) {
        for (const item of order.items) {
          const key = item.product_id;
          if (!productMap.has(key))
            productMap.set(key, {
              productId: key,
              totalSales: 0,
              totalQuantity: 0,
            });
          const entry = productMap.get(key)!;
          entry.totalSales += Number(item.total) || 0;
          entry.totalQuantity += item.quantity || 0;
        }
      }
      const topProductsArr = Array.from(productMap.values())
        .sort((a, b) => b.totalSales - a.totalSales)
        .slice(0, 5);
      // Fetch product names
      const topProducts = await Promise.all(
        topProductsArr.map(async (p) => {
          const prod = await this.productRepository.findOne({
            where: { id: p.productId },
          });
          return {
            productId: Number(p.productId),
            productName: prod?.name || 'Unknown Product',
            totalSales: p.totalSales,
            totalQuantity: p.totalQuantity,
          };
        }),
      );

      // Top customers
      const customerMap = new Map<
        number,
        {
          customerId: number;
          customerName: string;
          totalSpent: number;
          totalOrders: number;
        }
      >();
      for (const order of orders) {
        if (!order.customer_id) continue;
        if (!customerMap.has(order.customer_id)) {
          customerMap.set(order.customer_id, {
            customerId: order.customer_id,
            customerName: order.customer?.name || 'Unknown Customer',
            totalSpent: 0,
            totalOrders: 0,
          });
        }
        const entry = customerMap.get(order.customer_id)!;
        entry.totalSpent += Array.isArray(order.items)
          ? order.items.reduce((s, i) => s + (Number(i.total) || 0), 0)
          : 0;
        entry.totalOrders++;
      }
      const topCustomers = Array.from(customerMap.values())
        .sort((a, b) => b.totalSpent - a.totalSpent)
        .slice(0, 5);

      return {
        totalOrders,
        activeOrders,
        newOrders,
        completedOrders,
        totalRevenue,
        averageOrderValue,
        weeklyOrders,
        monthlyOrders,
        yearlyOrders,
        topProducts,
        topCustomers,
      };
    } catch (error) {
      console.error('Order stats error:', error);
      throw new InternalServerErrorException('A database error occurred');
    }
  }

  // Helper methods for generating exports
  private async generateCsvExport(orders: Order[]): Promise<Buffer> {
    const rows = orders.map((order) => ({
      id: order.id,
      order_number: order.order_number,
      customer: order.customer?.name || `Customer ${order.customer_id}`,
      status: order.status,
      currency: order.currency,
      total_amount: this.calculateOrderTotal(order),
      created_at: order.created_at,
    }));

    return Buffer.from(
      stringify(rows, {
        header: true,
        columns: [
          'id',
          'order_number',
          'customer',
          'status',
          'currency',
          'total_amount',
          'created_at',
        ],
      }),
    );
  }

  private async generateExcelExport(orders: Order[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Orders');

    worksheet.columns = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'Order Number', key: 'order_number', width: 15 },
      { header: 'Customer', key: 'customer', width: 20 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Currency', key: 'currency', width: 10 },
      { header: 'Total Amount', key: 'total_amount', width: 15 },
      { header: 'Created At', key: 'created_at', width: 20 },
    ];

    orders.forEach((order) => {
      worksheet.addRow({
        id: order.id,
        order_number: order.order_number,
        customer: order.customer?.name || `Customer ${order.customer_id}`,
        status: order.status,
        currency: order.currency,
        total_amount: this.calculateOrderTotal(order),
        created_at: order.created_at,
      });
    });

    return (await workbook.xlsx.writeBuffer()) as Buffer;
  }

  private async generatePdfExport(orders: Order[]): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      const doc = new PDFDocument();

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      // Add title
      doc.fontSize(16).text('Orders Export', { align: 'center' });
      doc.moveDown();

      // Add orders table
      const tableTop = 150;
      let currentTop = tableTop;

      // Headers
      doc.fontSize(12);
      doc.text('ID', 50, tableTop);
      doc.text('Order #', 100, tableTop);
      doc.text('Customer', 200, tableTop);
      doc.text('Status', 300, tableTop);
      doc.text('Amount', 400, tableTop);

      // Rows
      orders.forEach((order, index) => {
        currentTop = tableTop + (index + 1) * 30;

        doc.fontSize(10);
        doc.text(order.id.toString(), 50, currentTop);
        doc.text(order.order_number, 100, currentTop);
        doc.text(
          order.customer?.name || `Customer ${order.customer_id}`,
          200,
          currentTop,
        );
        doc.text(order.status, 300, currentTop);
        doc.text(
          `${order.currency} ${this.calculateOrderTotal(order).toFixed(2)}`,
          400,
          currentTop,
        );

        if (currentTop > 700) {
          doc.addPage();
          currentTop = 50;
        }
      });

      doc.end();
    });
  }

  private calculateOrderTotal(order: Order): number {
    if (!order.items || !Array.isArray(order.items)) return 0;
    return order.items.reduce(
      (total, item) => total + (Number(item.total) || 0),
      0,
    );
  }

  async exportOrders(
    format: 'csv' | 'xlsx' | 'pdf',
    exportDto: ExportOrdersDto,
  ): Promise<{ data: Buffer; filename: string; contentType: string }> {
    try {
      console.log('Export format:', format);
      console.log('Export DTO:', JSON.stringify(exportDto, null, 2));

      // Build the query based on the filter
      const query = this.orderRepository
        .createQueryBuilder('order')
        .leftJoinAndSelect('order.customer', 'customer')
        .where('order.is_deleted = :isDeleted', { isDeleted: false });

      // Apply filters if provided
      const { filter } = exportDto;

      // If specific IDs are selected, use those
      if (filter.selectedIds?.length) {
        // Ensure all IDs are valid numbers
        const validIds = filter.selectedIds
          .map((id) => Number(id))
          .filter((id) => !isNaN(id));

        if (validIds.length === 0) {
          throw new BadRequestException('No valid IDs provided for export');
        }

        console.log('Exporting orders with IDs:', validIds);
        query.andWhere('order.id IN (:...ids)', { ids: validIds });
      } else {
        // Otherwise, apply other filters if no specific IDs are selected
        if (filter.searchTerm) {
          query.andWhere(
            '(order.order_number ILIKE :search OR customer.name ILIKE :search)',
            { search: `%${filter.searchTerm}%` },
          );
        }

        if (
          filter.status &&
          Object.values(OrderStatus).includes(filter.status as OrderStatus)
        ) {
          query.andWhere('order.status = :status', { status: filter.status });
        }
      }

      // Apply sorting
      if (filter.sortBy) {
        query.orderBy(`order.${filter.sortBy}`, filter.sortDirection || 'DESC');
      } else {
        query.orderBy('order.created_at', 'DESC');
      }

      // Get the filtered orders
      const orders = await query.getMany();

      // Generate the export file based on format
      const timestamp = new Date().toISOString().split('T')[0];
      let data: Buffer;
      let contentType: string;

      switch (format) {
        case 'csv':
          data = await this.generateCsvExport(orders);
          contentType = 'text/csv';
          return {
            data,
            filename: `orders-export-${timestamp}.csv`,
            contentType,
          };

        case 'xlsx':
          data = await this.generateExcelExport(orders);
          contentType =
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
          return {
            data,
            filename: `orders-export-${timestamp}.xlsx`,
            contentType,
          };

        case 'pdf':
          data = await this.generatePdfExport(orders);
          contentType = 'application/pdf';
          return {
            data,
            filename: `orders-export-${timestamp}.pdf`,
            contentType,
          };

        default:
          throw new BadRequestException('Unsupported export format');
      }
    } catch (error) {
      console.error('Error in exportOrders:', error);
      throw new InternalServerErrorException(
        'An error occurred while exporting orders',
      );
    }
  }

  private async getProductName(product_id: number) {
    const product = await this.productRepository.findOne({
      where: { id: product_id },
    });
    return product?.name || `Product ${product_id}`;
  }
}
