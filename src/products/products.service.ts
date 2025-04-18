import { Injectable, NotFoundException } from '@nestjs/common';
import { Product } from './entities/product.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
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

  async create(productData: Partial<Product>): Promise<Product> {
    // Ensure image_urls is always an array
    if (!productData.image_urls) {
      productData.image_urls = [];
    }

    const product = this.productsRepository.create(productData);
    return this.productsRepository.save(product);
  }

  async update(id: number, updateData: Partial<Product>): Promise<Product> {
    const product = await this.productsRepository.findOne({
      where: { id },
      relations: ['categories'],
    });

    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }

    // Merge existing images with new ones
    if (updateData.image_urls) {
      updateData.image_urls = [...product.image_urls, ...updateData.image_urls];
    }

    Object.assign(product, updateData);
    return this.productsRepository.save(product);
  }

  async remove(id: number): Promise<void> {
    await this.productsRepository.delete(id);
  }
}
