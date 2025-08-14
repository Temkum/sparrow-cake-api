import { CategoriesService } from './../categories/categories.service';
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UploadedFiles,
  UseInterceptors,
  UseGuards,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  Query,
  Put,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ProductsService } from './products.service';
import { Product } from './entities/product.entity';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '@nestjs/passport';
import { CreateProductDto } from './dto/create-product.dto';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { ProductFilterDto } from './dto/product-filter.dto';
import { ApiBody, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { Review } from 'src/reviews/entities/review.entity';

@Controller('products')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly categoryService: CategoriesService,
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
  ) {}

  @Get()
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'searchTerm', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortDirection', required: false, enum: ['ASC', 'DESC'] })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: 'Paginated list of products' })
  async findAll(@Query() filter: ProductFilterDto) {
    console.log('findAll endpoint called with filter:', filter);

    const parsedFilter = {
      page: filter.page ?? 1,
      limit: filter.limit ?? 10,
      searchTerm: filter.searchTerm,
      sortBy: filter.sortBy ?? 'updatedAt',
      sortDirection: filter.sortDirection ?? 'DESC',
      isActive: filter.isActive,
    };

    console.log('Parsed filter:', parsedFilter);

    const result =
      await this.productsService.findAllWithPagination(parsedFilter);
    console.log('findAll result:', {
      itemsCount: result.items.length,
      totalCount: result.totalCount,
      currentPage: result.currentPage,
      totalPages: result.totalPages,
    });

    return result;
  }

  @Get('admin/all')
  @UseGuards(AuthGuard('jwt'))
  @ApiResponse({
    status: 200,
    description: 'List of all products for admin (unfiltered)',
    type: [Product],
  })
  async getAllForAdmin(): Promise<Product[]> {
    console.log('Admin getAllForAdmin endpoint called');
    return this.productsService.findAllForAdmin();
  }

  @Get('all')
  async getAll() {
    return this.productsService.findAll();
  }

  @Get('stats')
  @ApiResponse({
    status: 200,
    description: 'Product statistics',
    schema: {
      example: {
        totalProducts: 50,
        activeProducts: 42,
        averagePrice: 247.07,
      },
    },
  })
  async getStats() {
    return this.productsService.getProductStats();
  }

  @Get('popular')
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of products to return (default 5)',
  })
  @ApiResponse({
    status: 200,
    description: 'Most popular products by sales volume',
    type: [Product],
  })
  async getPopularProducts(@Query('limit') limit?: number) {
    const products = await this.productsService.getPopularProducts(
      Number(limit) || 5,
    );
    return products;
  }

  @Get(':id')
  findOne(@Param('id') id: number): Promise<Product> {
    return this.productsService.findOne(id);
  }

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(FilesInterceptor('images'))
  async create(
    @UploadedFiles() images: Express.Multer.File[],
    @Body() rawData: any,
  ): Promise<Product> {
    console.log('Product creation request received with raw data:', rawData);
    console.log('Images received:', images?.length || 0);

    const normalize = (val: any) => (Array.isArray(val) ? val[0] : val);

    const productData: CreateProductDto = {
      name: normalize(rawData.name),
      slug: normalize(rawData.slug),
      description: normalize(rawData.description),
      quantity: Number(normalize(rawData.quantity)),
      is_active: normalize(rawData.isActive) === 'true' ? true : false,
      available_from: new Date(normalize(rawData.availableFrom)),
      available_to: new Date(normalize(rawData.availableTo)),
      categories: JSON.parse(normalize(rawData.categories)).map((id: any) =>
        Number(id),
      ),
      price: Number(normalize(rawData.price)),
      discount: Number(normalize(rawData.discount)),
      cost_per_unit: Number(normalize(rawData.costPerUnit)),
    };

    console.log('Normalized product data:', productData);

    try {
      // Convert category IDs to actual Category entities
      const categories = await Promise.all(
        productData.categories.map((id) =>
          this.categoryService.findOne(id).catch(() => {
            throw new BadRequestException(`Category with ID ${id} not found`);
          }),
        ),
      );

      // Upload images
      const imageUrls = images?.length
        ? await Promise.all(
            images.map((image) => this.cloudinaryService.uploadImage(image)),
          )
        : [];

      // Create product entity
      const product = this.productsRepository.create({
        ...productData,
        categories,
        image_urls: imageUrls,
        available_from: productData.available_from || new Date(),
        available_to: productData.available_to || null,
        is_active: productData.is_active,
        cost_per_unit: productData.cost_per_unit,
      });

      console.log('Creating product with data:', {
        name: product.name,
        slug: product.slug,
        categories: categories.length,
        imageUrls: imageUrls.length,
        is_active: product.is_active,
        available_from: product.available_from,
        available_to: product.available_to,
        price: product.price,
        quantity: product.quantity,
      });

      const createdProduct = await this.productsService.create(product);
      console.log('Product created successfully with ID:', createdProduct.id);
      console.log('Created product details:', {
        id: createdProduct.id,
        name: createdProduct.name,
        is_active: createdProduct.is_active,
        categories: createdProduct.categories?.length || 0,
        image_urls: createdProduct.image_urls?.length || 0,
      });
      return createdProduct;
    } catch (error) {
      console.error('Error creating product:', error);
      throw new InternalServerErrorException('Failed to create product');
    }
  }

  @Put(':id')
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(FilesInterceptor('newImages'))
  async update(
    @Param('id') id: number,
    @UploadedFiles() newImages: Express.Multer.File[],
    @Body() rawData: any,
  ): Promise<Product> {
    try {
      const product = await this.productsService.findOne(id);

      if (!product) {
        throw new NotFoundException(`Product with id ${id} not found`);
      }

      // Handle categories
      let categories = [];
      if (rawData.categories) {
        const categoryIds = JSON.parse(rawData.categories);
        categories = await Promise.all(
          categoryIds.map(async (catId: string) => {
            const category = await this.categoryService.findOne(
              parseInt(catId, 10),
            );
            if (!category) {
              throw new BadRequestException(
                `Category with ID ${catId} not found`,
              );
            }
            return category;
          }),
        );
      }

      // Handle images - use only the explicitly provided existing images
      const existingImages: string[] = rawData.existingImages
        ? JSON.parse(rawData.existingImages)
        : [];

      const uploadedImageUrls = newImages.length
        ? await Promise.all(
            newImages.map((image) => this.cloudinaryService.uploadImage(image)),
          )
        : [];

      const updateData: Partial<Product> = {
        name: rawData.name,
        slug: rawData.slug,
        description: rawData.description,
        quantity: rawData.quantity ? Number(rawData.quantity) : undefined,
        price: rawData.price ? Number(rawData.price) : undefined,
        discount: rawData.discount ? Number(rawData.discount) : undefined,
        cost_per_unit: rawData.costPerUnit
          ? Number(rawData.costPerUnit)
          : undefined,
        is_active:
          rawData.isActive !== undefined
            ? rawData.isActive === 'true'
            : undefined,
        available_from: rawData.availableFrom
          ? new Date(rawData.availableFrom)
          : undefined,
        available_to: rawData.availableTo
          ? new Date(rawData.availableTo)
          : undefined,
        categories: categories.length > 0 ? categories : undefined,
        image_urls: [...existingImages, ...uploadedImageUrls], // Only use explicitly provided existing images plus new uploads
      };

      console.log('Updating product with data:', {
        id,
        name: updateData.name,
        categories: categories.length,
        imageUrls: updateData.image_urls?.length || 0,
        is_active: updateData.is_active,
      });

      const updatedProduct = await this.productsService.update(id, updateData);
      console.log('Product updated successfully:', updatedProduct.id);
      return updatedProduct;
    } catch (error) {
      console.error('Error updating product:', error);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update product');
    }
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  remove(@Param('id') id: number): Promise<void> {
    return this.productsService.remove(id);
  }

  @Delete('bulk-delete')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete multiple products' })
  @ApiBody({
    description: 'Array of product IDs to delete',
    type: 'object',
    schema: {
      properties: {
        ids: {
          type: 'array',
          items: {
            type: 'number',
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Returns count of deleted products',
    schema: {
      properties: {
        deletedCount: {
          type: 'number',
          example: 5,
        },
      },
    },
  })
  async bulkDelete(
    @Body() body: { ids: number[] },
  ): Promise<{ deletedCount: number }> {
    if (!body.ids || !Array.isArray(body.ids) || body.ids.length === 0) {
      throw new BadRequestException('Invalid product IDs provided');
    }
    return this.productsService.bulkDelete(body.ids);
  }

  /*  @Get('similar')
  @ApiQuery({ name: 'productId', required: true, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getSimilarProducts(
    @Query('productId') productId: string,
    @Query('limit') limit?: string,
  ): Promise<Product[]> {
    console.log('getSimilarProducts called with:', { productId, limit });

    const parsedId = Number(productId);
    console.log('parsedId:', parsedId, 'isNaN:', isNaN(parsedId));

    if (isNaN(parsedId) || parsedId <= 0) {
      console.error('Invalid productId:', productId, 'parsedId:', parsedId);
      throw new BadRequestException('Invalid productId');
    }

    const parsedLimit = limit ? Number(limit) : 6;
    console.log('parsedLimit:', parsedLimit, 'isNaN:', isNaN(parsedLimit));

    if (isNaN(parsedLimit) || parsedLimit <= 0) {
      console.error('Invalid limit:', limit, 'parsedLimit:', parsedLimit);
      throw new BadRequestException('Invalid limit');
    }

    console.log('Calling service with:', { parsedId, parsedLimit });
    return this.productsService.getSimilarProducts(parsedId, parsedLimit);
  } */

  @Get('product-reviews')
  @ApiQuery({ name: 'productId', required: true, type: Number })
  async getProductReviews(
    @Query('productId') productId: number,
  ): Promise<Review[]> {
    return this.productsService.getProductReviews(productId);
  }

  @Get('details/:productId')
  @ApiQuery({ name: 'productId', required: true, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Product with reviews',
    type: Product,
  })
  async getProductWithReviews(
    @Param('productId') productId: number,
  ): Promise<Product> {
    return this.productsService.getProductWithReviews(productId);
  }

  @Get('categories/:categoryId')
  @ApiQuery({ name: 'categoryId', required: true, type: Number })
  async getProductsByCategory(
    @Param('categoryId') categoryId: number,
  ): Promise<Product[]> {
    return this.productsService.getProductsByCategory(categoryId);
  }

  @Get('similar-by-category/:categoryId')
  @ApiQuery({ name: 'categoryId', required: true, type: Number })
  async getSimilarProductsByCategory(
    @Param('categoryId') categoryId: number,
    @Query('limit') limit?: string,
  ): Promise<Product[]> {
    const parsedLimit = limit ? Number(limit) : 6;
    if (isNaN(parsedLimit) || parsedLimit <= 0) {
      throw new BadRequestException('Invalid limit');
    }
    const products = await this.productsService.getSimilarProductsByCategory(
      categoryId,
      parsedLimit,
    );
    return products;
  }
}
