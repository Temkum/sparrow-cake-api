import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './entities/order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { CustomersService } from '../customers/customers.service';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    private readonly customersService: CustomersService,
  ) {}

  async create(orderData: CreateOrderDto): Promise<Order> {
    const customer = await this.customersService.findOne(orderData.customer_id);
    if (!customer) {
      throw new NotFoundException(
        `Customer with ID ${orderData.customer_id} not found`,
      );
    }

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
  }

  async findAll(): Promise<Order[]> {
    return await this.orderRepository.find({
      relations: ['customer'],
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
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
  }

  async remove(id: number): Promise<void> {
    const order = await this.findOne(id);
    await this.orderRepository.remove(order);
  }
}
