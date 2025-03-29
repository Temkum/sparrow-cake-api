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
  Request,
  Query,
} from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { Category } from './entities/category.entity';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { CreateCategoryDto } from './dto/create-category.dto';
import { AuthGuard } from '@nestjs/passport';

@Controller('categories')
export class CategoriesController {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly CloudinaryService: CloudinaryService,
  ) {}

  @Get()
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ): Promise<{ data: Category[]; total: number }> {
    return this.categoriesService.findAll(page, limit);
  }

  @Get(':id')
  findOne(@Param('id') id: number): Promise<Category> {
    return this.categoriesService.findOne(id);
  }

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(FileInterceptor('image'))
  async create(
    @Request() req: any,
    @Body() category: CreateCategoryDto,
    @UploadedFile() image?: Express.Multer.File,
  ): Promise<Category> {
    console.log('User creating category:', req.body);
    if (typeof category.isActive === 'string') {
      category.isActive = category.isActive === 'true' ? true : false;
    }

    if (!category.isActive) {
      category.isActive = true;
    }

    if (image) {
      // Upload image to Cloudinary and get the URL
      const imageUrl = await this.CloudinaryService.uploadImage(image);
      category.imageUrl = imageUrl; // Set the imageUrl in the DTO
    }

    return this.categoriesService.create(category);
  }

  @UseGuards(AuthGuard('jwt'))
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(+id, updateCategoryDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  remove0(@Param('id') id: number): Promise<void> {
    return this.categoriesService.remove(id);
  }

  @Delete()
  remove(@Body() ids: number[]): Promise<void> {
    return this.categoriesService.removeMany(ids);
  }
}
