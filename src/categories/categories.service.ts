import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Category } from './entities/category.entity';
import { Repository, In, Like } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CloudinaryService } from 'src/cloudinary/cloudinary.service';
import { PaginatedCategoriesResult } from './dto/paginated-category-result.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private categoriesRepository: Repository<Category>,
    private cloudinaryService: CloudinaryService,
  ) {}

  async findAll(
    page: number = 1,
    limit: number = 20,
  ): Promise<{ data: Category[]; total: number }> {
    const [data, total] = await this.categoriesRepository.findAndCount({
      relations: ['products'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total };
  }

  // Alternative method to find all categories
  getAllCategories(): Promise<Category[]> {
    const categories = this.categoriesRepository.find();

    return categories;
  }

  async findAllPaginated({
    page = 1,
    limit = 20,
    sortBy = 'name',
    sortOrder = 'ASC',
    search,
  }: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    search?: string;
  }): Promise<PaginatedCategoriesResult> {
    const skip = (page - 1) * limit;
    const query = this.categoriesRepository.createQueryBuilder('category');

    // Add search condition if search term exists
    if (search) {
      query.where(
        '(LOWER(category.name) LIKE LOWER(:search) OR LOWER(category.description) LIKE LOWER(:search))',
        { search: `%${search}%` },
      );
    }

    // Add sorting
    query.orderBy(`category.${sortBy}`, sortOrder);

    // Get the total count
    const total = await query.getCount();

    // Add pagination
    query.skip(skip).take(limit);

    const categories = await query.getMany();

    return {
      data: categories,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // (alternative)
  async findAllPaginatedAlternative({
    page = 1,
    limit = 10,
    sortBy = 'name',
    sortOrder = 'ASC',
    search,
  }) {
    const skip = (page - 1) * limit;

    const where = search
      ? [{ name: Like(`%${search}%`) }, { description: Like(`%${search}%`) }]
      : {};

    const [categories, total] = await this.categoriesRepository.findAndCount({
      where,
      order: { [sortBy]: sortOrder },
      skip,
      take: limit,
    });

    return {
      data: categories,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  findOne(id: number): Promise<Category> {
    return this.categoriesRepository.findOneBy({ id });
  }

  create(category: CreateCategoryDto): Promise<Category> {
    const newCategory = this.categoriesRepository.create(category);
    return this.categoriesRepository.save(newCategory);
  }

  async updateWithImageManagement(
    id: number,
    categoryData: UpdateCategoryDto,
    image?: Express.Multer.File,
  ): Promise<Category> {
    console.log('Service updating category:', {
      id,
      categoryData: categoryData,
      hasImage: !!image,
    });

    const category = await this.categoriesRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    if (categoryData.imageUrl === '') {
      console.log('Deleting existing image due to empty imageUrl');
      if (category.imageUrl) {
        try {
          await this.deleteCloudinaryImage(category.imageUrl);
        } catch (error) {
          console.warn('Failed to delete image from Cloudinary:', error);
        }
      }
      categoryData.imageUrl = ''; // Ensure consistency
    } else if (image) {
      console.log('Uploading new image');
      if (category.imageUrl) {
        try {
          await this.deleteCloudinaryImage(category.imageUrl);
        } catch (error) {
          console.warn('Failed to delete old image from Cloudinary:', error);
        }
      }
      const imageUrl = await this.cloudinaryService.uploadImage(image);
      categoryData.imageUrl = imageUrl;
    } else {
      console.log('Preserving existing imageUrl');
      categoryData.imageUrl = category.imageUrl;
    }

    return this.update(id, categoryData);
  }

  async update(id: number, updateCategoryDto: UpdateCategoryDto) {
    const category = await this.categoriesRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    // Only update fields that were actually provided
    const updates: Partial<Category> = {};

    if (updateCategoryDto.name !== undefined)
      updates.name = updateCategoryDto.name;
    if (updateCategoryDto.slug !== undefined)
      updates.slug = updateCategoryDto.slug;
    if (updateCategoryDto.description !== undefined)
      updates.description = updateCategoryDto.description;
    if (updateCategoryDto.imageUrl !== undefined)
      updates.imageUrl = updateCategoryDto.imageUrl;
    if (updateCategoryDto.isActive !== undefined)
      updates.isActive = updateCategoryDto.isActive;

    updates.updated_at = new Date();

    await this.categoriesRepository.update(id, updates);

    return this.categoriesRepository.findOneBy({ id });
  }

  async remove(id: number): Promise<void> {
    const category = await this.categoriesRepository.findOneBy({ id });

    if (!category) {
      throw new Error(`Category with id ${id} not found.`);
    }

    // Delete the image if it exists
    if (category.imageUrl) {
      try {
        await this.deleteCloudinaryImage(category.imageUrl);
      } catch (error) {
        console.error(
          `Failed to delete image for category ${id}:`,
          error.message || error,
        );
      }
    }

    await this.categoriesRepository.delete(id);
  }

  async removeMany(ids: number[]): Promise<void> {
    Logger.log('service deleting categories with IDs:', ids);

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      throw new Error('No category IDs provided for deletion');
    }

    // Find categories to be deleted
    const categories = await this.categoriesRepository.find({
      where: { id: In(ids) },
    });

    if (categories.length === 0) {
      throw new NotFoundException('No categories found with the provided IDs');
    }

    // Delete associated images first
    for (const category of categories) {
      if (category.imageUrl) {
        try {
          await this.deleteCloudinaryImage(category.imageUrl);
        } catch (error) {
          console.error(
            `Failed to delete image for category ${category.id}:`,
            error.message || error,
          );
          // Continue with deletion even if image deletion fails
        }
      }
    }

    // Delete the categories
    await this.categoriesRepository.remove(categories);
  }

  async searchCategories({
    page = 1,
    limit = 10,
    sortBy = 'name',
    sortOrder = 'ASC',
    search,
    isActive,
  }: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    search?: string;
    isActive?: boolean;
  }) {
    const query = this.categoriesRepository.createQueryBuilder('category');

    // Text search using pg_trgm similarity
    if (search) {
      query
        .where('category.name % :search', { search })
        .orWhere('category.description % :search', { search })
        .addSelect(
          `similarity(category.name, :search) + similarity(category.description, :search)`,
          'search_score',
        )
        .orderBy('search_score', 'DESC');
    }

    // Filter by active status
    if (isActive !== undefined) {
      query.andWhere('category.is_active = :isActive', { isActive });
    }

    // Sorting
    if (sortBy) {
      query.orderBy(`category.${sortBy}`, sortOrder);
    }

    // Pagination
    const [items, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Helper method to extract and delete Cloudinary images
  private async deleteCloudinaryImage(imageUrl: string): Promise<void> {
    try {
      // Extract public_id from Cloudinary URL
      const publicId = this.cloudinaryService.extractPublicIdFromUrl(imageUrl);

      if (publicId) {
        await this.cloudinaryService.deleteImage(publicId);
      } else {
        console.warn(`Could not extract public_id from URL: ${imageUrl}`);
      }
    } catch (error) {
      console.error('Error deleting Cloudinary image:', error);
      throw error;
    }
  }
}
