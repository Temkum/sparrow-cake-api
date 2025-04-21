import { Injectable, NotFoundException } from '@nestjs/common';
import { Product } from './entities/product.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository } from 'typeorm';
import { ProductFilterDto } from './dto/product-filter.dto';
import { PaginatedProductsResponse } from './dto/product-response.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
  ) {}

  async findAllWithPagination(
    filter: ProductFilterDto,
  ): Promise<PaginatedProductsResponse> {
    const {
      page = 1,
      limit = 10,
      searchTerm,
      sortBy = 'updated_at',
      sortDirection = 'DESC',
    } = filter;

    // Ensure sortDirection is either ASC or DESC
    const validatedSortDirection = sortDirection === 'ASC' ? 'ASC' : 'DESC';

    const allowedSortColumns = {
      updated_at: 'product.updated_at',
      created_at: 'product.created_at',
      name: 'product.name',
      price: 'product.price',
      is_active: 'product.is_active',
    };

    const sortColumn = allowedSortColumns[sortBy] || 'product.updated_at';

    const query = this.productsRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.categories', 'categories');

    if (searchTerm) {
      query.where([
        { name: Like(`%${searchTerm}%`) },
        { description: Like(`%${searchTerm}%`) },
      ]);
    }

    // Add more filter conditions as needed
    if (filter.isActive !== undefined) {
      query.andWhere('product.is_active = :isActive', {
        isActive: filter.isActive,
      });
    }

    const [items, totalCount] = await query
      .orderBy(sortColumn, validatedSortDirection)
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      items,
      totalCount,
      currentPage: page,
      pageSize: limit,
      totalPages: Math.ceil(totalCount / limit),
    };
  }

  async getProductStats(): Promise<{
    totalProducts: number;
    activeProducts: number;
    averagePrice: number;
  }> {
    const [totalProducts, activeProducts, averagePrice] = await Promise.all([
      this.productsRepository.count(),
      this.productsRepository.count({ where: { is_active: true } }),
      this.productsRepository
        .createQueryBuilder('product')
        .select('AVG(product.price)', 'avgPrice')
        .getRawOne(),
    ]);

    return {
      totalProducts,
      activeProducts,
      averagePrice: parseFloat(averagePrice.avgPrice) || 0,
    };
  }

  findAll(): Promise<Product[]> {
    return this.productsRepository.find({ relations: ['categories'] });
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.productsRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.categories', 'categories')
      .where('product.id = :id', { id })
      .getOne();

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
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
    const product = await this.productsRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.categories', 'categories')
      .where('product.id = :id', { id })
      .getOne();

    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }

    // Handle image updates
    if (updateData.image_urls) {
      updateData.image_urls = [
        ...(product.image_urls || []),
        ...updateData.image_urls,
      ];
    }

    // Handle categories update
    if (updateData.categories) {
      // Clear existing relations
      product.categories = [];
      // Set new categories
      product.categories = updateData.categories;
    }

    // Merge other updates
    Object.assign(product, {
      ...updateData,
      categories: updateData.categories || product.categories,
    });

    // Save the updated product with its relations
    return this.productsRepository.save(product);
  }

  async remove(id: number): Promise<void> {
    await this.productsRepository.delete(id);
  }
}
