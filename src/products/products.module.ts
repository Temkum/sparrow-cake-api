import { CategoriesModule } from './../categories/categories.module';
import { Module } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from './entities/product.entity';
import { Category } from '../categories/entities/category.entity';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { OrdersModule } from '../orders/orders.module';
import { Review } from '../reviews/entities/review.entity';
@Module({
  imports: [
    TypeOrmModule.forFeature([Product, Category, Review]),
    CloudinaryModule,
    CategoriesModule,
    OrdersModule,
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
