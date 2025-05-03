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
import { CreateOrderDto } from './dto/create-order.dto';
import { CustomersService } from '../customers/customers.service';
import { Product } from '../products/entities/product.entity';
import { OrderStatsDto } from './dto/order-stats.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly customersService: CustomersService,
  ) {}

  async create(orderData: CreateOrderDto): Promise<Order> {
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

    // Check if order number already exists to provide a clearer error
    const existingOrder = await this.orderRepository.findOne({
      where: { order_number: orderData.order_number },
    });

    if (existingOrder) {
      throw new ConflictException(
        `Order number '${orderData.order_number}' already exists`,
      );
    }

    try {
      const orderEntity = this.orderRepository.create({
        order_number: orderData.order_number,
        status: orderData.status,
        customer_id: orderData.customer_id,
        currency: orderData.currency,
        country: orderData.country,
        address: orderData.address,
        city: orderData.city,
        state: orderData.state,
        notes: orderData.notes,
        shipping_cost: orderData.shipping_cost,
        items: orderData.items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total: item.total,
        })),
      });

      return await this.orderRepository.save(orderEntity);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        // Check for unique constraint violation on order_number
        if (
          error.message.includes('duplicate key') &&
          error.message.includes('order_number')
        ) {
          throw new ConflictException(
            `Order number '${orderData.order_number}' already exists`,
          );
        }
        // Handle foreign key constraint violations
        if (error.message.includes('foreign key constraint')) {
          // Try to extract the specific product ID if possible
          const match = error.message.match(/product_id=(\d+)/);
          const productId = match ? match[1] : 'unknown';
          throw new ConflictException(
            `Invalid product reference: Product ID ${productId} doesn't exist`,
          );
        }
        // Handle other database errors with user-friendly messages
        throw new ConflictException(
          'Unable to create order due to database constraints',
        );
      }

      // Handle validation errors
      if (error instanceof BadRequestException) {
        throw error;
      }

      // Log unexpected errors but don't expose details to client
      console.error('Order creation error:', error);
      throw new InternalServerErrorException(
        'An unexpected error occurred while creating your order',
      );
    }
  }

  async findAll(): Promise<Order[]> {
    return await this.orderRepository.find({
      where: { is_deleted: false },
      relations: ['customer'],
      order: { created_at: 'DESC' },
    });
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
      Object.assign(order, {
        ...updateOrderDto,
        items: updateOrderDto.items?.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total: item.total,
        })),
      });

      return await this.orderRepository.save(order);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        // Handle foreign key constraint violations
        if (error.message.includes('foreign key constraint')) {
          throw new ConflictException(
            'Invalid product reference in order items',
          );
        }
        // Handle other database errors with user-friendly messages
        throw new ConflictException(
          'Unable to update order due to database constraints',
        );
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
          entry.totalSales += item.total || 0;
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
          ? order.items.reduce((s, i) => s + (i.total || 0), 0)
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
}
