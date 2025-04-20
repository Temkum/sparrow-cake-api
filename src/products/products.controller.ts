import { CategoriesService } from './../categories/categories.service';
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UploadedFiles,
  UseInterceptors,
  UseGuards,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  Query,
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
import { ApiQuery, ApiResponse } from '@nestjs/swagger';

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
    const parsedFilter = {
      page: filter.page ?? 1,
      limit: filter.limit ?? 10,
      searchTerm: filter.searchTerm,
      sortBy: filter.sortBy ?? 'updatedAt',
      sortDirection: filter.sortDirection ?? 'DESC',
      isActive: filter.isActive,
    };
    return this.productsService.findAllWithPagination(parsedFilter);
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
    const normalize = (val: any) => (Array.isArray(val) ? val[0] : val);

    const productData: CreateProductDto = {
      name: normalize(rawData.name),
      slug: normalize(rawData.slug),
      description: normalize(rawData.description),
      quantity: Number(normalize(rawData.quantity)),
      isActive: normalize(rawData.isActive) === 'true' ? true : false,
      availability: new Date(normalize(rawData.availability)),
      categories: JSON.parse(normalize(rawData.categories)).map((id: any) =>
        Number(id),
      ),
      price: Number(normalize(rawData.price)),
      discount: Number(normalize(rawData.discount)),
      costPerUnit: Number(normalize(rawData.costPerUnit)),
    };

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
        availability: productData.availability || new Date(),
        is_active: productData.isActive,
        cost_per_unit: productData.costPerUnit,
      });

      return this.productsService.create(product);
    } catch (error) {
      console.error('Error creating product:', error);
      throw new InternalServerErrorException('Failed to create product');
    }
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(FilesInterceptor('newImages'))
  async update(
    @Param('id') id: number,
    @UploadedFiles() newImages: Express.Multer.File[],
    @Body() rawData: any,
  ): Promise<Product> {
    try {
      const product = await this.productsRepository.findOne({
        where: { id },
        relations: ['categories'],
      });

      if (!product) {
        throw new NotFoundException(`Product with id ${id} not found`);
      }

      // Parse and convert incoming fields
      const updateData: Partial<Product> = {
        ...rawData,
        categories: rawData.categories
          ? JSON.parse(rawData.categories).map((id: string) => parseInt(id, 10))
          : [],
        price: rawData.price ? Number(rawData.price) : product.price,
        discount: rawData.discount
          ? Number(rawData.discount)
          : product.discount,
        cost_per_unit: rawData.costPerUnit
          ? Number(rawData.costPerUnit)
          : product.cost_per_unit,
        quantity: rawData.quantity
          ? Number(rawData.quantity)
          : product.quantity,
        is_active:
          rawData.isActive !== undefined
            ? rawData.isActive === 'true'
            : product.is_active,
        availability: rawData.availability
          ? new Date(rawData.availability)
          : product.availability,
      };

      // Handle existing images
      const existingImages: string[] = rawData.existingImages
        ? JSON.parse(rawData.existingImages)
        : product.image_urls || [];

      // Handle new uploaded images
      const uploadedImageUrls = newImages.length
        ? await Promise.all(
            newImages.map((image) => this.cloudinaryService.uploadImage(image)),
          )
        : [];

      // Merge existing and new images
      updateData.image_urls = [...existingImages, ...uploadedImageUrls];

      Object.assign(product, updateData);
      return this.productsRepository.save(product);
    } catch (error) {
      console.error('Error updating product:', error);
      throw new InternalServerErrorException('Failed to update product');
    }
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  remove(@Param('id') id: number): Promise<void> {
    return this.productsService.remove(id);
  }
}
