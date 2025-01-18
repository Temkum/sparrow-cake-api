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

  async create1(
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

  async create(productData: {
    product: Product;
    categoryId: number;
  }): Promise<Product> {
    const { product, categoryId } = productData;

    // Check if the category exists
    const category = await this.categoriesRepository.findOneBy({
      id: categoryId,
    });

    if (!category) {
      throw new NotFoundException(`Category with id ${categoryId} not found`);
    }

    // Assign the category to the product
    product.category = category;

    // Save the product with the assigned category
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

      // Update the product's category
      product.category = category; // Update category
    }

    // Update the product fields (excluding category)
    Object.assign(product, updateProductDto);

    // Save the updated product
    return this.productsRepository.save(product);
  }

  async remove(id: number): Promise<void> {
    await this.productsRepository.delete(id);
  }
}
