import {
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Product } from './entities/product.entity';
import { Review } from '../reviews/entities/review.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ProductFilterDto } from './dto/product-filter.dto';
import { PaginatedProductsResponse } from './dto/product-response.dto';
import { CloudinaryService } from 'src/cloudinary/cloudinary.service';
import { OrdersService } from '../orders/orders.service';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
    @InjectRepository(Review)
    private reviewsRepository: Repository<Review>,
    @Inject(forwardRef(() => CloudinaryService))
    private cloudinaryService: CloudinaryService,
    private ordersService: OrdersService,
  ) {}

  async findAllWithPagination(
    filter: ProductFilterDto,
  ): Promise<PaginatedProductsResponse> {
    const {
      page = 1,
      limit = 20,
      searchTerm,
      sortBy = 'updated_at',
      sortDirection = 'DESC',
      isActive,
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
      .leftJoinAndSelect('product.categories', 'categories')
      .leftJoinAndSelect('product.reviews', 'reviews');

    if (searchTerm) {
      query.where(
        '(product.name ILIKE :searchTerm OR product.description ILIKE :searchTerm)',
        { searchTerm: `%${searchTerm}%` },
      );
    }

    // Add isActive filter if specified
    if (isActive !== undefined) {
      query.andWhere('product.is_active = :isActive', {
        isActive: filter.isActive,
      });
    }

    // Only apply availability filters if we're explicitly filtering for active products
    // When isActive is undefined, we want to show all products (admin view)
    // When isActive is true, we want to show only active products (public view)
    if (isActive === true) {
      query.andWhere(
        '(product.available_from IS NULL OR product.available_from <= CURRENT_TIMESTAMP)',
      );
      query.andWhere(
        '(product.available_to IS NULL OR product.available_to >= CURRENT_TIMESTAMP)',
      );
    }

    const [items, totalCount] = await query
      .orderBy(sortColumn, validatedSortDirection)
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    console.log('findAllWithPagination query result:', {
      itemsCount: items.length,
      totalCount,
      isActiveFilter: isActive,
      appliedFilters: {
        searchTerm,
        sortBy,
        sortDirection: validatedSortDirection,
      },
    });

    return {
      items: items,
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

  async findAll(): Promise<Product[]> {
    return this.productsRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.categories', 'categories')
      .where('product.is_active = :isActive', { isActive: true })
      .andWhere(
        '(product.available_from IS NULL OR product.available_from <= CURRENT_TIMESTAMP)',
      )
      .andWhere(
        '(product.available_to IS NULL OR product.available_to >= CURRENT_TIMESTAMP)',
      )
      .getMany();
  }

  async findAllForAdmin(): Promise<Product[]> {
    console.log(
      'findAllForAdmin called - returning all products without filters',
    );
    const products = await this.productsRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.categories', 'categories')
      .leftJoinAndSelect('product.reviews', 'reviews')
      .orderBy('product.updated_at', 'DESC')
      .getMany();

    console.log('findAllForAdmin result:', {
      totalProducts: products.length,
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        is_active: p.is_active,
        categories: p.categories?.length || 0,
        image_urls: p.image_urls?.length || 0,
        updated_at: p.updated_at,
      })),
    });

    return products;
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.productsRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.categories', 'categories')
      .leftJoinAndSelect('product.reviews', 'reviews')
      .where('product.id = :id', { id })
      .getOne();

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
  }

  async create(productData: Partial<Product>): Promise<Product> {
    console.log('ProductsService.create called with:', {
      name: productData.name,
      slug: productData.slug,
      is_active: productData.is_active,
      categories: productData.categories?.length || 0,
      image_urls: productData.image_urls?.length || 0,
    });

    // Ensure image_urls is always an array
    if (!productData.image_urls) {
      productData.image_urls = [];
    }

    const product = this.productsRepository.create(productData);
    console.log('Product entity created, saving to database...');

    const savedProduct = await this.productsRepository.save(product);
    console.log('Product saved to database with ID:', savedProduct.id);

    // Fetch the complete product with relations to return
    const completeProduct = await this.productsRepository.findOne({
      where: { id: savedProduct.id },
      relations: ['categories', 'reviews'],
    });

    console.log('Complete product fetched:', {
      id: completeProduct?.id,
      name: completeProduct?.name,
      is_active: completeProduct?.is_active,
      categories: completeProduct?.categories?.length || 0,
      image_urls: completeProduct?.image_urls?.length || 0,
    });

    return completeProduct;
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

    // Handle categories update
    if (updateData.categories) {
      product.categories = updateData.categories;
    }

    // Merge other updates - including image_urls as provided
    Object.assign(product, {
      ...updateData,
      categories: updateData.categories || product.categories,
    });

    // Save the updated product with its relations
    const savedProduct = await this.productsRepository.save(product);

    // Fetch the complete updated product with relations to return
    return this.productsRepository.findOne({
      where: { id: savedProduct.id },
      relations: ['categories', 'reviews'],
    });
  }

  async remove(id: number): Promise<void> {
    const product = await this.findOne(id);
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    // Delete images from Cloudinary
    if (product.image_urls && product.image_urls.length > 0) {
      await Promise.all(
        product.image_urls.map(async (imageUrl) => {
          const publicId = this.cloudinaryService.getPublicIdFromUrl(imageUrl);
          if (publicId) {
            await this.cloudinaryService.deleteImage(publicId);
          }
        }),
      );
    }

    await this.productsRepository.delete(id);
  }

  async bulkDelete(ids: number[]): Promise<{ deletedCount: number }> {
    // Fetch all products that will be deleted to get their images
    const products = await this.productsRepository.find({
      where: { id: In(ids) },
      select: ['id', 'image_urls'],
    });

    // Delete images from Cloudinary
    const imageDeletePromises = products
      .flatMap((product) => product.image_urls || [])
      .map(async (imageUrl) => {
        const publicId = this.cloudinaryService.getPublicIdFromUrl(imageUrl);
        if (publicId) {
          await this.cloudinaryService.deleteImage(publicId);
        }
      });

    // Wait for all image deletions to complete
    await Promise.all(imageDeletePromises);

    // Delete the products
    const result = await this.productsRepository.delete(ids);

    return { deletedCount: result.affected || 0 };
  }

  /**
   * Returns the most popular products by sales volume.
   * @param limit Number of products to return (default 5)
   */
  async getPopularProducts(limit: number = 5): Promise<Product[]> {
    // Get all orders and aggregate top product IDs by sales
    const stats = await this.ordersService.getStats();
    const topProductIds = stats.topProducts
      .slice(0, limit)
      .map((p) => p.productId);
    if (!topProductIds.length) return [];
    // Fetch products by IDs, preserving order
    const products = await this.productsRepository.find({
      where: { id: In(topProductIds) },
      relations: ['categories', 'reviews'],
    });
    // Preserve order as in topProductIds
    return topProductIds
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean) as Product[];
  }

  async getProductWithReviews(productId: number) {
    // Fetch product with its reviews, including user and customer for each review
    const product = await this.productsRepository.findOne({
      where: { id: productId },
      relations: ['reviews', 'reviews.user', 'reviews.customer'],
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    // Optionally filter out deleted reviews
    product.reviews = product.reviews?.filter((r) => !r.is_deleted) || [];
    return product;
  }

  async getSimilarProducts(
    productId: number,
    limit: number = 6,
  ): Promise<Product[]> {
    console.log('ProductsService.getSimilarProducts called with:', {
      productId,
      limit,
    });

    // Validate parameters
    if (!productId || isNaN(productId) || productId <= 0) {
      console.error('Invalid productId in service:', productId);
      throw new Error('Invalid productId provided to service');
    }

    if (!limit || isNaN(limit) || limit <= 0) {
      console.error('Invalid limit in service:', limit);
      throw new Error('Invalid limit provided to service');
    }

    console.log('Parameters validated, proceeding with database query');

    const product = await this.productsRepository.findOne({
      where: { id: productId },
      relations: ['categories'],
    });

    if (!product) {
      console.error('Product not found with ID:', productId);
      throw new NotFoundException(`Product with ID ${productId} not found`);
    }

    console.log('Found product:', {
      id: product.id,
      name: product.name,
      categories: product.categories?.length || 0,
    });

    if (!product.categories || product.categories.length === 0) {
      console.log('Product has no categories, returning empty array');
      return [];
    }

    const categoryIds = product.categories.map((c) => c.id);
    console.log('Category IDs for similar products query:', categoryIds);

    const similarProducts = await this.productsRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.categories', 'categories')
      .leftJoinAndSelect('product.reviews', 'reviews')
      .where('product.categories IN (:...categoryIds)', {
        categoryIds: categoryIds,
      })
      .andWhere('product.id != :productId', { productId })
      .andWhere(
        '(product.available_from IS NULL OR product.available_from <= CURRENT_TIMESTAMP)',
      )
      .andWhere(
        '(product.available_to IS NULL OR product.available_to >= CURRENT_TIMESTAMP)',
      )
      .take(limit)
      .getMany();

    console.log('Found similar products:', similarProducts.length);
    return similarProducts;
  }

  async getProductReviews(productId: number): Promise<Review[]> {
    const product = await this.productsRepository.findOne({
      where: { id: productId },
      relations: ['reviews'],
    });
    // Only return reviews where display is true
    return (product?.reviews || []).filter((review) => review.display === true);
  }

  async getProductsByCategory(categoryId: number): Promise<Product[]> {
    return this.productsRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.categories', 'categories')
      .leftJoinAndSelect('product.reviews', 'reviews')
      .where('categories.id = :categoryId', { categoryId })
      .andWhere(
        '(product.available_from IS NULL OR product.available_from <= CURRENT_TIMESTAMP)',
      )
      .andWhere(
        '(product.available_to IS NULL OR product.available_to >= CURRENT_TIMESTAMP)',
      )
      .getMany();
  }

  async getSimilarProductsByCategory(
    categoryId: number,
    limit: number = 6,
  ): Promise<Product[]> {
    return this.productsRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.categories', 'categories')
      .leftJoinAndSelect('product.reviews', 'reviews')
      .where('categories.id = :categoryId', { categoryId })
      .andWhere(
        '(product.available_from IS NULL OR product.available_from <= CURRENT_TIMESTAMP)',
      )
      .andWhere(
        '(product.available_to IS NULL OR product.available_to >= CURRENT_TIMESTAMP)',
      )
      .take(limit)
      .getMany();
  }
}
