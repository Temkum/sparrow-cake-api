import { Injectable, NotFoundException } from '@nestjs/common';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from './entities/product.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from 'src/categories/entities/category.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,

    @InjectRepository(Category)
    private categoriesRepository: Repository<Category>,
  ) {}

  findAll(): Promise<Product[]> {
    return this.productsRepository.find({ relations: ['category'] });
  }

  findOne(id: number): Promise<Product> {
    return this.productsRepository.findOne({
      where: { id },
      relations: ['category'],
    });
  }

  async create(
    productData: Partial<Product>,
    categoryId: number,
  ): Promise<Product> {
    const category = await this.categoriesRepository.findOneBy({
      id: categoryId,
    });

    if (!category) {
      throw new Error(`Category with id ${categoryId} not found`);
    }

    const product = this.productsRepository.create(productData); // Create the product instance
    product.category = category; // Set the category

    return this.productsRepository.save(product); // Save the product
  }

  async update1(
    id: number,
    updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    const product = await this.productsRepository.preload({
      id,
      ...updateProductDto,
    });
    return this.productsRepository.save(product);
  }

  async update(
    id: number,
    updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    const product = await this.productsRepository.findOne({
      where: { id },
      relations: ['category'], // Load category if you need to check it
    });

    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }

    // If categoryId is provided, update the category
    if (updateProductDto.categoryId) {
      const category = await this.categoriesRepository.findOneBy({
        id: updateProductDto.categoryId,
      });

      if (!category) {
        throw new NotFoundException(
          `Category with id ${updateProductDto.categoryId} not found`,
        );
      }

      product.category = category; // Update category
    }

    // Update the product fields
    Object.assign(product, updateProductDto);

    return this.productsRepository.save(product); // Save updated product
  }

  async remove(id: number): Promise<void> {
    await this.productsRepository.delete(id);
  }
}
