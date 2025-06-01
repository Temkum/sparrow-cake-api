import { CloudinaryService } from './../cloudinary/cloudinary.service';
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  Query,
  Logger,
  ParseIntPipe,
} from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { Category } from './entities/category.entity';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '@nestjs/passport';
import { ApiOkResponse, ApiQuery } from '@nestjs/swagger';

@Controller('categories')
export class CategoriesController {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly CloudinaryService: CloudinaryService,
  ) {}

  @Get('all')
  @ApiOkResponse({ description: 'List of all categories' })
  async findAllCategories(): Promise<Category[]> {
    return this.categoriesService.getAllCategories();
  }

  @Get()
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['ASC', 'DESC'] })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiOkResponse({ description: 'List of categories' })
  async findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('sortBy') sortBy = 'name',
    @Query('sortOrder') sortOrder: 'ASC' | 'DESC' = 'ASC',
    @Query('search') search?: string,
  ) {
    try {
      return this.categoriesService.findAllPaginated({
        page,
        limit,
        sortBy,
        sortOrder,
        search,
      });
    } catch (error) {
      Logger.error('Error fetching categories:', error);
      throw error;
    }
  }

  @Get(':id')
  findOne(@Param('id') id: number): Promise<Category> {
    return this.categoriesService.findOne(id);
  }

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(FileInterceptor('image'))
  async create(
    @Body() category: CreateCategoryDto,
    @UploadedFile() image?: Express.Multer.File,
  ): Promise<Category> {
    if (!category.isActive) {
      category.isActive = true;
    }

    if (image) {
      // Upload image to Cloudinary and get the URL
      const imageUrl = await this.CloudinaryService.uploadImage(image);
      category.imageUrl = imageUrl;
    }

    return this.categoriesService.create(category);
  }

  @UseGuards(AuthGuard('jwt'))
  @Patch(':id')
  @UseInterceptors(FileInterceptor('image'))
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() category: UpdateCategoryDto,
    @UploadedFile() image?: Express.Multer.File,
  ) {
    try {
      console.log('Controller received update request:', {
        id,
        category,
        hasImage: !!image,
      });

      const result = await this.categoriesService.updateWithImageManagement(
        id,
        category,
        image,
      );
      return result;
    } catch (error) {
      Logger.error('Error updating category:', error);
      throw error;
    }
  }

  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  remove0(@Param('id') id: number): Promise<void> {
    return this.categoriesService.remove(id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Delete()
  remove(@Body() ids: number[]): Promise<void> {
    return this.categoriesService.removeMany(ids);
  }
}
