import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { Order } from './entities/order.entity';
import { CustomersModule } from '../customers/customers.module';
import { Product } from '../products/entities/product.entity';
import { Customer } from '../customers/entities/customer.entity';
import { CustomersService } from '../customers/customers.service';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { OrderItem } from './entities/order-item.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderItem, Product, Customer]),
    CustomersModule,
    CloudinaryModule,
  ],
  providers: [OrdersService, CustomersService],
  controllers: [OrdersController],
  exports: [OrdersService],
})
export class OrdersModule {}
