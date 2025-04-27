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

  async create(createOrderDto: CreateOrderDto): Promise<Order> {
    const { customer: customerId, ...orderData } = createOrderDto;
    const customer = await this.customersService.findOne(+customerId);

    const order = this.orderRepository.create({
      ...orderData,
      customer,
    });

    return await this.orderRepository.save(order);
  }

  async findAll(): Promise<Order[]> {
    return await this.orderRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Order> {
    const order = await this.orderRepository.findOneBy({ id });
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

    if (updateOrderDto.customer) {
      const customer = await this.customersService.findOne(
        +updateOrderDto.customer,
      );
      const { customer: _, ...orderData } = updateOrderDto;
      Object.assign(order, orderData, { customer });
    } else {
      Object.assign(order, updateOrderDto);
    }

    return await this.orderRepository.save(order);
  }

  async remove(id: number): Promise<void> {
    const order = await this.findOne(id);
    await this.orderRepository.remove(order);
  }
}
