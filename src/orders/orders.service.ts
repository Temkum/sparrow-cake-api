import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  QueryFailedError,
  In,
  FindOptionsWhere,
  ILike,
  FindOptionsOrder,
} from 'typeorm';
import { Order, OrderStatus } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { CustomersService } from '../customers/customers.service';
import { Product } from '../products/entities/product.entity';
import { Customer } from '../customers/entities/customer.entity';
import { PaginateOrderDto } from './dto/paginate-order.dto';
import { PaginatedOrdersResponse } from './interfaces/paginated-orders.interface';
import { OrderSearchBuilder } from './utils/search.utils';
import { stringify } from 'csv-stringify/sync';
import * as ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { OrderStatsDto } from './dto/order-stats.dto';
import { ExportOrdersDto } from './dto/export-orders.dto';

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
      const page = query.page || 1;
      const limit = query.limit || 10;
      const skip = (page - 1) * limit;

      // Create base query builder
      const queryBuilder = this.orderRepository
        .createQueryBuilder('order')
        .leftJoinAndSelect('order.customer', 'customer');

      // Apply search and filters
      OrderSearchBuilder.build(queryBuilder, query);

      // Apply sorting
      OrderSearchBuilder.addSorting(queryBuilder, query);

      // Get total count
      const total = await queryBuilder.getCount();

      // Apply pagination
      queryBuilder.skip(skip).take(limit);

      // Execute query
      const data = await queryBuilder.getMany();

      // Calculate pagination metadata
      const totalPages = Math.ceil(total / limit);

      return {
        data,
        meta: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      };
    } catch (error) {
      console.error('Error fetching orders:', error);
      throw new InternalServerErrorException(
        'Failed to fetch orders: ' + error.message,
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

  // Export functionality with consistent data handling
  async exportOrders(
    exportDto: ExportOrdersDto,
  ): Promise<{ data: Buffer; mimetype: string; filename: string }> {
    try {
      // Build query based on filters
      const where: FindOptionsWhere<Order> = { is_deleted: false };
      const relations = ['customer']; // Always include customer relation

      // If specific IDs are provided, use them
      if (exportDto.ids?.length > 0) {
        where.id = In(exportDto.ids);
      }

      // Add search term filter if provided
      if (exportDto.searchTerm?.trim()) {
        where.order_number = ILike(`%${exportDto.searchTerm.trim()}%`);
      }

      // Add status filter if provided
      if (exportDto.status) {
        where.status = exportDto.status;
      }

      // Set up order by clause
      const order: FindOptionsOrder<Order> = {};
      if (exportDto.sortBy) {
        order[exportDto.sortBy] = exportDto.sortDirection || 'DESC';
      } else {
        order.created_at = 'DESC';
      }

      // Query orders with pagination and filters
      const [orders] = await this.orderRepository.findAndCount({
        where,
        relations,
        order,
        take: exportDto.limit || 10000, // Increased default limit for exports
        skip: ((exportDto.page || 1) - 1) * (exportDto.limit || 10000),
      });

      if (!orders || orders.length === 0) {
        throw new BadRequestException('No orders found to export');
      }

      // Normalize order data
      const normalizedOrders = await Promise.all(
        orders.map(async (order) => ({
          ...order,
          items: Array.isArray(order.items) ? order.items : [],
          shipping_cost:
            typeof order.shipping_cost === 'string'
              ? parseFloat(order.shipping_cost)
              : order.shipping_cost || 0,
          customer:
            order.customer ||
            (await this.customerRepository.findOne({
              where: { id: order.customer_id },
            })),
        })),
      );

      // Generate the appropriate file based on format
      switch (exportDto.format) {
        case 'csv':
          return this.generateCsv(normalizedOrders);
        case 'xlsx':
          return this.generateExcel(normalizedOrders);
        case 'pdf':
          return this.generatePdf(normalizedOrders);
        default:
          throw new BadRequestException('Unsupported export format');
      }
    } catch (error) {
      console.error('Error exporting orders:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to export orders');
    }
  }

  private async generateCsv(
    orders: Order[],
  ): Promise<{ data: Buffer; mimetype: string; filename: string }> {
    try {
      console.log(`Generating CSV for ${orders.length} orders.`);

      // Define CSV headers
      const headers = [
        'Order ID',
        'Order Number',
        'Customer Name',
        'Status',
        'Currency',
        'Total Amount',
        'Shipping Cost',
        'Created Date',
        'Address',
        'City',
        'State',
        'Country',
        'Notes',
        'Items',
      ];

      // Transform orders to a flat structure suitable for CSV
      const rows = await Promise.all(
        orders.map(async (order) => {
          // Calculate total from items
          const totalAmount = Array.isArray(order.items)
            ? order.items.reduce(
                (sum, item) =>
                  sum + (item.total || item.quantity * item.unit_price),
                0,
              )
            : 0;

          // Format items as a readable string
          const itemsString = Array.isArray(order.items)
            ? (
                await Promise.all(
                  order.items.map(async (item) => {
                    const productName = await this.getProductName(
                      item.product_id,
                    );
                    return `${item.quantity}x ${productName} @ ${item.unit_price}`;
                  }),
                )
              ).join('; ')
            : '';

          return [
            order.id,
            order.order_number,
            order.customer?.name || `Customer ${order.customer_id}`,
            order.status,
            order.currency,
            totalAmount.toFixed(2),
            (typeof order.shipping_cost === 'string'
              ? parseFloat(order.shipping_cost)
              : order.shipping_cost || 0
            ).toFixed(2),
            new Date(order.created_at).toISOString().split('T')[0],
            order.address || '',
            order.city || '',
            order.state || '',
            order.country || '',
            order.notes || '',
            itemsString,
          ];
        }),
      );

      // Convert to CSV with headers
      const csvData = stringify([headers, ...rows]);
      const filename = `orders_export_${new Date().toISOString().split('T')[0]}.csv`;

      console.log(`Generated CSV data length: ${csvData.length}`);

      return {
        data: Buffer.from(csvData),
        mimetype: 'text/csv',
        filename,
      };
    } catch (error) {
      console.error('Error generating CSV:', error);
      throw new InternalServerErrorException('Failed to generate CSV export');
    }
  }

  private async generateExcel(
    orders: Order[],
  ): Promise<{ data: Buffer; mimetype: string; filename: string }> {
    try {
      console.log(`Generating Excel for ${orders.length} orders.`);
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Orders');

      // Define columns
      worksheet.columns = [
        { header: 'Order ID', key: 'id', width: 10 },
        { header: 'Order Number', key: 'orderNumber', width: 15 },
        { header: 'Customer', key: 'customer', width: 25 },
        { header: 'Status', key: 'status', width: 15 },
        { header: 'Currency', key: 'currency', width: 10 },
        { header: 'Total Amount', key: 'totalAmount', width: 15 },
        { header: 'Shipping Cost', key: 'shippingCost', width: 15 },
        { header: 'Created Date', key: 'createdDate', width: 15 },
        { header: 'Country', key: 'country', width: 15 },
        { header: 'Address', key: 'address', width: 30 },
        { header: 'City', key: 'city', width: 15 },
        { header: 'State', key: 'state', width: 15 },
        { header: 'Notes', key: 'notes', width: 30 },
      ];

      // Add header styles
      worksheet.getRow(1).font = { bold: true };
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' },
      };

      // Add order data
      for (const order of orders) {
        const customer =
          order.customer ||
          (await this.customerRepository.findOne({
            where: { id: order.customer_id },
          }));

        // Calculate total from items
        const totalAmount = Array.isArray(order.items)
          ? order.items.reduce(
              (sum, item) =>
                sum + (item.total || item.quantity * item.unit_price),
              0,
            )
          : 0;

        const rowData = {
          id: order.id,
          orderNumber: order.order_number,
          customer: customer?.name || `Customer ${order.customer_id}`,
          status: order.status,
          currency: order.currency,
          totalAmount: totalAmount,
          shippingCost:
            typeof order.shipping_cost === 'string'
              ? parseFloat(order.shipping_cost)
              : order.shipping_cost || 0,
          createdDate: new Date(order.created_at).toISOString().split('T')[0],
          country: order.country || '',
          address: order.address || '',
          city: order.city || '',
          state: order.state || '',
          notes: order.notes || '',
        };
        console.log('Excel Row Data:', rowData);
        worksheet.addRow(rowData);
      }

      // Format number columns
      worksheet.getColumn('totalAmount').numFmt = '#,##0.00';
      worksheet.getColumn('shippingCost').numFmt = '#,##0.00';

      // Generate buffer
      const excelBuffer = await workbook.xlsx.writeBuffer();
      const buffer = Buffer.from(excelBuffer);
      const filename = `orders_export_${new Date().toISOString().split('T')[0]}.xlsx`;

      console.log(`Generated Excel data length: ${buffer.length}`);

      return {
        data: buffer,
        mimetype:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        filename,
      };
    } catch (error) {
      console.error('Error generating Excel:', error);
      throw new InternalServerErrorException('Failed to generate Excel export');
    }
  }

  private async generatePdf(
    orders: Order[],
  ): Promise<{ data: Buffer; mimetype: string; filename: string }> {
    return new Promise(async (resolve, reject) => {
      try {
        console.log(`Generating PDF for ${orders.length} orders.`);
        const buffers: Buffer[] = [];
        const doc = new PDFDocument({ margin: 50 });

        // Collect PDF data chunks
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfData = Buffer.concat(buffers);
          const filename = `orders_export_${new Date().toISOString().split('T')[0]}.pdf`;
          console.log(`Generated PDF data length: ${pdfData.length}`);
          resolve({
            data: pdfData,
            mimetype: 'application/pdf',
            filename,
          });
        });

        // Handle errors during PDF generation
        doc.on('error', (error) => {
          console.error('Error during PDF generation:', error);
          reject(
            new InternalServerErrorException(
              'Failed to generate PDF export: ' + error.message,
            ),
          );
        });

        // Add title
        doc.fontSize(20).text('Orders Export', { align: 'center' }).moveDown();

        // Add export date
        doc
          .fontSize(10)
          .text(`Generated on: ${new Date().toLocaleString()}`, {
            align: 'center',
          })
          .moveDown(2);

        // Define table
        const tableTop = 150;
        const colWidths = {
          id: 40,
          orderNumber: 80,
          customer: 120,
          status: 80,
          totalAmount: 80,
          date: 80,
        };

        // Table headers
        doc.fontSize(10).font('Helvetica-Bold');

        doc.text('ID', 50, tableTop);
        doc.text('Order #', 50 + colWidths.id, tableTop);
        doc.text(
          'Customer',
          50 + colWidths.id + colWidths.orderNumber,
          tableTop,
        );
        doc.text(
          'Status',
          50 + colWidths.id + colWidths.orderNumber + colWidths.customer,
          tableTop,
        );
        doc.text(
          'Total',
          50 +
            colWidths.id +
            colWidths.orderNumber +
            colWidths.customer +
            colWidths.status,
          tableTop,
        );
        doc.text(
          'Date',
          50 +
            colWidths.id +
            colWidths.orderNumber +
            colWidths.customer +
            colWidths.status +
            colWidths.totalAmount,
          tableTop,
        );

        // Draw header line
        doc
          .strokeColor('#aaaaaa')
          .lineWidth(1)
          .moveTo(50, tableTop + 15)
          .lineTo(550, tableTop + 15)
          .stroke();

        let tableRow = tableTop + 25;
        let pageRowCount = 0;
        const rowsPerPage = 25; // Approximate

        // Table rows
        doc.font('Helvetica');

        for (const order of orders) {
          // Check if we need a new page
          if (pageRowCount >= rowsPerPage) {
            doc.addPage();
            tableRow = 50;
            pageRowCount = 0;
          }

          const customer =
            order.customer ||
            (await this.customerRepository.findOne({
              where: { id: order.customer_id },
            }));

          // Calculate total from items
          const totalAmount = Array.isArray(order.items)
            ? order.items.reduce(
                (sum, item) =>
                  sum + (item.total || item.quantity * item.unit_price),
                0,
              )
            : 0;

          const rowData = {
            id: order.id,
            orderNumber: order.order_number,
            customer: customer?.name || `Customer ${order.customer_id}`,
            status: order.status,
            currency: order.currency,
            totalAmount: totalAmount,
            createdDate: new Date(order.created_at).toLocaleDateString(),
          };
          console.log('PDF Row Data:', rowData);

          doc.text(String(rowData.id), 50, tableRow);
          doc.text(rowData.orderNumber, 50 + colWidths.id, tableRow);
          doc.text(
            rowData.customer,
            50 + colWidths.id + colWidths.orderNumber,
            tableRow,
            { width: colWidths.customer - 10 },
          );
          doc.text(
            rowData.status,
            50 + colWidths.id + colWidths.orderNumber + colWidths.customer,
            tableRow,
          );
          doc.text(
            `${rowData.currency} ${rowData.totalAmount.toFixed(2)}`,
            50 +
              colWidths.id +
              colWidths.orderNumber +
              colWidths.customer +
              colWidths.status,
            tableRow,
          );
          doc.text(
            rowData.createdDate,
            50 +
              colWidths.id +
              colWidths.orderNumber +
              colWidths.customer +
              colWidths.status +
              colWidths.totalAmount,
            tableRow,
          );

          // Draw row separator
          doc
            .strokeColor('#eeeeee')
            .lineWidth(1)
            .moveTo(50, tableRow + 15)
            .lineTo(550, tableRow + 15)
            .stroke();

          tableRow += 20;
          pageRowCount++;
        }

        // Add summary informations
        doc
          .fontSize(10)
          .font('Helvetica-Bold')
          .text(`Total Orders: ${orders.length}`, 50, tableRow + 15);

        // Finalize the PDF
        doc.end();
      } catch (error) {
        console.error('Error generating PDF:', error);
        reject(
          new InternalServerErrorException('Failed to generate PDF export'),
        );
      }
    });
  }

  private async getProductName(product_id: number) {
    const product = await this.productRepository.findOne({
      where: { id: product_id },
    });
    return product?.name || `Product ${product_id}`;
  }
}
